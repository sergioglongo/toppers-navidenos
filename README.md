# Toppers Navideños con IA — Generador A4

Aplicación web familiar para subir fotos de caras (personas o mascotas), integrarlas en **15 plantillas navideñas fijas** usando **OpenAI (`gpt-image-2.6-flare`)** con fondo transparente nativo y descargar hojas **A4 en PDF a escala 100%** listas para imprimir y recortar.

## Uso local (desarrollo)

1. Copiá `.env.example` a `.env` y pegá tu `OPENAI_API_KEY=sk-...`
2. Instalá dependencias (solo la primera vez):
   ```bash
   npm install
   ```
3. Iniciá la app:
   ```bash
   npm run dev
   ```
4. Abrí **http://localhost:5178**

## Publicar en EasyPanel

1. Subí esta carpeta a un repositorio de GitHub (asegurate de incluir `public/motifs/` con las 15 plantillas base y **no** subir `.env`, que ya está en `.gitignore`).
2. En **EasyPanel**, creá un nuevo servicio tipo **App**:
   - **Source:** tu repositorio de GitHub (o Docker).
   - **Build Method:** **Dockerfile** (usa el `Dockerfile` de la raíz del proyecto).
   - **Environment Variables:** agregá:
     ```env
     OPENAI_API_KEY=sk-tu-clave-aqui
     PORT=3000
     ```
   - **Domains / Port:** apuntá tu dominio al puerto **`3000`** del contenedor.
3. Hacé clic en **Deploy** y compartí el link con tu familia.
