# fillout-form-ai-assisted-voice

Web Component que permite rellenar formularios mediante asistencia de voz e inteligencia artificial.

## Caracteristicas

- Reconocimiento de voz nativo (Web Speech API)
- Analisis automatico de formularios
- Validacion automatica de campos (integrado con `@manufosela/automatic-form-validation`)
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

  <form data-validate="true" data-checkrealtime="true">
    <input type="text" name="nombre"
           data-description="Nombre completo del usuario"
           data-required="true"
           data-tovalidate="alpha">

    <input type="email" name="email"
           data-description="Correo electronico de contacto"
           data-required="true"
           data-tovalidate="email">

    <input type="tel" name="telefono"
           data-description="Numero de telefono"
           data-tovalidate="tel"
           data-info="Formato: +34 612345678">

    <select name="pais" data-description="Pais de residencia" data-required="true">
      <option value="">Selecciona</option>
      <option value="ES">Espana</option>
      <option value="MX">Mexico</option>
    </select>

    <button type="submit" data-checkform="true">Enviar</button>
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

## Validacion de Formularios

El componente integra `@manufosela/automatic-form-validation` para validacion automatica.

### Atributos del Formulario

| Atributo | Valor | Descripcion |
|----------|-------|-------------|
| `data-validate` | `"true"` | Activa la validacion en el formulario |
| `data-checkrealtime` | `"true"` | Valida al perder el foco (blur) |

### Atributos de los Campos

| Atributo | Valor | Descripcion |
|----------|-------|-------------|
| `data-required` | `"true"` | Marca el campo como obligatorio |
| `data-tovalidate` | `string` | Tipo de validacion a aplicar |
| `data-info` | `string` | Informacion adicional (formato esperado) |

### Atributo del Boton Submit

| Atributo | Valor | Descripcion |
|----------|-------|-------------|
| `data-checkform` | `"true"` | El boton valida todo el formulario antes de enviar |

### Tipos de Validacion (data-tovalidate)

| Tipo | Descripcion | Ejemplo |
|------|-------------|---------|
| `email` | Correo electronico | `usuario@dominio.com` |
| `tel` | Telefono | `+34 612345678` |
| `nif` | NIF/DNI espanol | `12345678A` |
| `date` | Fecha | `2024-01-15` |
| `url` | URL | `https://ejemplo.com` |
| `int` | Numero entero | `42` |
| `float` | Numero decimal | `3.14` |
| `alpha` | Solo letras | `Juan Garcia` |
| `alphanum` | Alfanumerico | `ABC123` |

### Ejemplo con Validacion

```html
<form data-validate="true" data-checkrealtime="true">
  <input name="nombre"
         data-required="true"
         data-tovalidate="alpha"
         data-description="Nombre completo">

  <input name="email"
         data-required="true"
         data-tovalidate="email"
         data-description="Correo electronico">

  <input name="nif"
         data-tovalidate="nif"
         data-info="Formato: 12345678A"
         data-description="Documento de identidad">

  <button type="submit" data-checkform="true">Enviar</button>
</form>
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

### validate(value, type, element?)

Valida un valor contra un tipo de validacion especifico.

```javascript
const isValid = component.validate('test@email.com', 'email');
console.log(isValid); // true
```

### validateAll()

Valida todos los campos del formulario. Retorna `true` si todos son validos.

```javascript
const allValid = component.validateAll();
if (allValid) {
  console.log('Formulario valido');
}
```

### addValidator(name, fn)

Agrega un validador personalizado.

```javascript
component.addValidator('customCode', (value, element, validator) => {
  // Validar que sea un codigo de 6 digitos
  return /^\d{6}$/.test(value);
});
```

```html
<input name="codigo" data-tovalidate="customCode">
```

### getValidator()

Obtiene la instancia de ValidateForm para configuracion avanzada.

```javascript
const validator = component.getValidator();
```

### activateValidation()

Reactiva la validacion despues de modificar el formulario dinamicamente.

```javascript
// Despues de agregar campos dinamicos
component.activateValidation();
```

### speak(text)

Sintetiza texto a voz usando la API de SpeechSynthesis.

```javascript
await component.speak('Formulario completado correctamente');
```

## Ciclo de Funcionamiento

El componente sigue este flujo cuando el usuario interactua por voz:

1. El usuario pulsa el boton del microfono
2. `VoiceRecognition` captura y transcribe la voz
3. La transcripcion se envia al endpoint de IA junto con el schema del formulario
4. La IA responde con los campos a rellenar y un mensaje
5. `FormFiller` actualiza los campos del formulario
6. `VoiceSynthesis` lee el mensaje de respuesta (si `voice-enabled`)
7. Se despachan eventos para cada campo actualizado

## Eventos

| Evento | Detalle | Descripcion |
|--------|---------|-------------|
| `fillout-ready` | `{ schema, fieldCount, hasValidation }` | Formulario analizado correctamente |
| `fillout-voice-start` | `{}` | Inicio de grabacion de voz |
| `fillout-voice-end` | `{ transcript }` | Fin de grabacion |
| `fillout-ai-response` | `{ response }` | Respuesta de IA recibida |
| `fillout-field-updated` | `{ field, value }` | Campo actualizado |
| `fillout-form-filled` | `{ fields }` | Todos los campos rellenados |
| `fillout-form-submit` | `{ data }` | Formulario validado y enviado correctamente |
| `fillout-validation-error` | `{ errors }` | Errores de validacion detectados |
| `fillout-error` | `{ type, message }` | Error ocurrido |

### Ejemplo de uso de eventos

```javascript
const component = document.querySelector('fillout-form-ai-assisted');

component.addEventListener('fillout-ready', (e) => {
  console.log('Formulario listo:', e.detail.fieldCount, 'campos detectados');
  console.log('Validacion activa:', e.detail.hasValidation);
  console.log('Schema:', e.detail.schema);
});

component.addEventListener('fillout-form-submit', (e) => {
  console.log('Formulario enviado:', e.detail.data);
  // Enviar datos al servidor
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

## Backend de Ejemplo

El proyecto incluye dos backends de ejemplo. Cada uno tiene su propio README con instrucciones detalladas paso a paso.

### Opcion 1: Node.js + Express (desarrollo local)

Ideal para desarrollo y prototipado rapido. Soporta OpenAI, Anthropic y Ollama (modelos locales).

```bash
cd backend-examples/nodejs-express
cp .env.example .env
# Editar .env con tu API key
npm install
npm start
```

Ver instrucciones completas en [`backend-examples/nodejs-express/README.md`](backend-examples/nodejs-express/README.md)

### Opcion 2: Firebase Cloud Functions (produccion)

Ideal para desplegar en produccion sin gestionar servidores. Escalado automatico.

```bash
cd backend-examples/firebase-functions
# Configurar proyecto Firebase
firebase functions:secrets:set OPENAI_API_KEY
cd functions && npm install && cd ..
firebase deploy --only functions
```

Ver instrucciones completas en [`backend-examples/firebase-functions/README.md`](backend-examples/firebase-functions/README.md)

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
