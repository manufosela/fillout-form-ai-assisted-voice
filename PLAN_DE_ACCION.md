# Plan de Acción: fillout-form-ai-assisted-voice

## Resumen del Proyecto

Web Component desarrollado con Lit que permite rellenar formularios mediante asistencia de voz e inteligencia artificial. El formulario se define de manera declarativa dentro del slot del componente, con atributos `data-description` para ayudar a la IA a comprender el contexto de cada campo.

**Repositorio:** `git@github.com:manufosela/fillout-form-ai-assisted-voice.git`

---

## Decisiones Técnicas

| Aspecto | Decisión |
|---------|----------|
| Framework | Lit (Web Components) |
| Lenguaje | **JavaScript vanilla** (con JSDoc para tipos y archivos .d.ts) |
| Reconocimiento de voz | Web Speech API (nativa del navegador) |
| Motor IA | Configurable (el desarrollador elige el proveedor) |
| Flujo de interacción | Híbrido (conversación libre + guía opcional) |
| Backend | Endpoint configurable (con ejemplos/documentación) |
| Idiomas | Español e Inglés |
| UI | **Headless** - Sin estilos predefinidos, CSS Parts para personalización |
| Validación | Integración con `@manufosela/automatic-form-validation` |
| Testing | Web Test Runner |
| SSR | No - Cliente puro |
| Publicación | npm |

---

## Alcance: MVP vs v2

### MVP (v1.0) - Funcionalidad Básica

| Incluido | Descripción |
|----------|-------------|
| Reconocimiento de voz | Web Speech API básico (start/stop) |
| Conector IA | Cliente HTTP configurable con endpoint |
| Analizador de formularios | Extracción de campos y `data-description` |
| Rellenado de campos | Mapeo de respuestas IA a inputs |
| Síntesis de voz (TTS) | Lectura básica de respuestas |
| UI mínima | Botón micrófono + feedback de estado |
| Idiomas | Español (en como secundario) |
| Eventos | Eventos básicos del ciclo de vida |
| 1 ejemplo de backend | Node.js + Express + LLM API |
| Documentación | README básico + ejemplo de uso |

### v2 - Funcionalidades Avanzadas

| Diferido | Descripción |
|----------|-------------|
| Modo guiado | Flujo campo a campo con preguntas |
| Historial de chat | Panel visual de conversación |
| Panel de revisión | UI para revisar/editar antes de enviar |
| Comandos de voz | "siguiente", "repetir", "corregir" |
| Validación integrada | `@manufosela/automatic-form-validation` |
| i18n completo | Sistema de traducciones extensible |
| Más ejemplos backend | Python/FastAPI, múltiples proveedores IA |
| Tests de accesibilidad | a11y completo |
| Tests E2E | Pruebas de integración completas |

---

## Arquitectura del Componente

### Uso Declarativo (ejemplo MVP)

```html
<fillout-form-ai-assisted
  endpoint="https://mi-backend.com/api/ai"
  lang="es">

  <form id="contacto">
    <input type="text" name="nombre"
           data-description="Nombre completo del usuario" required>

    <input type="email" name="email"
           data-description="Correo electrónico de contacto" required>

    <input type="tel" name="telefono"
           data-description="Número de teléfono con prefijo de país">

    <select name="pais" data-description="País de residencia">
      <option value="ES">España</option>
      <option value="MX">México</option>
    </select>

    <textarea name="mensaje"
              data-description="Mensaje o comentario adicional"></textarea>

    <button type="submit">Enviar</button>
  </form>

</fillout-form-ai-assisted>
```

