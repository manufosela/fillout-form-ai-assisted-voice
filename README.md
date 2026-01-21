# fillout-form-ai-assisted-voice

Web Component que permite rellenar formularios mediante asistencia de voz e inteligencia artificial.

## Caracteristicas

- Reconocimiento de voz nativo (Web Speech API)
- Analisis automatico de formularios
- Integracion con endpoint de IA configurable
- Sintesis de voz para respuestas (TTS)
- Componente headless (estilizado via CSS Parts)
- Soporte para Espanol e Ingles

## Instalacion

```bash
npm install fillout-form-ai-assisted-voice
```

## Uso Basico

```html
<fillout-form-ai-assisted
  endpoint="https://mi-backend.com/api/ai"
  lang="es"
  voice-enabled>

  <form>
    <input type="text" name="nombre"
           data-description="Nombre completo del usuario" required>

    <input type="email" name="email"
           data-description="Correo electronico de contacto" required>

    <select name="pais" data-description="Pais de residencia">
      <option value="">Selecciona</option>
      <option value="ES">Espana</option>
      <option value="MX">Mexico</option>
    </select>

    <button type="submit">Enviar</button>
  </form>

</fillout-form-ai-assisted>

<script type="module">
  import 'fillout-form-ai-assisted-voice';
</script>
```

## Propiedades

| Propiedad | Tipo | Default | Descripcion |
|-----------|------|---------|-------------|
| `endpoint` | string | `''` | URL del endpoint de IA (requerido) |
| `lang` | string | `'es'` | Idioma: `'es'` o `'en'` |
| `voice-enabled` | boolean | `true` | Habilitar sintesis de voz para respuestas |

## Atributo data-description

El atributo `data-description` en los campos del formulario ayuda a la IA a comprender el proposito de cada campo:

```html
<input type="tel" name="telefono"
       data-description="Numero de telefono con prefijo internacional">
```

## Metodos Publicos

### getFormSchema()

Obtiene el schema JSON del formulario con los valores actuales.

```javascript
const component = document.querySelector('fillout-form-ai-assisted');
const schema = component.getFormSchema();
console.log(schema);
// {
//   fields: [
//     { name: 'nombre', type: 'text', description: '...', required: true, currentValue: '' },
//     { name: 'email', type: 'email', description: '...', required: true, currentValue: '' }
//   ]
// }
```

### getForm()

Obtiene el elemento `<form>` detectado dentro del componente.

```javascript
const form = component.getForm();
```

### getField(name)

Obtiene un campo del formulario por su nombre.

```javascript
const emailField = component.getField('email');
```

## Eventos

| Evento | Detalle | Descripcion |
|--------|---------|-------------|
| `fillout-ready` | `{ schema, fieldCount }` | Formulario analizado correctamente |
| `fillout-voice-start` | `{}` | Inicio de grabacion de voz |
| `fillout-voice-end` | `{ transcript }` | Fin de grabacion |
| `fillout-ai-response` | `{ response }` | Respuesta de IA recibida |
| `fillout-field-updated` | `{ field, value }` | Campo actualizado |
| `fillout-form-filled` | `{ fields }` | Todos los campos rellenados |
| `fillout-error` | `{ type, message }` | Error ocurrido |

### Ejemplo de uso de eventos

```javascript
const component = document.querySelector('fillout-form-ai-assisted');

component.addEventListener('fillout-ready', (e) => {
  console.log('Formulario listo:', e.detail.fieldCount, 'campos detectados');
  console.log('Schema:', e.detail.schema);
});

component.addEventListener('fillout-error', (e) => {
  console.error('Error:', e.detail.message);
});
```

## CSS Parts

El componente es headless y se puede estilizar completamente usando CSS Parts:

```css
fillout-form-ai-assisted::part(container) {
  /* Contenedor principal */
}

fillout-form-ai-assisted::part(mic-button) {
  /* Boton del microfono */
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #2196f3;
}

fillout-form-ai-assisted::part(mic-button--listening) {
  /* Estado: grabando */
  background: #e53935;
}

fillout-form-ai-assisted::part(mic-button--processing) {
  /* Estado: procesando */
  background: #fb8c00;
}

fillout-form-ai-assisted::part(mic-button--error) {
  /* Estado: error */
  background: #d32f2f;
}

fillout-form-ai-assisted::part(status-text) {
  /* Texto de estado */
}
```

## Formato del Endpoint de IA

### Request (POST)

```json
{
  "transcript": "Me llamo Juan Garcia y mi correo es juan@ejemplo.com",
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
        "description": "Correo electronico de contacto",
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
    "nombre": "Juan Garcia",
    "email": "juan@ejemplo.com"
  },
  "message": "He rellenado tu nombre y email. ¿Cual es tu telefono?",
  "isComplete": false
}
```

## Compatibilidad de Navegadores

| Navegador | Web Speech API | Notas |
|-----------|---------------|-------|
| Chrome 33+ | ✅ Completo | Recomendado |
| Edge 79+ | ✅ Completo | Basado en Chromium |
| Safari 14.1+ | ⚠️ Parcial | Solo SpeechSynthesis |
| Firefox | ❌ No soportado | Requiere flag experimental |

## Desarrollo

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo
npm run dev

# Ejecutar tests
npm test

# Build de produccion
npm run build
```

## Licencia

MIT
