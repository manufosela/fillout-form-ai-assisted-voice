import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

// Secretos (configurados con: firebase functions:secrets:set NOMBRE_SECRETO)
const openaiApiKey = defineSecret('OPENAI_API_KEY');

/**
 * Genera la descripcion de los campos del formulario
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
async function callOpenAI(apiKey, systemPrompt, userMessage) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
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
 * Cloud Function: procesa transcripcion de voz con IA
 *
 * Uso: POST https://tu-proyecto.cloudfunctions.net/filloutAi
 */
export const filloutAi = onRequest(
  {
    cors: true,
    secrets: [openaiApiKey],
  },
  async (req, res) => {
    // Solo aceptar POST
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    try {
      const { transcript, formSchema, lang, mode, currentField } = req.body;

      if (!transcript) {
        res.status(400).json({ error: 'transcript is required' });
        return;
      }

      if (!formSchema) {
        res.status(400).json({ error: 'formSchema is required' });
        return;
      }

      const langValue = lang || 'es';
      const systemPrompt = mode === 'guided' && currentField
        ? buildGuidedSystemPrompt(formSchema, langValue, currentField)
        : buildSystemPrompt(formSchema, langValue);

      const apiKey = openaiApiKey.value();

      if (!apiKey) {
        res.status(500).json({ error: 'OPENAI_API_KEY not configured' });
        return;
      }

      const result = await callOpenAI(apiKey, systemPrompt, transcript);

      const response = {
        fieldsToUpdate: result.fieldsToUpdate || {},
        message: result.message || '',
        isComplete: Boolean(result.isComplete),
        rejected: Boolean(result.rejected),
        rejectionReason: result.rejectionReason || '',
      };

      res.json(response);
    } catch (error) {
      console.error('Error:', error.message);
      res.status(500).json({
        error: 'Internal server error',
        message: error.message,
      });
    }
  }
);
