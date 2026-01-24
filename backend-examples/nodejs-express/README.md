# Backend con Node.js + Express

Guia paso a paso para montar el backend de IA usando Node.js y Express.

## Requisitos previos

- Node.js 18 o superior instalado
- Una API key de un proveedor de IA (OpenAI, Anthropic, u Ollama local)

## Paso 1: Verificar que tienes Node.js

Abre una terminal y ejecuta:

```bash
node --version
```

Deberias ver algo como `v18.x.x` o superior. Si no lo tienes, descargalo de https://nodejs.org/

## Paso 2: Ir al directorio del backend

```bash
cd backend-examples/nodejs-express
```

## Paso 3: Instalar dependencias

```bash
npm install
```

Esto instalara `express` y `cors`.

## Paso 4: Configurar las variables de entorno

Copia el archivo de ejemplo:

```bash
cp .env.example .env
```

Abre `.env` con tu editor y configura segun tu proveedor de IA:

### Opcion A: OpenAI (recomendado para empezar)

1. Ve a https://platform.openai.com/api-keys
2. Haz clic en "Create new secret key"
3. Copia la key que empieza por `sk-`
4. Edita `.env`:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-tu-key-aqui
OPENAI_MODEL=gpt-4o-mini
```

### Opcion B: Anthropic

1. Ve a https://console.anthropic.com/settings/keys
2. Crea una nueva API key
3. Edita `.env`:

```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-tu-key-aqui
ANTHROPIC_MODEL=claude-sonnet-4-20250514
```

### Opcion C: Ollama (gratis, modelo local)

1. Instala Ollama desde https://ollama.com/download
2. Descarga un modelo:

```bash
ollama pull llama3
```

3. Edita `.env`:

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3
```

## Paso 5: Iniciar el servidor

```bash
npm start
```

Veras en la terminal:

```
Server running on http://localhost:3000
AI Provider: openai
Endpoint: POST http://localhost:3000/api/ai
```

## Paso 6: Verificar que funciona

En otra terminal, ejecuta:

```bash
curl -X POST http://localhost:3000/api/ai \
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

Deberias recibir algo como:

```json
{
  "fieldsToUpdate": {
    "nombre": "Juan Garcia",
    "email": "juan@ejemplo.com"
  },
  "message": "He rellenado tu nombre y email.",
  "isComplete": true
}
```

## Paso 7: Usar con el componente

Asegurate de que el servidor esta corriendo y configura el componente:

```html
<fillout-form-ai-assisted
  endpoint="http://localhost:3000/api/ai"
  lang="es"
  voice-enabled>

  <form data-validate="true">
    <!-- tus campos aqui -->
  </form>

</fillout-form-ai-assisted>
```

## Paso 8: Modo desarrollo (recarga automatica)

Para desarrollo, usa el modo watch que reinicia el servidor automaticamente al editar:

```bash
npm run dev
```

## Solucion de problemas

### "Error: OPENAI_API_KEY not configured"

Verifica que el archivo `.env` existe y tiene la key configurada. Comprueba que no hay espacios extra.

### "Error: 401 Unauthorized"

Tu API key es incorrecta o ha expirado. Genera una nueva en la consola del proveedor.

### "Error: 429 Too Many Requests"

Has superado el limite de uso de tu API key. Espera un momento o revisa tu plan de uso.

### "Error: ECONNREFUSED" (con Ollama)

Ollama no esta corriendo. Ejecuta:
```bash
ollama serve
```

### El componente no conecta con el servidor

1. Verifica que el servidor esta corriendo (`npm start`)
2. Verifica que el endpoint en el componente es `http://localhost:3000/api/ai`
3. Abre las DevTools del navegador (F12) > Red/Network para ver errores

### CORS error en el navegador

Este servidor ya tiene CORS habilitado. Si usas otro puerto o dominio, el error no deberia ocurrir. Si persiste, verifica que usas la URL correcta.

## Estructura del proyecto

```
nodejs-express/
├── server.js        # Servidor Express con endpoints
├── package.json     # Dependencias
├── .env.example     # Plantilla de variables de entorno
├── .env             # Tu configuracion (NO subir a git)
└── .gitignore       # Excluye node_modules y .env
```
