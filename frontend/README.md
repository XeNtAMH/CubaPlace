# CubaPlace · Frontend

Aplicación React + Vite del marketplace inmobiliario CubaPlace.

## Desarrollo

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Abrir <http://127.0.0.1:5173/>.

## Build

```powershell
npm run build
npm run preview
```

## Variables de entorno

- `VITE_API_URL`: URL base de la API. Por defecto `http://127.0.0.1:8000/api`.

## Estructura

- `src/components`: UI reutilizable.
- `src/context`: autenticación y toasts.
- `src/lib`: cliente HTTP, formato y constantes.
- `src/pages`: pantallas públicas, de vendedor y de administración.
- `src/styles.css`: sistema de diseño y reglas responsive.

Documentación completa del proyecto: [../doc.md](../doc.md).
