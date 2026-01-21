# CLAUDE.md - Guía del Proyecto

## Descripción del Proyecto

Web Component desarrollado con Lit que permite rellenar formularios mediante asistencia de voz e inteligencia artificial. El formulario se define de manera declarativa dentro del slot del componente, con atributos `data-description` para ayudar a la IA a comprender el contexto de cada campo.

## Stack Tecnológico

- **Framework**: Lit (Web Components)
- **Lenguaje**: JavaScript vanilla (con JSDoc para tipos y archivos .d.ts)
- **Build Tool**: Vite
- **Testing**: Web Test Runner + @open-wc/testing
- **Linting**: ESLint + Prettier

**IMPORTANTE:** NO usar TypeScript para el código fuente. Solo archivos `.js` con anotaciones JSDoc para documentación de tipos. Se permiten archivos `.d.ts` para exportar definiciones de tipos.

## Estructura del Proyecto

```
fillout-form-ai-assisted-voice/
├── src/
│   ├── FilloutFormAiAssisted.js      # Componente principal
│   └── core/
│       ├── VoiceRecognition.js       # Wrapper Web Speech API
│       ├── VoiceSynthesis.js         # TTS básico
│       ├── AiConnector.js            # Cliente HTTP para endpoint IA
│       ├── FormAnalyzer.js           # Extrae metadata del formulario
│       └── FormFiller.js             # Rellena campos del formulario
├── demo/
│   └── index.html                    # Demo básica
├── backend-examples/
│   └── nodejs-express/
├── test/
│   └── fillout-form-ai-assisted.test.js
├── package.json
├── vite.config.js
└── web-test-runner.config.js
```

## Comandos Principales

```bash
npm install          # Instalar dependencias
npm run dev          # Servidor de desarrollo
npm run build        # Build de producción
npm run test         # Ejecutar tests
npm run lint         # Linting
```

## APIs del Navegador Utilizadas

- **Web Speech API**: SpeechRecognition para reconocimiento de voz
- **SpeechSynthesis API**: Para síntesis de voz (TTS)

## Componente Principal

```html
<fillout-form-ai-assisted
  endpoint="https://mi-backend.com/api/ai"
  lang="es"
  voice-enabled>
  <form>
    <input type="text" name="nombre" data-description="Nombre completo">
  </form>
</fillout-form-ai-assisted>
```

### Propiedades

| Propiedad | Tipo | Default | Descripción |
|-----------|------|---------|-------------|
| `endpoint` | string | - | URL del endpoint de IA (requerido) |
| `lang` | string | `'es'` | Idioma: `'es'` o `'en'` |
| `voice-enabled` | boolean | `true` | Habilitar síntesis de voz |

### Eventos

- `fillout-voice-start`: Inicio de grabación
- `fillout-voice-end`: Fin de grabación con transcript
- `fillout-ai-response`: Respuesta de IA recibida
- `fillout-field-updated`: Campo actualizado
- `fillout-form-filled`: Formulario completado
- `fillout-error`: Error ocurrido

### CSS Parts

```css
fillout-form-ai-assisted::part(container) { }
fillout-form-ai-assisted::part(mic-button) { }
fillout-form-ai-assisted::part(status-text) { }
```

## Formato del Endpoint IA

### Request (POST)
```json
{
  "transcript": "texto transcrito de voz",
  "formSchema": { "fields": [...] },
  "lang": "es"
}
```

### Response
```json
{
  "fieldsToUpdate": { "campo": "valor" },
  "message": "Respuesta para el usuario",
  "isComplete": false
}
```

## Compatibilidad

- Chrome 33+: Completo
- Edge 79+: Completo
- Safari 14.1+: Solo SpeechSynthesis
- Firefox: Requiere flag experimental

## Convenciones de Código

- **JavaScript vanilla** - NO TypeScript
- Usar JSDoc para documentación de tipos
- Nombrar archivos en PascalCase para clases
- Eventos custom con prefijo `fillout-`
- CSS Parts para estilizado headless
- Tests con Web Test Runner

## Reglas Importantes

- **NUNCA** incluir comentarios en el codigo que referencien a IA, Claude, asistentes de codigo, o herramientas similares
- **NUNCA** incluir en commits referencias a IA, Claude, "Co-Authored-By" de asistentes, ni menciones similares
- El codigo debe parecer escrito completamente por humanos
