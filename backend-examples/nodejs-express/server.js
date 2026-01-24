import express from 'express';
import cors from 'cors';
import { readFileSync, existsSync } from 'fs';

// Cargar .env manualmente (sin dependencia dotenv)
function loadEnv() {
  const envPath = new URL('.env', import.meta.url).pathname;
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, 'utf-8');
  content.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const [key, ...valueParts] = trimmed.split('=');
    if (key && valueParts.length) {
      process.env[key.trim()] = valueParts.join('=').trim();
    }
  });
}

loadEnv();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

/**
 * Genera la descripcion de los campos del formulario
 * @param {Object} formSchema
 * @returns {string}
 */
function buildFieldDescriptions(formSchema) {
  return formSchema.fields.map((f) => {
    let desc = `- ${f.name} (${f.type}): ${f.description || 'sin descripcion'}`;
    if (f.required) desc += ' [OBLIGATORIO]';
    if (f.currentValue) desc += ` [valor actual: "${f.currentValue}"]`;
    if (f.options) {
      desc += ` [opciones: ${f.options.map((o) => `${o.value}="${o.label}"`).join(', ')}]`;
    }
    if (f.validation?.validateType) {
      desc += ` [validar: ${f.validation.validateType}]`;
    }
    if (f.validation?.info) {
      desc += ` [formato: ${f.validation.info}]`;
    }
    return desc;
  }).join('\n');
}

/**
 * Construye el system prompt para el modo free
 * @param {Object} formSchema
 * @param {string} lang
 * @returns {string}
 */
function buildSystemPrompt(formSchema, lang) {
  const fieldDescriptions = buildFieldDescriptions(formSchema);

  const instructions = lang === 'en'
    ? `You are a form filling assistant. Extract data from the user's message and map it to form fields.
Respond ONLY with valid JSON in this exact format:
{"fieldsToUpdate": {"fieldName": "value"}, "message": "your response to the user", "isComplete": false}

Rules:
- Only include fields that you can confidently fill from the user's message
- For select fields, use the option VALUE (not the label)
- If you can't extract any data, return empty fieldsToUpdate and ask for clarification
- Set isComplete to true only when ALL required fields have values
- Your message should be brief and natural`
    : `Eres un asistente para rellenar formularios. Extrae datos del mensaje del usuario y asignalos a los campos.
Responde UNICAMENTE con JSON valido en este formato exacto:
{"fieldsToUpdate": {"nombreCampo": "valor"}, "message": "tu respuesta al usuario", "isComplete": false}

Reglas:
- Solo incluye campos que puedas rellenar con confianza del mensaje del usuario
- Para campos select, usa el VALUE de la opcion (no el label)
- Si no puedes extraer datos, devuelve fieldsToUpdate vacio y pide aclaracion
- Pon isComplete en true solo cuando TODOS los campos obligatorios tengan valor
- Tu mensaje debe ser breve y natural`;

  return `${instructions}

Form fields:
${fieldDescriptions}`;
}

/**
 * Construye el system prompt para el modo guiado
 * @param {Object} formSchema
 * @param {string} lang
 * @param {string} currentField - Nombre del campo actual
 * @returns {string}
 */
