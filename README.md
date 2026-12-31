# PhotoShare · Boda 💍📸

Aplicación web para compartir fotografías de una boda mediante códigos QR.
Los invitados escanean el QR, seleccionan sus fotos y se guardan automáticamente
en una carpeta privada de Google Drive asociada al evento.

## Tecnologías
- **Frontend:** React + Vite + React Router + Tailwind/CSS + qrcode + browser-image-compression
- **Backend:** Google Apps Script (Web App)
- **Almacenamiento:** Google Drive (carpetas privadas por evento)
- **Base de metadatos:** Google Sheets
- **Hosting:** GitHub Pages (frontend estático)

## Estructura

photoshare/
├── public/
├── src/
│ ├── components/
│ ├── pages/
│ ├── services/
│ ├── hooks/
│ ├── utils/
│ ├── styles/
│ ├── App.jsx
│ └── main.jsx
├── apps-script/
│ ├── Code.gs
│ └── Config.gs
├── .env.example
├── package.json
└── vite.config.js

## 🚀 Puesta en marcha local

1. Instala dependencias:
   ```bash
   npm install