### Estructura de Módulos (MVP)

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
│       ├── server.js
│       ├── package.json
│       └── .env.example
├── test/
│   └── fillout-form-ai-assisted.test.js
├── package.json
├── vite.config.js
├── web-test-runner.config.js
└── README.md
```

---

## Fases de Desarrollo MVP

### Fase 1: Setup del Proyecto
- [ ] Clonar repositorio desde GitHub
- [ ] Inicializar proyecto con `npm init`
- [ ] Instalar Lit + Vite (JavaScript vanilla, sin TypeScript)
- [ ] Configurar vite.config.js para librería
- [ ] Configurar Web Test Runner
- [ ] Configurar ESLint + Prettier
- [ ] Crear estructura de carpetas
- [ ] Crear componente vacío inicial

### Fase 2: Core - Analizador de Formularios
- [ ] Detectar `<form>` en el slot
- [ ] Extraer todos los campos (input, select, textarea)
- [ ] Parsear atributos: name, type, required, data-description
- [ ] Generar schema JSON del formulario
- [ ] Tests unitarios

### Fase 3: Core - Reconocimiento de Voz
- [ ] Wrapper para SpeechRecognition API
- [ ] Métodos: start(), stop(), abort()
- [ ] Gestión de permisos del micrófono
- [ ] Eventos: onResult, onError, onEnd
- [ ] Configuración de idioma (es-ES, en-US)
- [ ] Tests unitarios

### Fase 4: Core - Síntesis de Voz (TTS)
- [ ] Wrapper para SpeechSynthesis API
- [ ] Método speak(text, lang)
- [ ] Selección automática de voz por idioma
- [ ] Tests unitarios

### Fase 5: Core - Conector IA
- [ ] Interfaz AiResponse
- [ ] Cliente fetch con POST al endpoint
- [ ] Construcción del payload (transcript + formSchema)
- [ ] Parseo de respuesta
- [ ] Manejo de errores HTTP
- [ ] Tests unitarios (con mock)

### Fase 6: Core - Rellenador de Formularios
- [ ] Recibir fieldsToUpdate de la IA
- [ ] Localizar campo por name en el DOM
- [ ] Actualizar valor según tipo de campo
- [ ] Disparar eventos change/input
- [ ] Feedback visual (clase CSS al rellenar)
- [ ] Tests unitarios

### Fase 7: Componente Principal
- [ ] Integrar todos los módulos core
- [ ] Renderizar botón de micrófono (slot para icono)
- [ ] Estados: idle, listening, processing, error
- [ ] CSS Parts para estilizado externo
- [ ] Propiedades: endpoint, lang, voice-enabled
- [ ] Eventos: voice-start, voice-end, field-updated, form-filled, error
- [ ] Ciclo completo: voz → IA → rellenar → TTS respuesta
- [ ] Tests de integración

### Fase 8: Demo y Ejemplo Backend
- [ ] Crear demo/index.html con formulario de ejemplo
- [ ] Crear backend Node.js + Express
- [ ] Integración con API de LLM (configurable)
- [ ] Prompt system para extraer datos del formulario
- [ ] Variables de entorno para API keys
- [ ] README del backend

### Fase 9: Documentación y Publicación
- [ ] README.md completo
  - Instalación
  - Uso básico
  - Propiedades y eventos
  - CSS Parts disponibles
  - Ejemplo de endpoint
- [ ] Configurar package.json para npm
  - name, version, description
  - main, module, types
  - files, exports
- [ ] Build de producción
- [ ] Publicar en npm

---

## Propiedades del Componente (MVP)

| Propiedad | Tipo | Default | Descripción |
|-----------|------|---------|-------------|
| `endpoint` | string | - | URL del endpoint de IA (requerido) |
| `lang` | string | `'es'` | Idioma: `'es'` o `'en'` |
| `voice-enabled` | boolean | `true` | Habilitar síntesis de voz para respuestas |

---

## CSS Parts (Estilizado Headless)

```css
/* El desarrollador puede estilizar usando ::part() */
fillout-form-ai-assisted::part(container) { }
fillout-form-ai-assisted::part(mic-button) { }
fillout-form-ai-assisted::part(mic-button--listening) { }
fillout-form-ai-assisted::part(mic-button--processing) { }
fillout-form-ai-assisted::part(mic-button--error) { }
fillout-form-ai-assisted::part(status-text) { }