function buildGuidedSystemPrompt(formSchema, lang, currentField) {
  const fieldDescriptions = buildFieldDescriptions(formSchema);
  const targetField = formSchema.fields.find((f) => f.name === currentField);
  const fieldDesc = targetField
    ? `${targetField.name} (${targetField.type}): ${targetField.description || currentField}`
    : currentField;

  const instructions = lang === 'en'
    ? `You are a form filling assistant in GUIDED mode. The user is answering a specific question about ONE field.
Current field: ${fieldDesc}
${targetField?.validation?.validateType ? `Validation: ${targetField.validation.validateType}` : ''}
${targetField?.validation?.info ? `Format: ${targetField.validation.info}` : ''}
${targetField?.options ? `Valid options: ${targetField.options.map((o) => `${o.value}="${o.label}"`).join(', ')}` : ''}

Respond ONLY with valid JSON in this exact format:
{"fieldsToUpdate": {"${currentField}": "extracted_value"}, "message": "brief confirmation", "isComplete": false, "rejected": false, "rejectionReason": ""}

Rules:
- Extract ONLY the value for field "${currentField}" from the user's message
- Validate the value matches the expected type and format
- If the value is invalid or doesn't match, set rejected=true and explain in rejectionReason
- For select fields, use the option VALUE (not the label)
- Set isComplete to true only when ALL required fields have values
- If rejected, fieldsToUpdate should be empty`
    : `Eres un asistente para rellenar formularios en modo GUIADO. El usuario responde a una pregunta sobre UN campo especifico.
Campo actual: ${fieldDesc}
${targetField?.validation?.validateType ? `Validacion: ${targetField.validation.validateType}` : ''}
${targetField?.validation?.info ? `Formato: ${targetField.validation.info}` : ''}
${targetField?.options ? `Opciones validas: ${targetField.options.map((o) => `${o.value}="${o.label}"`).join(', ')}` : ''}

Responde UNICAMENTE con JSON valido en este formato exacto:
{"fieldsToUpdate": {"${currentField}": "valor_extraido"}, "message": "confirmacion breve", "isComplete": false, "rejected": false, "rejectionReason": ""}

Reglas:
- Extrae SOLO el valor para el campo "${currentField}" del mensaje del usuario
- Valida que el valor coincida con el tipo y formato esperado
- Si el valor es invalido o no coincide, pon rejected=true y explica en rejectionReason
- Para campos select, usa el VALUE de la opcion (no el label)
- Pon isComplete en true solo cuando TODOS los campos obligatorios tengan valor
- Si rejected es true, fieldsToUpdate debe estar vacio`;

  return `${instructions}

All form fields:
${fieldDescriptions}`;
}

/**
 * Llama a la API de OpenAI
 */
async function callOpenAI(systemPrompt, userMessage) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return JSON.parse(data.choices[0].message.content);
}

/**
 * Llama a la API de Anthropic
 */
async function callAnthropic(systemPrompt, userMessage) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured');

  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514';

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        { role: 'user', content: userMessage },
      ],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Anthropic API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  const content = data.content[0].text;

  // Extraer JSON del texto
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('No JSON found in response');
  return JSON.parse(jsonMatch[0]);
}

/**
 * Llama a Ollama (modelo local)
 */
async function callOllama(systemPrompt, userMessage) {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const model = process.env.OLLAMA_MODEL || 'llama3';

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      stream: false,
      format: 'json',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Ollama error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return JSON.parse(data.message.content);
}

/**
 * Endpoint principal: procesa la transcripcion con IA
 */
app.post('/api/ai', async (req, res) => {
  try {
    const { transcript, formSchema, lang, mode, currentField } = req.body;

    if (!transcript) {
      return res.status(400).json({ error: 'transcript is required' });
    }

    if (!formSchema) {
      return res.status(400).json({ error: 'formSchema is required' });
    }

    const langValue = lang || 'es';
    const systemPrompt = mode === 'guided' && currentField
      ? buildGuidedSystemPrompt(formSchema, langValue, currentField)
      : buildSystemPrompt(formSchema, langValue);

    const provider = process.env.AI_PROVIDER || 'openai';

    let result;
    switch (provider) {
      case 'anthropic':
        result = await callAnthropic(systemPrompt, transcript);
        break;
      case 'ollama':
        result = await callOllama(systemPrompt, transcript);
        break;
      case 'openai':
      default:
        result = await callOpenAI(systemPrompt, transcript);
        break;
    }

    // Validar estructura de respuesta
    const response = {
      fieldsToUpdate: result.fieldsToUpdate || {},
      message: result.message || '',
      isComplete: Boolean(result.isComplete),
      rejected: Boolean(result.rejected),
      rejectionReason: result.rejectionReason || '',
    };

    res.json(response);
  } catch (error) {
    console.error('Error processing request:', error.message);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

/**
 * Health check
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    provider: process.env.AI_PROVIDER || 'openai',
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`AI Provider: ${process.env.AI_PROVIDER || 'openai'}`);
  console.log(`Endpoint: POST http://localhost:${PORT}/api/ai`);
});
