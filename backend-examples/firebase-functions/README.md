# Backend con Firebase Cloud Functions

Guia paso a paso para montar el backend de IA usando Firebase Cloud Functions.

## Requisitos previos

- Node.js 18 o superior instalado
- Una cuenta de Google (para Firebase)
- Una API key de OpenAI

## Paso 1: Instalar Firebase CLI

Si no lo tienes instalado:

```bash
npm install -g firebase-tools
```

Verifica que se instalo correctamente:

```bash
firebase --version
```

## Paso 2: Iniciar sesion en Firebase

```bash
firebase login
```

Se abrira el navegador para que inicies sesion con tu cuenta de Google.

## Paso 3: Crear un proyecto en Firebase

1. Ve a https://console.firebase.google.com/
2. Haz clic en "Agregar proyecto" (o "Add project")
3. Ponle un nombre (ej: `mi-formulario-voz`)
4. Desactiva Google Analytics si no lo necesitas
5. Haz clic en "Crear proyecto"
6. Espera a que se cree y haz clic en "Continuar"

## Paso 4: Activar el plan Blaze (Pay as you go)

Las Cloud Functions requieren el plan Blaze (facturacion por uso):

1. En la consola de Firebase, haz clic en el icono de engranaje (Configuracion)
2. Ve a "Uso y facturacion" > "Detalles y configuracion"
3. Selecciona "Plan Blaze"
4. Agrega un metodo de pago

> Nota: El plan Blaze tiene un tier gratuito generoso. Para uso moderado el coste es minimo.

## Paso 5: Configurar este directorio

Edita el archivo `.firebaserc` y cambia `tu-proyecto-firebase` por el ID de tu proyecto:

```json
{
  "projects": {
    "default": "mi-formulario-voz"
  }
}
```

El ID del proyecto lo encuentras en la URL de la consola de Firebase:
`https://console.firebase.google.com/project/TU-ID-AQUI/overview`

## Paso 6: Instalar dependencias

```bash
cd functions
npm install
cd ..
```

## Paso 7: Configurar la API key de OpenAI

1. Consigue una API key en https://platform.openai.com/api-keys
2. Configura el secreto en Firebase:

```bash
firebase functions:secrets:set OPENAI_API_KEY
```

Te pedira que pegues tu API key. Pegala y pulsa Enter.

## Paso 8: Probar en local

Para probar la funcion en tu maquina antes de subirla:

```bash
cd functions
npm run serve
```

Esto levantara un emulador en `http://localhost:5001/tu-proyecto/us-central1/filloutAi`

Para probarlo:

```bash
curl -X POST http://localhost:5001/tu-proyecto/us-central1/filloutAi \
  -H "Content-Type: application/json" \
  -d '{
    "transcript": "Me llamo Juan Garcia y mi email es juan@ejemplo.com",
    "formSchema": {
      "fields": [
        {"name": "nombre", "type": "text", "description": "Nombre completo", "required": true, "currentValue": ""},
        {"name": "email", "type": "email", "description": "Correo electronico", "required": true, "currentValue": ""}
      ],
      "hasValidation": false
    },
    "lang": "es"
  }'
```

> Nota: Para que funcione en local necesitas exportar la variable de entorno:
> `export OPENAI_API_KEY=sk-tu-key-aqui`

## Paso 9: Desplegar a produccion

```bash
firebase deploy --only functions
```

Al terminar, veras algo como:

```
Function URL (filloutAi): https://filloutai-XXXXX-uc.a.run.app
```

Esa URL es la que usaras como `endpoint` en el componente.

## Paso 10: Usar en tu formulario

```html
<fillout-form-ai-assisted
  endpoint="https://filloutai-XXXXX-uc.a.run.app"
  lang="es"
  voice-enabled>

  <form data-validate="true">
    <!-- tus campos aqui -->
  </form>

</fillout-form-ai-assisted>
```

## Solucion de problemas

### "Error: OPENAI_API_KEY not configured"

Ejecuta de nuevo:
```bash
firebase functions:secrets:set OPENAI_API_KEY
```
Y luego:
```bash
firebase deploy --only functions
```

### "Error: 429 Too Many Requests"

Tu API key de OpenAI ha superado el limite de uso. Revisa tu plan en https://platform.openai.com/usage

### "Error: CORS"

La funcion ya tiene CORS habilitado. Si aun asi hay problemas, verifica que la URL del endpoint sea exactamente la que Firebase te dio al desplegar.

### "Error: functions requires Blaze plan"

Necesitas activar el plan Blaze (Paso 4). Las Cloud Functions no funcionan con el plan gratuito Spark.