/* Clases aplicadas a campos del formulario */
.fillout-field-updated { }  /* Campo recién actualizado */
.fillout-field-error { }    /* Campo con error */
```

---

## Eventos Emitidos (MVP)

| Evento | Detalle | Descripción |
|--------|---------|-------------|
| `fillout-voice-start` | `{}` | Inicio de grabación de voz |
| `fillout-voice-end` | `{ transcript: string }` | Fin de grabación |
| `fillout-ai-response` | `{ response: AiResponse }` | Respuesta de IA recibida |
| `fillout-field-updated` | `{ field: string, value: any }` | Campo actualizado |
| `fillout-form-filled` | `{ fields: Record<string, any> }` | Todos los campos rellenados |
| `fillout-error` | `{ type: string, message: string }` | Error ocurrido |

---

## Formato del Endpoint de IA

### Request (POST)

```json
{
  "transcript": "Me llamo Juan García y mi correo es juan@ejemplo.com",
  "formSchema": {
    "fields": [
      {
        "name": "nombre",
        "type": "text",
        "description": "Nombre completo del usuario",
        "required": true,
        "currentValue": ""
      },
      {
        "name": "email",
        "type": "email",
        "description": "Correo electrónico de contacto",
        "required": true,
        "currentValue": ""
      }
    ]
  },
  "lang": "es"
}
```

### Response Esperada

```json
{
  "fieldsToUpdate": {
    "nombre": "Juan García",
    "email": "juan@ejemplo.com"
  },
  "message": "He rellenado tu nombre y email. ¿Cuál es tu teléfono?",
  "isComplete": false
}
```

---

## Integración con @manufosela/automatic-form-validation (v2)

La librería usa atributos `data-*` en los campos del formulario:

```html
<input type="email"
       name="email"
       data-description="Correo electrónico"
       data-required="true"
       data-tovalidate="email"
       data-checkrealtime="true">
```

En v2, el componente:
1. Detectará estos atributos de validación
2. Validará los valores antes de aplicarlos
3. Mostrará errores de validación al usuario
4. Integrará con `ValidateForm` de la librería

---

## Dependencias

```json
{
  "dependencies": {
    "lit": "^3.2.0"
  },
  "devDependencies": {
    "vite": "^6.0.0",
    "@web/test-runner": "^0.19.0",
    "@open-wc/testing": "^4.0.0",
    "@esm-bundle/chai": "^4.3.0",
    "eslint": "^8.57.0",
    "prettier": "^3.3.0"
  }
}
```

**IMPORTANTE:** Este proyecto usa JavaScript vanilla con JSDoc para documentación de tipos. Se pueden usar archivos `.d.ts` para exportar tipos, pero el código fuente debe ser `.js`.

---

## Compatibilidad de Navegadores

| Navegador | Web Speech API | Notas |
|-----------|---------------|-------|
| Chrome 33+ | ✅ Completo | Recomendado |
| Edge 79+ | ✅ Completo | Basado en Chromium |
| Safari 14.1+ | ⚠️ Parcial | Solo SpeechSynthesis, no Recognition |
| Firefox | ❌ No soportado | Requiere flag experimental |

El componente detectará soporte y emitirá error si no está disponible.

---

## Próximos Pasos

1. ✅ Plan de acción aprobado
2. **Iniciar Fase 1** - Setup del proyecto
3. Desarrollo iterativo por fases
4. Publicación MVP en npm
5. Feedback de usuarios
6. Planificación v2

---

## Changelog

| Versión | Fecha | Cambios |
|---------|-------|---------|
| Draft 1 | 2026-01-20 | Documento inicial |
| Draft 2 | 2026-01-20 | Definición MVP vs v2, decisiones finales |
