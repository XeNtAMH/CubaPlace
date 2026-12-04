# CubaPlace

Marketplace inmobiliario para Cuba: los vendedores pagan una suscripción mensual por transferencia (Transfermóvil a tarjeta BPA) y publican sus inmuebles; los compradores exploran y contactan sin crear cuenta.

- **Backend:** Django 5 + Django REST Framework + JWT
- **Frontend:** React 19 + Vite + React Router
- **Datos y archivos:** Supabase Postgres + Supabase Storage (S3 compatible)
- **Activación:** manual por el administrador después de confirmar el pago por Transfermóvil
- **Documentación completa:** [doc.md](doc.md)

## Funcionalidad principal

- Planes mensuales en CUP: **Básico 200**, **Profesional 500** y **Agencia 700**.
- Cobro externo: la app muestra la tarjeta BPA y los pasos de Transfermóvil; **no registra pagos**.
- El administrador activa manualmente 1 mes y elige el plan con el que se activa la cuenta.
- Un vendedor nuevo no tiene plan: puede entrar, ver la web y preparar anuncios como borradores.
- Los anuncios se hacen públicos solo cuando el administrador confirma el pago y activa el plan.
- Recuperación de contraseña: el vendedor contacta al administrador por WhatsApp o correo.
- El administrador tiene el mejor plan de forma permanente, sin vencimiento ni límites.
- Confirmación al cerrar sesión.
- Notas internas por vendedor en el panel admin.
- Moderación de anuncios (ocultar, mostrar, destacar) y auditoría de acciones.
- SEO: metadatos por página, Open Graph, JSON-LD, `sitemap.xml` y `robots.txt`.
- Seguridad: Argon2, cabeceras CSP/HSTS en el Worker, rate limiting y rutas privadas `noindex`.

## Inicio rápido

### 1. Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000
```

API: <http://127.0.0.1:8000/api/> · Documentación: <http://127.0.0.1:8000/api/docs/> · Admin Django: <http://127.0.0.1:8000/admin/>

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

App: <http://127.0.0.1:5173/>

## Datos de demostración (opcional)

La base de datos de desarrollo parte vacía. Crea tu propio administrador con:

```bash
cd backend
python manage.py createsuperuser
```

Si necesitas contenido de ejemplo para probar la interfaz, ejecuta `python manage.py seed_demo` en local. Ese comando crea vendedores, anuncios y contactos de prueba; **no lo ejecutes en producción**.

## Estructura

```text
CubaPlace/
├── backend/          Django, DRF, migraciones y seed de demo
├── frontend/         React + Vite + Worker de Cloudflare + proyecto Android
├── render.yaml       Blueprint de despliegue del backend en Render
├── ANDROID.md        Compilación de APK/AAB y publicación en Play Store
├── doc.md            Arquitectura, API, despliegue y mejoras
├── README.md
└── .gitignore
```

## Despliegue

- **Backend (Render):** importa el repositorio como Blueprint; `render.yaml` crea `cubaplace-api` usando `backend/build.sh`. Configura `DATABASE_URL`, Supabase Storage (bucket público) y los dominios reales. Crea el superusuario con `python manage.py createsuperuser` desde la Shell de Render.
- **Frontend (Cloudflare Workers):** ajusta `API_ORIGIN` en `frontend/wrangler.jsonc`, ejecuta `npm run deploy` y añade el dominio en Cloudflare. `VITE_API_URL=/api` ya es el valor por defecto en producción.
- El Worker sirve la SPA y proxifica `/api`, `/robots.txt` y `/sitemap.xml` al backend, por lo que el navegador usa el mismo origen.

Detalle paso a paso en [doc.md](doc.md#14-despliegue).

## Android

La app Android usa Capacitor 8 y reutiliza el mismo frontend y la misma API. Para compilar un APK de prueba o un AAB de Play Store:

```bash
cd frontend
copy .env.android.example .env.android
npm run android:sync
npm run android:open
```

Guía completa de requisitos, firma, generación de AAB y publicación en Play Store en [ANDROID.md](ANDROID.md).

## Notas

- Sin `DATABASE_URL`, el backend usa SQLite local. En producción se configura Supabase Postgres.
- Sin `SUPABASE_S3_ENDPOINT`, las imágenes se guardan en `backend/media/`.
- El restablecimiento de contraseña lo gestiona el administrador por WhatsApp o correo; no se envían enlaces automáticos.
- Configura `BILLING_CARD_NUMBER` (por defecto `9204129979085901`), `BILLING_CARD_HOLDER`, `BILLING_CONTACT_PHONE` y `BILLING_CONTACT_EMAIL` para mostrar los datos reales de cobro por Transfermóvil.
- En Windows, si Vite falla con `Cannot find native binding`, ejecuta:
  `npm install @rolldown/binding-win32-x64-msvc --no-save --no-audit --no-fund`
- `seed_demo` borra y recrea los vendedores de demostración; no lo ejecutes en producción.
