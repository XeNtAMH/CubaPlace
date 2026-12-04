# CubaPlace — Documentación técnica y de producto

> Marketplace inmobiliario para Cuba: vendedores con suscripción mensual, compradores sin registro.
>
> **Estado:** MVP funcional, validado localmente con datos de demostración.
> **Última actualización:** 3 de diciembre de 2026.

---

## Índice

1. [Visión y propuesta de valor](#1-visión-y-propuesta-de-valor)
2. [Decisiones de producto](#2-decisiones-de-producto)
3. [Arquitectura](#3-arquitectura)
4. [Modelo de datos](#4-modelo-de-datos)
5. [Lógica de visibilidad](#5-lógica-de-visibilidad)
6. [Planes, suscripciones y cobro](#6-planes-suscripciones-y-cobro)
7. [API REST](#7-api-rest)
8. [Frontend](#8-frontend)
9. [Seguridad y antispam](#9-seguridad-y-antispam)
10. [Imágenes y almacenamiento](#10-imágenes-y-almacenamiento)
11. [SEO y rendimiento](#11-seo-y-rendimiento)
12. [Configuración local](#12-configuración-local)
13. [Configuración de Supabase](#13-configuración-de-supabase)
14. [Despliegue](#14-despliegue)
15. [App móvil / APK](#15-app-móvil--apk)
16. [Pruebas realizadas](#16-pruebas-realizadas)
17. [Debilidades y mejoras recomendadas](#17-debilidades-y-mejoras-recomendadas)
18. [Roadmap](#18-roadmap)
19. [Variables de entorno](#19-variables-de-entorno)
20. [Comandos útiles](#20-comandos-útiles)

---

## 1. Visión y propuesta de valor

CubaPlace conecta a personas que quieren comprar o alquilar un inmueble en Cuba con vendedores, agentes y agencias que pagan una suscripción mensual para mantener sus anuncios visibles.

### Para el comprador

- No necesita cuenta.
- Explora el catálogo, filtra por ciudad, tipo, operación, habitaciones y precio.
- Ve la ficha completa con fotos, medidas, comodidades y ubicación.
- Contacta directo por WhatsApp, teléfono o formulario.
- Cero comisiones para el comprador.

### Para el vendedor

- Cuenta con correo y contraseña.
- Panel para crear, editar, publicar, pausar, vender o archivar anuncios.
- Portada, galería, título, descripción, precio, moneda, medidas, ubicación, comodidades y datos de contacto.
- Bandeja de contactos con estado y notas internas.
- Suscripción mensual con planes según cantidad de anuncios y fotos.

### Para el administrador del SaaS

- Panel propio para ver métricas del negocio.
- Gestión de vendedores: activar, suspender, verificar y cambiar de plan.
- Activación mensual con el plan que pagó el vendedor (el cobro se coordina fuera de la app).
- Notas internas por vendedor, visibles solo para el equipo administrador.
- Moderación de anuncios: ocultar, mostrar y destacar.
- Bandeja global de contactos.
- Auditoría de acciones sensibles.
- Django Admin como respaldo operativo.

### Principio rector

**Django es la única puerta de entrada a los datos.** Supabase se usa como base de datos gestionada y almacenamiento de archivos, no como segundo sistema de autenticación. Esto evita sincronizar usuarios entre Supabase Auth y Django y mantiene una sola fuente de verdad para permisos, reglas de negocio y visibilidad.

---

## 2. Decisiones de producto

### 2.1. Los compradores no se registran

**Decisión:** solo los vendedores tienen cuenta.

**Motivos:**

- El comprador quiere ver precios y contactar rápido; un registro obligatorio reduce la conversión.
- El contacto directo por WhatsApp es el canal natural en Cuba.
- Menos cuentas = menos datos personales que custodiar, menos soporte y menos fricción.
- El vendedor recibe un `Lead` con nombre, teléfono/correo y mensaje, sin necesidad de que el comprador tenga perfil.

**Consecuencias:**

- No hay favoritos persistentes ni alertas personalizadas en esta versión. Se pueden añadir con `localStorage` o con un identificador anónimo.
- El formulario de contacto es el único punto donde se capturan datos del comprador.
- La analítica de compradores se limita a visitas por anuncio y origen del lead.

### 2.2. Todos los usuarios registrados son vendedores

No existe el rol “comprador”. El personal del SaaS se distingue con `is_staff` y `is_superuser` de Django.

### 2.3. La visibilidad se calcula, no se guarda

No hay un campo `is_visible` en cada anuncio. La visibilidad se deriva de:

- estado del anuncio,
- moderación administrativa,
- estado de la cuenta del vendedor,
- estado y fecha de la suscripción.

**Ventaja:** suspender o reactivar una cuenta oculta o muestra todos sus anuncios al instante, sin migraciones ni procesos de sincronización. No hay riesgo de anuncios “desincronizados”.

### 2.4. Cobro externo por Transfermóvil (sin registrar pagos)

**Decisión:** la plataforma **no registra pagos**. El vendedor paga por transferencia a la tarjeta BPA del propietario usando Transfermóvil, y el pago se coordina directamente con el administrador por WhatsApp o correo.

**Consecuencias:**

- No existe un modelo `Payment` ni un historial de pagos en la app.
- El frontend del vendedor muestra los datos de la tarjeta BPA, el importe mensual del plan y los pasos para transferir y enviar el comprobante.
- Cuando el administrador confirma la transferencia, activa la cuenta manualmente y elige el plan que corresponde al monto recibido.
- La activación siempre cubre **1 mes** y no guarda importe, método ni referencia.
- La conciliación contable vive fuera de CubaPlace (banco/Transfermóvil y registros propios del negocio).

### 2.5. Suscripción vencida no bloquea la edición

El vendedor puede seguir creando y editando anuncios con la suscripción vencida. Sus anuncios simplemente no aparecen en el catálogo público hasta que renueve. Esto evita perder trabajo y facilita la reactivación.

### 2.6. Anuncios con borrado lógico

`Property.deleted_at` permite “eliminar” sin destruir datos. Los anuncios eliminados no aparecen en el panel del vendedor ni en el catálogo, pero quedan en la base para auditoría o recuperación manual.

---

## 3. Arquitectura

### 3.1. Diagrama general

```mermaid
flowchart LR
    B[Comprador anónimo] --> FE[React SPA]
    V[Vendedor] --> FE
    A[Administrador] --> FE
    FE -->|HTTPS + JWT| API[Django REST API]
    MOB[App móvil / APK] -->|HTTPS + JWT| API
    API --> DB[(Supabase Postgres)]
    API --> ST[(Supabase Storage S3)]
    API --> ADM[Django Admin]
    API --> MAIL[Email / notificaciones]
```

### 3.2. Stack

| Capa | Tecnología | Versión probada |
| --- | --- | --- |
| Backend | Django | 5.2.20 |
| API | Django REST Framework | 3.18.3 |
| Auth | SimpleJWT | 5.5.1 |
| Filtros | django-filter | 26.2 |
| OpenAPI | drf-spectacular | 0.30.0 |
| Base de datos local | SQLite | incluida en Python |
| Base de datos producción | Supabase Postgres | PostgreSQL 15+ |
| Archivos producción | Supabase Storage (S3) | compatible S3 |
| Imágenes | Pillow | 13.0.0 |
| Frontend | React | 19.3.1 |
| Build | Vite | 8.4.1 |
| Rutas | React Router | 7.18.7 |
| HTTP | Axios | 1.22.0 |
| Iconos | lucide-react | 1.86.0 |
| Lint | oxlint | 1.94.0 |
| Python | CPython | 3.14.8 |
| Node | Node.js | 22.20.0 |
| npm | npm | 10.9.3 |

### 3.3. Por qué Supabase solo como Postgres + Storage

**Alternativa descartada:** usar Supabase Auth para vendedores y Django solo como API.

**Problemas de esa alternativa:**

- Dos sistemas de identidad que sincronizar.
- Tokens, refresh y permisos en dos lugares.
- RLS de Supabase y permisos de Django pueden contradecirse.
- Mayor complejidad para la app móvil y para el panel de administración.

**Decisión actual:**

- Django emite y valida JWT.
- Django aplica permisos y reglas de negocio.
- Supabase solo almacena datos y archivos.
- Las credenciales de Postgres y Storage viven únicamente en el backend.
- El frontend nunca habla directo con Supabase.

**Ventajas:**

- Una sola fuente de verdad para auth y permisos.
- El admin de Django funciona sin integraciones extra.
- La app móvil usa exactamente la misma API.
- Se puede migrar de Supabase a otro Postgres/S3 sin tocar el frontend.

**Cuándo reconsiderar Supabase Auth:** si se necesita login social, MFA gestionado, verificación de correo automática o RLS para acceso directo desde el cliente. Aun así, se recomienda mantener Django como capa de negocio.

### 3.4. Estructura del repositorio

```text
CubaPlace/
├── backend/
│   ├── config/                 # settings, urls, wsgi, asgi
│   ├── apps/
│   │   ├── accounts/           # usuario, registro, login, perfil
│   │   ├── billing/            # planes, suscripciones y cobro externo
│   │   ├── properties/         # anuncios, imágenes, catálogo
│   │   ├── leads/              # contactos de compradores
│   │   ├── administration/     # API del panel admin
│   │   └── common/             # auditoría, paginación, imágenes
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/         # UI reutilizable
│   │   ├── context/            # auth y toasts
│   │   ├── lib/                # API, formato, constantes
│   │   ├── pages/              # públicas, seller y admin
│   │   ├── App.jsx
│   │   └── styles.css
│   ├── package.json
│   └── .env.example
├── doc.md
├── README.md
└── .gitignore
```

---

## 4. Modelo de datos

### 4.1. Diagrama entidad-relación

```mermaid
erDiagram
    User ||--o| Subscription : tiene
    Plan ||--o{ Subscription : define
    User ||--o{ Property : publica
    Property ||--o{ PropertyImage : galeria
    Property ||--o{ Lead : recibe
    User ||--o{ Lead : atiende
    User ||--o{ AuditLog : ejecuta
```

### 4.2. `User` (`accounts.User`)

Usuario personalizado con email como identificador. No existe `username`.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `email` | EmailField único | Login y contacto |
| `full_name` | CharField(150) | Nombre visible |
| `phone` | CharField(30) | Opcional |
| `whatsapp` | CharField(30) | Opcional |
| `is_seller` | Boolean | `True` por defecto |
| `is_verified` | Boolean | Insignia “Verificado” otorgada por el admin |
| `email_verified` | Boolean | Correo confirmado por el usuario |
| `admin_notes` | Text | Notas internas del administrador sobre el vendedor |
| `is_active` | Boolean | Desactivar cuenta |
| `is_staff` | Boolean | Acceso al panel admin |
| `created_at` | DateTime | Alta |

Propiedad calculada: `display_name` devuelve `full_name` o la parte local del correo.

### 4.3. `Plan` (`billing.Plan`)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `name` | CharField(80) | Básico, Profesional, Agencia |
| `slug` | SlugField único | `basico`, `profesional`, `agencia` |
| `description` | Text | Texto comercial |
| `price` | Decimal(10,2) | Precio mensual en CUP |
| `currency` | Choices | CUP por defecto (también admite USD, EUR, MLC) |
| `billing_period_months` | PositiveSmallInt | 1 (cobro mensual) |
| `max_active_listings` | PositiveSmallInt | `0` = ilimitado |
| `max_images_per_property` | PositiveSmallInt | Límite de galería |
| `features` | JSON | Lista de beneficios |
| `is_active` | Boolean | Visible para vendedores |
| `sort_order` | PositiveSmallInt | Orden comercial |

### 4.4. `Subscription` (`billing.Subscription`)

Relación uno a uno con `User`.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `seller` | OneToOne(User) | Un plan por vendedor |
| `plan` | FK(Plan, PROTECT) | No se borra un plan con suscripciones |
| `status` | Choices | `trialing`, `active`, `past_due`, `suspended`, `expired`, `canceled` |
| `started_at` | Date | Inicio histórico |
| `current_period_start` | Date | Inicio del periodo pagado |
| `current_period_end` | Date | Fin del periodo |
| `auto_renew` | Boolean | Preparado para renovación automática |
| `notes` | Text | Motivos de suspensión, historial |
| `updated_at` | DateTime | Última modificación |

Propiedades calculadas:

- `is_expired_by_date`: `current_period_end < hoy`.
- `has_access`: estado `trialing` o `active` **y** no vencida por fecha.
- `effective_status`: si está activa/trial pero la fecha pasó, devuelve `expired`.
- `days_left`: días restantes, nunca negativo.

### 4.5. Cobro externo (sin modelo `Payment`)

No existe una tabla de pagos. La suscripción solo guarda estado, plan y fechas del periodo. El comprobante y la conciliación de la transferencia viven fuera de la app.

La activación administrativa actualiza:

- `plan`: el plan que el administrador elige según lo que pagó el vendedor.
- `status`: `active`.
- `current_period_start` y `current_period_end`: exactamente 1 mes.
- `notes`: opcionalmente, una línea con la fecha y una nota interna.

Si en el futuro se integra una pasarela, se puede añadir un modelo de pagos o usar el historial del proveedor sin cambiar la lógica de visibilidad.

### 4.6. `Property` (`properties.Property`)

| Grupo | Campos |
| --- | --- |
| Identidad | `id`, `slug` único, `title`, `description` |
| Clasificación | `property_type` (`house`, `apartment`, `land`, `commercial`, `other`), `listing_type` (`sale`, `rent`), `status` (`draft`, `published`, `sold`, `archived`) |
| Precio | `price` Decimal(14,2), `currency` (USD, EUR, CUP, MLC) |
| Medidas | `bedrooms`, `bathrooms`, `area_m2`, `land_m2`, `parking_spaces`, `year_built` |
| Ubicación | `address`, `neighborhood`, `city`, `province`, `country`, `latitude`, `longitude` |
| Extras | `amenities` JSON (máx. 30), `contact_name`, `contact_phone`, `contact_whatsapp` |
| Medios | `cover_image`, galería en `PropertyImage` |
| Moderación | `is_featured`, `admin_hidden`, `admin_hidden_reason` |
| Métricas | `views_count` |
| Ciclo de vida | `created_at`, `updated_at`, `published_at`, `deleted_at` |

Índices:

- `(status, admin_hidden, deleted_at)`
- `(city, property_type)`
- `(-created_at)`

Slug: se genera desde el título y se le añade un sufijo aleatorio si colisiona.

### 4.7. `PropertyImage`

| Campo | Tipo | Notas |
| --- | --- | --- |
| `property` | FK(Property) | Galería |
| `image` | ImageField | WebP optimizado |
| `caption` | CharField(160) | Opcional |
| `sort_order` | PositiveSmallInt | Orden |
| `created_at` | DateTime | Alta |

La portada (`cover_image`) es independiente de la galería, pero puede apuntar al mismo archivo que una imagen de galería mediante “Usar como portada”.

### 4.8. `Lead` (`leads.Lead`)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `property` | FK(Property) | Anuncio contactado |
| `seller` | FK(User) | Dueño del anuncio |
| `name` | CharField(120) | Nombre del interesado |
| `email` | EmailField | Opcional |
| `phone` | CharField(30) | Opcional |
| `message` | Text | Mínimo 10 caracteres |
| `status` | Choices | `new`, `contacted`, `closed`, `spam` |
| `seller_notes` | Text | Notas internas del vendedor |
| `source` | CharField(40) | `web` por defecto |
| `ip_address` | GenericIPAddress | Antispam/auditoría |
| `user_agent` | CharField(300) | Antispam/auditoría |
| `created_at` | DateTime | Alta |

### 4.9. `AuditLog` (`common.AuditLog`)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `actor` | FK(User, null) | Admin responsable |
| `action` | Choices | Suspender, activar, ocultar, mostrar, verificar, actualizar notas |
| `target_type` | CharField(40) | Modelo afectado |
| `target_id` | CharField(40) | ID afectado |
| `metadata` | JSON | Motivo, plan, indicadores de notas, etc. |
| `ip_address` | GenericIPAddress | Origen |
| `created_at` | DateTime | Alta |

---

## 5. Lógica de visibilidad

### 5.1. Regla central

Un anuncio es público si y solo si se cumplen **todas** estas condiciones:

```text
Property.deleted_at IS NULL
AND Property.status = 'published'
AND Property.admin_hidden = false
AND Owner.is_active = true
AND Owner.subscription.status IN ('trialing', 'active')
AND (Owner.subscription.current_period_end >= today
     OR Owner.subscription.current_period_end IS NULL)
```

Implementación: `PropertyQuerySet.public()` en `backend/apps/properties/models.py`.

### 5.2. Matriz de estados

| Situación | `visibility` | ¿Aparece en catálogo? |
| --- | --- | --- |
| Borrador | `draft` | No |
| Publicado + suscripción activa + fecha vigente | `public` | Sí |
| Publicado + suscripción vencida por fecha | `hidden_subscription` | No |
| Publicado + suscripción suspendida/vencida/cancelada | `hidden_subscription` | No |
| Publicado + sin suscripción | `hidden_subscription` | No |
| Publicado + `admin_hidden = true` | `hidden_moderation` | No |
| Publicado + cuenta desactivada | `hidden_account` | No |
| Vendido | `sold` | No |
| Archivado | `archived` | No |
| Eliminado lógicamente | `deleted` | No |

### 5.3. Por qué no guardar `is_visible`

Si se guardara un booleano por anuncio:

- Habría que actualizar todos los anuncios al suspender/reactivar un vendedor.
- Un fallo a mitad de proceso dejaría datos inconsistentes.
- Un cron retrasado mostraría anuncios impagados.
- Habría que duplicar la regla en varias partes.

Con la visibilidad derivada:

- Suspender una cuenta es un solo `UPDATE` sobre la suscripción.
- Reactivar es igual de simple.
- El catálogo siempre refleja el estado real.
- El costo es una consulta con `JOIN` a suscripción, aceptable para este volumen.

### 5.4. Estados efectivos vs. estados almacenados

Una suscripción puede estar guardada como `active` pero tener `current_period_end` en el pasado. En ese caso:

- `effective_status` devuelve `expired`.
- `has_access` devuelve `False`.
- `public()` la excluye por la condición de fecha.

Esto evita depender de un cron para ocultar anuncios. El cron `sync_expired_subscriptions()` existe para mantener coherentes los reportes, pero no es imprescindible para la visibilidad.

### 5.5. Casos límite

- **Vendedor sin suscripción:** sus anuncios no son públicos. El admin puede crearle una suscripción vencida y luego activarla.
- **Suscripción sin `current_period_end`:** se considera vigente si el estado es `trialing`/`active`. Útil para planes manuales indefinidos.
- **Anuncio destacado pero vencido:** no aparece. La condición de suscripción tiene prioridad.
- **Anuncio destacado y oculto por moderación:** no aparece. La moderación tiene prioridad.
- **Cuenta desactivada:** todos sus anuncios se ocultan aunque la suscripción esté activa.
- **Vendedor con plan ilimitado:** `max_active_listings = 0` significa sin límite.
- **Límite de anuncios:** se valida al publicar, no al crear borradores.
- **Límite de imágenes:** se valida al subir a la galería; la portada no consume el cupo de galería.

---

## 6. Planes, suscripciones y cobro

### 6.1. Planes iniciales

| Plan | Precio | Anuncios | Fotos por anuncio | Público objetivo |
| --- | ---: | ---: | ---: | --- |
| Básico | 200 CUP/mes | 3 | 8 | Vendedores particulares |
| Profesional | 500 CUP/mes | 10 | 15 | Agentes con cartera |
| Agencia | 700 CUP/mes | Ilimitados | 20 | Agencias y equipos |

Los planes se siembran con una migración de datos (`billing/0002_seed_plans.py`) y se actualizaron a CUP en `billing/0003_alter_plan_currency_delete_payment.py`. Se pueden editar desde Django Admin o desde `POST/PATCH /api/admin/plans/`. El cobro es siempre mensual: `billing_period_months = 1`.

### 6.2. Prueba gratuita

Al registrarse:

- Se crea el usuario.
- Se crea una `Subscription` con estado `trialing`.
- Plan inicial: el primero activo por `sort_order` (Básico).
- Duración: 14 días.
- `current_period_end = hoy + 14 días`.

El vendedor puede publicar de inmediato. Al vencer la prueba, los anuncios se ocultan automáticamente por fecha.

### 6.3. Activación y cobro externo

Flujo operativo:

1. El vendedor elige un plan en **Suscripción** y ve los datos de la tarjeta BPA.
2. Transfiere el importe mensual por **Transfermóvil** a la tarjeta del propietario.
3. Envía el comprobante por WhatsApp o correo y coordina la activación con el administrador.
4. El admin entra a **Vendedores**, busca la cuenta y pulsa **Activar**.
5. El modal solo permite elegir el **plan con el que se activará la cuenta** y unas notas internas opcionales. No pide monto, método, referencia ni fecha de pago.
6. El backend llama a `activate_subscription()` y deja la suscripción `active` por **1 mes**.
7. Los anuncios se vuelven públicos al instante, sin tocar cada anuncio.

Regla de extensión:

- Si el periodo actual aún no venció, el nuevo mes empieza **el día siguiente** al vencimiento actual. Así un pago anticipado no pierde días.
- Si ya venció, el nuevo periodo empieza hoy.
- `period_end = add_months(period_start, 1) - 1 día`.
- No se crea ningún registro de pago.

Ejemplo: activación de 1 mes con periodo actual hasta 27 de diciembre → nuevo periodo del 28 de diciembre al 27 de enero.

La UI del vendedor obtiene los datos de cobro desde `GET /api/my/subscription/` (`transfer_details`), que lee `BILLING_CARD_NUMBER`, `BILLING_CARD_HOLDER`, `BILLING_CONTACT_PHONE` y `BILLING_CONTACT_EMAIL`. Si no están configurados, muestra textos de respaldo.

### 6.4. Suspensión

`POST /api/admin/sellers/{id}/suspend/` con `{ "reason": "..." }`:

- Cambia el estado a `suspended`.
- Añade una línea al historial de `notes`.
- Registra un `AuditLog`.
- Todos los anuncios del vendedor dejan de ser públicos.
- No se borra nada.

### 6.5. Reactivación

`POST /api/admin/sellers/{id}/activate/` con `{ "plan": <id>, "notes": "..." }`:

- El administrador elige el plan con el que se activará la cuenta.
- Cambia el estado a `active`.
- Extiende el periodo exactamente 1 mes.
- No registra ningún pago.
- Los anuncios vuelven a mostrarse.

### 6.6. Vencimiento

Hay dos mecanismos:

1. **Derivado (inmediato):** `public()` compara `current_period_end` con la fecha actual. No hace falta cron.
2. **Sincronización (reportes):** `sync_expired_subscriptions()` marca como `expired` las suscripciones vencidas. Debe ejecutarse periódicamente (cron, tarea programada o comando de gestión).

### 6.7. Datos de cobro y conciliación

La app solo muestra los datos para transferir. La conciliación (quién pagó, cuándo y cuánto) se lleva fuera de CubaPlace, en Transfermóvil o en los registros del negocio.

Configuración recomendada en `.env`:

```env
BILLING_CARD_NUMBER=0000 0000 0000 0000
BILLING_CARD_HOLDER=Nombre del titular
BILLING_CONTACT_PHONE=+53 56203081
BILLING_CONTACT_EMAIL=pedroglzzz08@gmail.com
```

Nunca se guardan números de tarjeta del vendedor ni datos sensibles de pago.

### 6.8. Limitaciones actuales de facturación

- No hay cobro automático recurrente.
- No hay historial de pagos dentro de la app.
- No hay prorrateo al cambiar de plan.
- No hay facturas PDF.
- No hay impuestos.
- No hay período de gracia configurable.
- No hay emails automáticos de cobro o vencimiento; el recordatorio es manual.
- La activación depende de que el administrador confirme la transferencia por fuera.

---

## 7. API REST

Base local: `http://127.0.0.1:8000/api`

Documentación interactiva: `http://127.0.0.1:8000/api/docs/`
Esquema OpenAPI: `http://127.0.0.1:8000/api/schema/`
Health check: `http://127.0.0.1:8000/api/health/`

### 7.1. Autenticación

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/auth/register/` | Público | Crea vendedor, inicia trial, envía verificación y devuelve tokens |
| POST | `/auth/login/` | Público | Devuelve `access`, `refresh` y `user` |
| POST | `/auth/refresh/` | Público | Renueva access token (rotación + blacklist) |
| POST | `/auth/logout/` | Autenticado | Blacklist del refresh token |
| GET | `/auth/me/` | Autenticado | Perfil + resumen de suscripción |
| PATCH | `/auth/me/` | Autenticado | Actualiza `full_name`, `phone`, `whatsapp` |
| POST | `/auth/change-password/` | Autenticado | Cambia contraseña |
| POST | `/auth/verify-email/` | Público | Confirma el correo con `uid` y `token` |
| POST | `/auth/resend-verification/` | Autenticado | Reenvía el enlace de verificación |
| POST | `/auth/password-reset/` | Público | Solicita enlace de recuperación (respuesta genérica) |
| POST | `/auth/password-reset/confirm/` | Público | Cambia la contraseña con `uid`, `token` y `password` |

Cabecera:

```http
Authorization: Bearer <access_token>
```

Respuesta de login:

```json
{
  "access": "...",
  "refresh": "...",
  "user": {
    "id": 2,
    "email": "vendedor@ejemplo.com",
    "full_name": "Vendedor de ejemplo",
    "display_name": "María Fernández",
    "is_staff": false,
    "is_verified": true,
    "email_verified": true,
    "subscription": {
      "plan_name": "Profesional",
      "status": "active",
      "effective_status": "active",
      "has_access": true,
      "days_left": 56,
      "current_period_end": "2027-01-27"
    }
  }
}
```

### 7.2. Catálogo público (sin cuenta)

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/properties/` | Lista paginada de anuncios públicos |
| GET | `/properties/{slug}/` | Detalle por slug; incrementa `views_count` |
| GET | `/properties/featured/` | Hasta 6 anuncios destacados |
| POST | `/properties/{slug}/contact/` | Envía un lead al vendedor |
| GET | `/locations/` | Ciudades/provincias con conteo |
| GET | `/stats/` | Anuncios públicos, ciudades, vendedores verificados |
| GET | `/plans/` | Planes activos |

Filtros de `/properties/`:

- `city` (exacto, insensible a mayúsculas)
- `province`
- `property_type`
- `listing_type`
- `status` (no debería usarse en público; el queryset ya filtra `published`)
- `currency`
- `min_price`, `max_price`
- `bedrooms` (mínimo)
- `bathrooms` (mínimo)
- `min_area`
- `is_featured`
- `admin_hidden` (solo útil en admin)
- `search` en título, descripción, ciudad, barrio y dirección
- `ordering`: `price`, `area_m2`, `created_at`, `published_at`
- `page`, `page_size` (máximo 48)

Orden por defecto: destacados, luego publicación más reciente.

Respuesta paginada estándar:

```json
{
  "count": 7,
  "next": null,
  "previous": null,
  "results": []
}
```

Contacto:

```http
POST /api/properties/villa-moderna-con-piscina-en-miramar/contact/
Content-Type: application/json

{
  "name": "Comprador",
  "phone": "+53 5555 0000",
  "email": "",
  "message": "Hola, me interesa la propiedad. ¿Sigue disponible?",
  "website": ""
}
```

Reglas:

- `name` y `message` obligatorios.
- `message` mínimo 10 caracteres.
- Debe haber teléfono o correo.
- `website` es un honeypot: si viene con valor, se rechaza.
- Throttle: 8 solicitudes por hora por IP/usuario.
- Respuesta `201` con mensaje genérico.

### 7.3. Panel del vendedor

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/my/dashboard/` | Métricas, suscripción, últimos leads y anuncios |
| GET | `/my/properties/` | Lista de anuncios propios (incluye borradores) |
| POST | `/my/properties/` | Crea anuncio (JSON o multipart) |
| GET | `/my/properties/{id}/` | Detalle editable |
| PATCH | `/my/properties/{id}/` | Edita anuncio |
| DELETE | `/my/properties/{id}/` | Borrado lógico |
| POST | `/my/properties/{id}/publish/` | Publica |
| POST | `/my/properties/{id}/unpublish/` | Pasa a borrador |
| POST | `/my/properties/{id}/mark_sold/` | Marca vendido |
| POST | `/my/properties/{id}/images/` | Sube imagen de galería (`multipart/form-data`, campo `image`) |
| DELETE | `/my/properties/{id}/images/{image_id}/` | Elimina imagen |
| POST | `/my/properties/{id}/images/{image_id}/cover/` | Usa imagen como portada |
| POST | `/my/properties/{id}/images/reorder/` | Reordena con `{ "ids": [3, 1, 2] }` |
| GET | `/my/leads/` | Bandeja de contactos |
| GET | `/my/leads/{id}/` | Detalle de contacto |
| PATCH | `/my/leads/{id}/` | Actualiza `status` y `seller_notes` |
| GET | `/my/subscription/` | Suscripción, planes y datos de cobro por Transfermóvil |

Notas:

- El vendedor solo puede ver y editar sus propios anuncios y leads (queryset filtrado por `owner`/`seller`).
- `DELETE` no destruye el registro; setea `deleted_at`.
- Publicar valida el límite de anuncios del plan.
- Subir imagen valida el límite de fotos del plan.
- La portada se puede enviar en el `POST/PATCH` del anuncio como `cover_image`.

### 7.4. Panel de administración

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/admin/overview/` | Métricas globales del negocio |
| GET | `/admin/sellers/` | Lista de vendedores con filtros |
| GET | `/admin/sellers/{id}/` | Detalle de vendedor |
| POST | `/admin/sellers/{id}/suspend/` | Suspende y oculta sus anuncios |
| POST | `/admin/sellers/{id}/activate/` | Activa 1 mes con el plan elegido (sin registrar pago) |
| POST | `/admin/sellers/{id}/verify/` | Marca/desmarca verificado |
| POST | `/admin/sellers/{id}/notes/` | Guarda las notas internas del vendedor |
| POST | `/admin/sellers/{id}/set-plan/` | Cambia de plan |
| GET | `/admin/properties/` | Lista todos los anuncios |
| POST | `/admin/properties/{id}/hide/` | Oculta por moderación |
| POST | `/admin/properties/{id}/show/` | Quita la moderación |
| POST | `/admin/properties/{id}/feature/` | Destaca o quita destacado |
| GET | `/admin/leads/` | Todos los contactos |
| GET/POST/PATCH/DELETE | `/admin/plans/` | CRUD de planes |
| GET | `/admin/audit/` | Registro de auditoría |

Filtros de vendedores:

- `search` por email, nombre, teléfono o WhatsApp.
- `subscription_status=active|attention|trialing|suspended|expired|past_due|canceled`.
- `verified=true|false`.

Filtros de anuncios:

- Los mismos del catálogo, más `admin_hidden`.
- `search` incluye email y nombre del vendedor.

Acciones de moderación:

```http
POST /api/admin/properties/11/hide/
{ "reason": "Fotos duplicadas" }

POST /api/admin/properties/11/show/
POST /api/admin/properties/11/feature/
{ "featured": true }
```

Todas las acciones sensibles generan `AuditLog`.

### 7.5. Formato de errores

DRF devuelve:

- `400` con errores por campo:
  ```json
  { "message": ["Cuéntanos un poco más (mínimo 10 caracteres)."] }
  ```
- `401` si falta token o expiró.
- `403` si no es staff en rutas admin.
- `404` si el recurso no existe o no pertenece al usuario.
- `429` si se excede el throttle.

El frontend usa `getErrorMessage()` para mostrar un mensaje legible.

---

## 8. Frontend

### 8.1. Rutas

| Ruta | Pantalla | Acceso |
| --- | --- | --- |
| `/` | Inicio con buscador, destacados y últimos anuncios | Público |
| `/propiedades` | Catálogo con filtros y paginación | Público |
| `/propiedades/:slug` | Ficha del inmueble | Público |
| `/login` | Inicio de sesión | Público |
| `/registro` | Registro de vendedor | Público |
| `/recuperar-contrasena` | Solicitar enlace de recuperación | Público |
| `/restablecer-contrasena` | Crear nueva contraseña con `uid` y `token` | Público |
| `/verificar-correo` | Confirmar correo con `uid` y `token` | Público |
| `/vender` | Dashboard del vendedor | Autenticado |
| `/vender/propiedades` | Mis anuncios | Autenticado |
| `/vender/propiedades/nueva` | Crear anuncio | Autenticado |
| `/vender/propiedades/:id/editar` | Editar anuncio | Autenticado |
| `/vender/leads` | Contactos recibidos | Autenticado |
| `/vender/suscripcion` | Plan actual, precios en CUP y datos de cobro | Autenticado |
| `/admin` | Resumen del negocio | Staff |
| `/admin/vendedores` | Gestión de vendedores | Staff |
| `/admin/propiedades` | Moderación de anuncios | Staff |
| `/admin/leads` | Contactos globales | Staff |
| `*` | 404 | Público |

### 8.2. Estructura de estado

- `AuthContext`: usuario, login, registro, logout, refresh, carga inicial desde `/auth/me/`.
- `ToastContext`: notificaciones de éxito/error.
- Sin Redux/Zustand: el estado local de cada página es suficiente para este MVP.
- `ProtectedRoute`: redirige a `/login` si no hay sesión.
- `AdminRoute`: exige `user.is_staff`.
- El cierre de sesión pide confirmación en un `Modal` tanto en `Navbar` como en `DashboardLayout`.
- Si `email_verified` es `false`, `DashboardLayout` muestra un aviso con botón para reenviar el correo.

### 8.3. Cliente HTTP

`src/lib/api.js`:

- `baseURL` desde `VITE_API_URL` o `http://127.0.0.1:8000/api`.
- Inyecta `Authorization: Bearer`.
- En `401`, intenta refrescar una sola vez.
- Si el refresh falla, limpia tokens y emite `auth:logout`.
- Evita bucles excluyendo `/auth/login/` y `/auth/refresh/`.
- Tokens en `localStorage` con claves `cubaplace_access` y `cubaplace_refresh`.

### 8.4. Componentes principales

- `Logo`, `Navbar`, `Footer`, `PublicLayout`.
- `PropertyCard`, `PropertyMedia`, `SearchBar`.
- `Spinner`, skeletons, `EmptyState`, `Badge`, `Pagination`, `Modal`.
- `DashboardLayout`, `DashHeader`, `StatCard`.
- `ProtectedRoute`, `AdminRoute`.

### 8.5. Diseño

- Sistema de estilos en `src/styles.css`.
- Variables CSS para color, tipografía, radios y sombras.
- Paleta cálida (terracota, arena, verde) alineada con el mercado cubano.
- Diseño responsive: escritorio, tablet y móvil.
- Estados de carga, vacío y error.
- Accesibilidad básica: etiquetas, foco, botones con `title`/`aria-label` en iconos.

### 8.6. Formulario de anuncio

Es la pantalla más compleja. Incluye:

- Información principal y estado.
- Precio y moneda.
- Medidas y año.
- Ubicación completa.
- Comodidades dinámicas (añadir/quitar).
- Datos de contacto.
- Portada y galería.
- Validación y mensajes de error.
- Edición con carga de datos existente.

### 8.7. Experiencia de comprador

- Home con buscador rápido y prueba social (cantidad de anuncios, ciudades, vendedores verificados).
- Catálogo con filtros laterales y orden.
- Ficha con galería, características, comodidades, ubicación, vendedor y similares.
- Botones de WhatsApp, teléfono y formulario.
- Debajo de “Enviar mensaje” y encima de “WhatsApp” aparece el texto **“Contáctame directo aquí 👇”** para invitar a usar los canales directos.
- Sin registro, sin paywall, sin comisiones.

### 8.8. Limitaciones del frontend actual

- SPA sin SSR: el HTML inicial no contiene los anuncios.
- No hay i18n; todo está en español.
- No hay tests automatizados de componentes.
- No hay gestión de perfil del vendedor en la UI (solo API `PATCH /auth/me/`).
- No hay pantalla admin de planes ni de auditoría; se cubren con Django Admin o la API.
- No hay historial de pagos dentro de la app (decisión de producto: cobro externo).
- No hay drag-and-drop para reordenar galería, aunque la API lo soporta.
- No hay favoritos persistentes.
- No hay mapa interactivo.

---

## 9. Seguridad y antispam

### 9.1. Medidas implementadas

| Área | Medida |
| --- | --- |
| Contraseñas | Argon2 + validadores de Django (mínimo 10, común, numérica, similitud) |
| Auth | JWT con access de 60 min y refresh de 14 días |
| Refresh | Rotación + blacklist; cambiar/restablecer contraseña invalida todos los refresh |
| Permisos | `IsAuthenticated` por defecto; `IsAdminUser` en admin |
| Propiedad de datos | Querysets filtrados por `owner`/`seller` |
| Registro/login | Throttle `auth`: 20/min |
| Correo | Verificación por enlace con token y recuperación de contraseña con token de un uso |
| Contacto | Throttle `contact`: 8/hora + honeypot + mínimo de mensaje |
| Anónimos | Throttle `anon`: 120/min |
| Usuarios | Throttle `user`: 600/min |
| CORS | Lista blanca de orígenes |
| Producción | SSL redirect, HSTS, cookies seguras, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` |
| Frontend | CSP estricta, `X-Frame-Options: DENY`, `X-Robots-Tag` en rutas privadas (Worker) |
| Archivos | Límite de 10 MB por archivo, 20 MB por request |
| Imágenes | Validación real con Pillow, rechazo de no-imágenes, re-encode WebP, límite 40 MP, corrección EXIF |
| Auditoría | `AuditLog` para acciones administrativas |
| Borrado | Lógico en anuncios |
| Admin | Separado del panel de vendedor; `is_staff` obligatorio |

### 9.2. Riesgos y mitigaciones recomendadas

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Tokens en `localStorage` | XSS puede robarlos | Migrar a cookies `HttpOnly` + `SameSite` o BFF; añadir CSP estricta |
| Sin 2FA para admin | Secuestro de cuenta | TOTP/WebAuthn para `is_staff` |
| Enlaces de correo reutilizables | Acceso indebido | Tokens de un uso; el de verificación se invalida tras confirmar y el de reset cambia con la contraseña |
| Honeypot insuficiente | Spam automatizado | Cloudflare Turnstile/reCAPTCHA + rate limit por IP |
| Bucket público | Cualquiera con URL ve imágenes | Aceptable para fotos de anuncios; usar URLs firmadas para documentos privados |
| Sin antivirus | Archivos maliciosos | Validación real de imagen con Pillow (rechaza no-imágenes); escaneo con ClamAV opcional |
| CSP | XSS | Implementada en el Worker; mantener `script-src 'self'` y revisar al añadir terceros |
| Sin backups verificados | Pérdida de datos | Backups automáticos de Supabase + prueba de restauración |
| Sin monitoreo | Fallos silenciosos | Sentry, logs estructurados, alertas |
| Sin límite de intentos por IP real | Fuerza bruta distribuida | Rate limit en proxy/CDN + bloqueo temporal |
| `SECRET_KEY` débil | Falsificación de JWT | Clave de 50+ caracteres en producción |
| `DEBUG=True` accidental | Fuga de información | Forzar `DEBUG=False` en producción y verificar |

### 9.3. Datos personales

- Compradores: nombre, teléfono/correo y mensaje.
- Vendedores: nombre, correo, teléfono, WhatsApp.
- No se almacenan documentos de identidad ni datos de pago sensibles.
- El cobro es externo por Transfermóvil; la app no guarda importes, referencias ni números de tarjeta.
- Las notas internas del administrador (`admin_notes`) solo se muestran en el panel admin y nunca en el sitio público.
- Recomendación: política de privacidad, aviso de cookies si se añade analítica, y procedimiento de eliminación de datos.

---

## 10. Imágenes y almacenamiento

### 10.1. Flujo de subida

1. El vendedor selecciona portada o galería.
2. Django recibe el archivo (`MultiPartParser`).
3. `optimize_image()`:
   - verifica que el archivo sea una imagen real y admite solo formatos conocidos,
   - rechaza archivos de más de 10 MB o más de 40 megapíxeles,
   - corrige orientación EXIF,
   - convierte a RGB,
   - redimensiona a máximo 1800×1800,
   - guarda como WebP calidad 82,
   - nombre único con UUID.
4. Se guarda en `cover_image` o `PropertyImage`.
5. Se devuelve la URL absoluta.

Si la imagen no se puede procesar, se guarda el archivo original como fallback.

### 10.2. Límites

- Tamaño máximo de request: 10 MB por archivo, 20 MB total.
- Galería: según plan (8, 15 o 20).
- Portada: no consume cupo de galería.
- Formatos aceptados por frontend: JPG, PNG, WebP.
- La validación real la hace Pillow al abrir la imagen.

### 10.3. Almacenamiento local

Sin `SUPABASE_S3_ENDPOINT`:

- Archivos en `backend/media/`.
- URLs servidas por Django solo con `DEBUG=True`.
- Adecuado para desarrollo; no para producción.

### 10.4. Supabase Storage

Con `SUPABASE_S3_ENDPOINT`:

- `django-storages` usa `S3Storage`.
- Bucket configurable con `SUPABASE_STORAGE_BUCKET`.
- `endpoint_url` apunta al endpoint S3 de Supabase.
- `addressing_style="path"`.
- `querystring_auth=False` para bucket público.
- `file_overwrite=False` para no sobrescribir archivos.

Recomendación: bucket público para fotos de anuncios; si se añaden documentos privados, usar un bucket privado con URLs firmadas y `querystring_auth=True`.

---

## 11. SEO y rendimiento

### 11.1. Estado actual

- Componente `Seo` que actualiza por página: `title`, `meta description`, canonical, Open Graph, Twitter Cards y `robots`.
- `NoIndex` en login, registro, recuperación, verificación, dashboard y 404.
- URLs limpias con slug: `/propiedades/villa-moderna-con-piscina-en-miramar`.
- JSON-LD `WebSite` + `RealEstateAgent` en la home y `RealEstateListing` en cada ficha.
- `sitemap.xml` generado por el backend con home, catálogo y anuncios públicos.
- `robots.txt` generado por el backend, con rutas privadas bloqueadas.
- El Worker de Cloudflare proxifica `/sitemap.xml` y `/robots.txt` al backend para que vivan en el dominio del frontend.
- `index.html` incluye metadatos base, `noscript` y `theme-color`.

### 11.2. Impacto

Google puede indexar la SPA, pero el HTML inicial sigue sin el contenido de los anuncios. Las metaetiquetas y el JSON-LD se aplican al ejecutar JavaScript, por lo que la indexación depende de que el rastreador ejecute la app. El sitemap y los enlaces internos ayudan a descubrir las fichas.

Para un marketplace, el SEO es un canal de adquisición clave. Las mejoras actuales cubren lo esencial sin cambiar la arquitectura; el siguiente salto es SSR/prerender.

### 11.3. Recomendaciones

**Corto plazo (implementado):**

- Metadatos dinámicos por página (`title`, `description`, canonical, Open Graph, Twitter).
- `sitemap.xml` y `robots.txt` desde el backend.
- JSON-LD `RealEstateListing` en la ficha.
- Rutas privadas marcadas `noindex, nofollow`.

**Mediano plazo:**

- Migrar a SSR/SSG (Next.js, Remix, Astro) o usar prerender (Prerender.io, react-snap).
- Cachear catálogo en CDN.
- Generar páginas estáticas de ciudades/provincias.
- Añadir breadcrumbs estructurados.
- Optimizar Core Web Vitals.

**Rendimiento actual:**

- Build de producción: ~2301 módulos.
- JS: ~454.68 kB (135.81 kB gzip).
- CSS: ~58.05 kB (11.21 kB gzip).
- Imágenes WebP de ~25–30 kB en demo.
- Recomendación: lazy loading de rutas con `React.lazy`, precarga de la imagen principal, y cache headers largos para assets con hash.

---

## 12. Configuración local

### 12.1. Requisitos

- Python 3.12+ (probado con 3.14.8).
- Node.js 20+ (probado con 22.20.0).
- npm 10+.
- Git (opcional).
- PowerShell en Windows (los comandos usan sintaxis PowerShell).

### 12.2. Backend

```powershell
cd C:\Users\Student\Documents\Proyectos\CubaPlace\backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000
```

Sin `DATABASE_URL`, usa SQLite en `backend/db.sqlite3`.
Sin credenciales de Supabase, guarda imágenes en `backend/media/`.

Verificar:

- API: <http://127.0.0.1:8000/api/health/>
- Docs: <http://127.0.0.1:8000/api/docs/>
- Admin: <http://127.0.0.1:8000/admin/>

### 12.3. Frontend

```powershell
cd C:\Users\Student\Documents\Proyectos\CubaPlace\frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Abrir <http://127.0.0.1:5173/>.

### 12.4. Datos de demostración

`python manage.py seed_demo`:

- Borra y recrea los vendedores demo.
- Crea admin si no existe.
- Crea 4 vendedores con estados: activo, vencido, suspendido, activo.
- Marca a los vendedores demo con `email_verified=True` para que puedan publicar.
- Crea 14 anuncios con portadas y galerías generadas localmente.
- Crea leads de ejemplo.
- No crea pagos: el cobro es externo.

El comando no está pensado para producción y no se versionan credenciales reales. En local crea primero tu propio superusuario con `python manage.py createsuperuser`; `seed_demo` solo añade vendedores, anuncios y contactos de ejemplo.

Resultado esperado del catálogo público con el seed: **7 anuncios** (María 4 + Agencia 3). Carlos y Lucía quedan ocultos por suscripción.

### 12.5. Nota sobre Vite/Rolldown en Windows

Si `npm run build` falla con:

```text
Cannot find native binding. npm has a bug related to optional dependencies...
```

Ejecutar:

```powershell
npm install @rolldown/binding-win32-x64-msvc --no-save --no-audit --no-fund
```

Luego repetir `npm run build`. Es un problema de dependencias opcionales de npm, no del código.

### 12.6. Comandos de validación

```powershell
# Backend
backend\.venv\Scripts\python.exe backend\manage.py check
backend\.venv\Scripts\python.exe backend\manage.py migrate
backend\.venv\Scripts\python.exe backend\manage.py seed_demo

# Frontend
cd frontend
npm run build
npm run lint
```

---

## 13. Configuración de Supabase

### 13.1. Crear el proyecto

1. Entrar a <https://supabase.com/>.
2. Crear un proyecto nuevo.
3. Guardar la contraseña de la base de datos.
4. Elegir la región más cercana (por ejemplo, `us-east-1`).

### 13.2. Base de datos

En **Project Settings → Database**:

- Copiar la cadena de conexión de Postgres.
- Para Django en un servidor persistente, usar conexión directa o session pooler.
- Para entornos serverless, usar transaction pooler.
- Añadir `?sslmode=require`.

Ejemplo:

```env
DATABASE_URL=postgresql://postgres.xxxxx:TU_PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require
```

Luego:

```powershell
cd backend
.venv\Scripts\Activate.ps1
python manage.py migrate
python manage.py createsuperuser
```

No ejecutar `seed_demo` en producción.

### 13.3. Storage

1. Ir a **Storage**.
2. Crear un bucket, por ejemplo `cubaplace`.
3. Marcarlo como público para fotos de anuncios.
4. En **Project Settings → Storage → S3 Connection**, copiar:
   - Endpoint S3.
   - Access key.
   - Secret key.
   - Región.

Variables:

```env
SUPABASE_S3_ENDPOINT=https://xxxxxxxx.supabase.co/storage/v1/s3
SUPABASE_STORAGE_BUCKET=cubaplace
SUPABASE_S3_ACCESS_KEY=...
SUPABASE_S3_SECRET_KEY=...
SUPABASE_S3_REGION=us-east-1
```

Instalar dependencias de storage:

```powershell
pip install -r requirements.txt
```

`requirements.txt` ya incluye `django-storages[s3]`.

### 13.4. Verificar

- Subir una portada desde el panel de vendedor.
- Confirmar que la URL de la imagen apunta a Supabase.
- Confirmar que la imagen se ve en el catálogo público.
- Revisar que los archivos no se guarden en `backend/media/`.

### 13.5. Consideraciones

- Las credenciales S3 solo viven en el backend.
- No exponer `SUPABASE_S3_SECRET_KEY` en el frontend.
- El bucket debe permitir lectura pública: las URLs se generan con el endpoint público `/storage/v1/object/public/<bucket>`.
- `SUPABASE_PUBLIC_DOMAIN` se deduce del endpoint S3 y del bucket. Solo defínelo si usas un dominio/CDN propio, sin `https://`.
- Si el bucket es privado, cambiar `querystring_auth` a `True` y usar URLs firmadas.
- Configurar políticas de retención y backups.
- Para CDN de imágenes, se puede poner Cloudflare delante del bucket.

---

## 14. Despliegue

### 14.1. Backend en Render

El repositorio incluye `render.yaml` (Blueprint) en la raíz y `backend/build.sh` + `backend/runtime.txt`.

Pasos:

1. Sube el proyecto a GitHub.
2. En Render, **New → Blueprint** y selecciona el repositorio.
3. Render detecta `render.yaml` y crea el servicio `cubaplace-api` con `rootDir: backend`.
4. Rellena las variables marcadas `sync: false`:
   - `DATABASE_URL` (Supabase Postgres, con `sslmode=require`).
   - `EMAIL_HOST_USER` y `EMAIL_HOST_PASSWORD` (Brevo SMTP).
   - `BILLING_CARD_NUMBER` y `BILLING_CARD_HOLDER` (el teléfono y el correo de contacto ya vienen en `render.yaml`).
   - `SUPABASE_S3_ENDPOINT`, `SUPABASE_S3_ACCESS_KEY`, `SUPABASE_S3_SECRET_KEY`.
   - Opcional: `SUPABASE_STORAGE_BUCKET` y `SUPABASE_PUBLIC_DOMAIN`.
5. Ajusta `DJANGO_ALLOWED_HOSTS`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` y `CSRF_TRUSTED_ORIGINS` a tus dominios reales. `RENDER_EXTERNAL_HOSTNAME` se añade solo.
6. Render ejecuta:
   - Build: `bash build.sh` (`pip install`, `collectstatic`, `migrate`).
   - Start: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`.
7. Verifica `https://TU-API.onrender.com/api/health/`.
8. Crea el administrador de producción desde la Shell de Render:
   ```bash
   python manage.py createsuperuser
   ```
   Usa un correo y una contraseña fuertes. No reutilices credenciales de demo.

Notas:

- `DJANGO_DEBUG=False` activa HSTS, cookies seguras y redirección SSL.
- `whitenoise` sirve los estáticos del admin con cache y compresión.
- El health check está en `/api/health/`.
- No ejecutes `seed_demo` en producción.
- En el plan free el servicio se duerme; el primer request puede tardar.
- Programa `python manage.py sync_subscriptions` a diario con un Cron Job de Render (mismo `rootDir` y variables de entorno).

### 14.2. Frontend en Cloudflare Workers

El frontend se despliega como Worker con assets estáticos (`frontend/wrangler.jsonc` y `frontend/worker.js`).

Pasos:

1. Copia `frontend/.env.production.example` a `frontend/.env.production` y deja `VITE_API_URL=/api` (en producción ya es el valor por defecto).
2. Ajusta `API_ORIGIN` en `wrangler.jsonc` a la URL real del backend en Render.
3. Autentica Wrangler: `npx wrangler login`.
4. Compila y despliega: `npm run deploy` (equivale a `npm run build && wrangler deploy`).
5. En Cloudflare, **Workers & Pages → cubaplace-frontend → Settings → Domains & Routes**, añade tu dominio (`cubaplace.app`).
6. Cloudflare publica el Worker y los assets de `dist`.

El Worker:

- Sirve la SPA y aplica fallback a `index.html`.
- Proxifica `/api/*`, `/robots.txt` y `/sitemap.xml` a `API_ORIGIN`, manteniendo mismo origen (sin CORS).
- Añade CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y `X-Robots-Tag: noindex` en rutas privadas.
- Cachea assets con hash de forma inmutable.

Para probar en local antes de publicar: `npm run cf:dev`.

### 14.3. Dominios y HTTPS

- `cubaplace.app` → frontend.
- `api.cubaplace.app` → backend.
- HTTPS obligatorio.
- Actualizar `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`.
- Verificar redirección SSL y HSTS.

### 14.4. Tareas programadas

El comando de gestión ya está incluido:

```bash
python manage.py sync_subscriptions
```

Programar cron diario:

```cron
0 3 * * * cd /app && python manage.py sync_subscriptions
```

También se puede llamar `sync_expired_subscriptions()` desde una tarea de Celery o un endpoint interno protegido.

### 14.5. Checklist de producción

- [ ] `DEBUG=False`.
- [ ] `SECRET_KEY` de 50+ caracteres.
- [ ] `ALLOWED_HOSTS` correcto (incluye `RENDER_EXTERNAL_HOSTNAME`).
- [ ] `CORS_ALLOWED_ORIGINS` y `CSRF_TRUSTED_ORIGINS` correctos.
- [ ] `DATABASE_URL` de Supabase con SSL.
- [ ] Migraciones aplicadas.
- [ ] Superusuario creado.
- [ ] Storage configurado y probado.
- [ ] Brevo SMTP configurado y correo de prueba recibido.
- [ ] `FRONTEND_URL` apunta al dominio real (enlaces de verificación/reset).
- [ ] `BILLING_CARD_NUMBER` y datos de contacto de cobro configurados.
- [ ] Estáticos servidos con WhiteNoise (`collectstatic` en build).
- [ ] HTTPS y HSTS.
- [ ] Backups automáticos.
- [ ] Monitoreo y alertas.
- [ ] Email transaccional configurado.
- [ ] Cron de vencimientos.
- [ ] `seed_demo` no ejecutado.
- [ ] Logs sin datos sensibles.
- [ ] Política de privacidad y términos.
- [ ] Worker: `API_ORIGIN` apunta a Render y `VITE_API_URL=/api`.
- [ ] `/api/health/`, `/robots.txt` y `/sitemap.xml` responden por el dominio del frontend.
- [ ] `npm audit` sin vulnerabilidades altas.
- [ ] CSP, HSTS y `X-Frame-Options` presentes en la respuesta del Worker.

---

## 15. App móvil / APK

### 15.1. Enfoque implementado

La app Android usa **Capacitor 8** para envolver el mismo frontend React. No se
reescribió la interfaz: se comparte código, diseño, autenticación y API con la
web.

- Nombre: **CubaPlace**
- Application ID: `com.cubaplace.mobile`
- Frontend: React + Vite
- Contenedor: Capacitor 8
- API: `https://cubaplace-api.onrender.com/api`
- Proyecto nativo: `frontend/android`

La guía completa de compilación, firma y Play Store está en
[ANDROID.md](ANDROID.md).

### 15.2. Configuración

`frontend/capacitor.config.json` define:

- `appId`, `appName` y `webDir`.
- Esquema HTTPS del WebView.
- Splash screen y barra de estado con los colores de CubaPlace.
- Teclado con `resize: body`.
- Bloqueo de contenido mixto.

El build de Android usa `frontend/.env.android`:

```env
VITE_API_URL=https://cubaplace-api.onrender.com/api
```

No se usa `/api` relativo porque en la APK no existe el Worker de Cloudflare.

### 15.3. Comandos

```bash
cd frontend
npm run android:sync
npm run android:open
npm run android:run
npm run android:debug
npm run android:release
```

- `android:sync` compila en modo Android y copia los assets.
- `android:open` abre Android Studio.
- `android:run` compila e instala el APK debug en un dispositivo/emulador.
- `android:debug` genera un APK de prueba.
- `android:release` genera el AAB firmado para Play Store.

Los scripts detectan el JDK 21 de Android Studio y el SDK automáticamente, sin
depender del `java` del sistema.

### 15.4. Autenticación y sesión

Se reutiliza el sistema JWT actual. En la WebView, los tokens se guardan en
`localStorage`; el refresh automático y el cierre de sesión funcionan igual que
en la web.

Para una versión futura de mayor seguridad se puede migrar a un almacenamiento
nativo cifrado, pero no es obligatorio para publicar la primera versión.

### 15.5. CORS

Los orígenes internos de Capacitor están permitidos en el backend:

```text
https://localhost
http://localhost
capacitor://localhost
```

Están incluidos en `backend/config/settings.py` y en `render.yaml`. Si Render
tiene una variable `CORS_ALLOWED_ORIGINS` manual, deben aparecer también allí.

### 15.6. Firma y Play Store

- La keystore se guarda fuera del repositorio.
- `frontend/android/keystore.properties` no se versiona.
- El AAB se genera en
  `frontend/android/app/build/outputs/bundle/release/app-release.aab`.
- Antes de cada envío se incrementa `versionCode`.
- Play Store exige política de privacidad: `https://cubaplace.app/privacidad`.

### 15.7. Pendientes opcionales

- App Links para abrir enlaces de verificación directamente en la app.
- Push notifications con Firebase.
- Cámara nativa con `@capacitor/camera`.
- Selector nativo para compartir anuncios.
- Versionado de API (`/api/v1/`) antes de publicar clientes antiguos.

---

## 16. Pruebas realizadas

### 16.1. Backend

- `python manage.py check` sin errores.
- Migraciones aplicadas correctamente.
- `seed_demo` genera admin, vendedores, anuncios y leads (sin pagos).
- Pruebas de humo con API real:
  - catálogo público: 7 anuncios,
  - suspender a María → 3 anuncios públicos,
  - activar a María → 7 anuncios públicos,
  - contacto público crea lead,
  - panel admin responde métricas.
- Validación de visibilidad por suscripción y moderación.
- Validación de límites de plan al publicar y subir imágenes.
- Registro, login, refresh y logout.
- Registro envía verificación; un usuario sin correo verificado no puede publicar pero sí guardar borradores.
- Verificación de correo con `uid`/`token` y reenvío desde el panel.
- Recuperación de contraseña: solicitud genérica, enlace con token y cambio de contraseña.
- Activación administrativa con plan elegido, extensión de 1 mes y sin registro de pago.
- Notas internas del vendedor guardadas y auditadas.
- CRUD de anuncios, imágenes, leads y suscripción.

### 16.2. Frontend

- `npm run build` correcto:
  - 2304 módulos,
  - CSS 60.17 kB (11.54 kB gzip),
  - JS 467.79 kB (138.70 kB gzip).
- `npm run lint` sin errores; solo warnings de react-refresh y `set-state-in-effect`.
- Pruebas en navegador:
  - Home carga estadísticas, destacados y últimos anuncios sin errores de consola.
  - Catálogo muestra 7 resultados, filtros y ciudades.
  - Ficha muestra galería, características, comodidades, contacto y similares.
  - Login con cuentas demo redirige al panel.
  - Dashboard muestra plan, métricas y contactos recientes.
  - Mis anuncios lista, publica, pausa y elimina.
  - Formulario crea, edita y persiste un anuncio; borrado lógico correcto.
  - Contactos permite cambiar estado y notas.
  - Suscripción muestra plan, precios en CUP y panel de pago por Transfermóvil.
  - Admin: resumen, vendedores, activación de 1 mes con plan elegido, notas internas, moderación hide/show/feature y contactos globales.
  - Cierre de sesión pide confirmación en navbar y panel.
  - Ficha muestra “Contáctame directo aquí 👇” debajo de “Enviar mensaje”.
  - Páginas de verificación de correo y recuperación de contraseña.
- Datos demo restaurados después de las pruebas: 7 anuncios públicos.

### 16.3. Brechas de testing

- No hay suite automatizada de tests unitarios/integración.
- No hay tests E2E con Playwright/Cypress.
- No hay tests de carga.
- No hay CI/CD.
- No hay pruebas de accesibilidad automatizadas.

**Recomendación:** añadir `pytest-django`, `factory_boy`, Playwright y un workflow de GitHub Actions que ejecute lint, tests y build en cada PR.

---

## 17. Debilidades y mejoras recomendadas

### 17.1. Prioridad alta (P0)

| # | Debilidad | Impacto | Mejora |
| --- | --- | --- | --- |
| 1 | Cobro externo manual | Cuello de botella operativo y riesgo de error humano | Mantener un registro de transferencias fuera de la app y recordatorios de vencimiento |
| 2 | Tokens en localStorage | Riesgo XSS | Cookies HttpOnly + SameSite o BFF |
| 3 | Sin tests automatizados | Regresiones | pytest + Playwright + CI |
| 4 | Sin cron de vencimientos | Reportes desactualizados | Comando + cron diario |
| 5 | Sin notificaciones de leads | Vendedor tarda en responder | Email/WhatsApp/push al recibir lead |
| 6 | Sin 2FA para admin | Riesgo de secuestro | TOTP/WebAuthn para staff |
| 7 | Sin monitoreo | Fallos silenciosos | Sentry + alertas + logs estructurados |
| 8 | Sin backups probados | Pérdida de datos | Backups Supabase + restore drill |

### 17.2. Prioridad media (P1)

| # | Debilidad | Mejora |
| --- | --- | --- |
| 11 | SEO limitado por SPA | SSR/prerender + meta dinámica + sitemap + JSON-LD |
| 12 | Sin páginas por ciudad/tipo | Landing pages SEO |
| 13 | Sin mapa | Mapbox/Leaflet + geocodificación |
| 14 | Sin favoritos | Favoritos en `localStorage` o cuenta anónima |
| 15 | Sin alertas de búsqueda | Guardar búsquedas y enviar email/push |
| 16 | Sin perfil público de vendedor | Página con anuncios, verificación y reseñas |
| 17 | Sin reseñas/reputación | Reseñas post-contacto (moderadas) |
| 18 | Sin reportes de anuncios | Botón “Reportar” + cola de moderación |
| 19 | Sin equipo de agencia | Varios usuarios por agencia con roles |
| 20 | Sin cambio de plan/prorrateo | Upgrade/downgrade con crédito |
| 21 | Sin facturas PDF | Generación de recibos |
| 22 | Sin emails de cobro | Dunning automático |
| 23 | Sin analítica de producto | Eventos, embudos, cohortes |
| 24 | Sin reordenar galería en UI | Drag-and-drop usando API existente |
| 25 | Sin pantalla admin de planes/auditoría | Añadir al frontend admin |

### 17.3. Prioridad baja (P2)

| # | Debilidad | Mejora |
| --- | --- | --- |
| 26 | Solo español | i18n (es/en) |
| 27 | Sin PWA | Manifest + service worker + offline |
| 28 | Sin comparador | Comparar 2–3 inmuebles |
| 29 | Sin calculadora de hipoteca | Simulador |
| 30 | Sin tours 360/video | Subida de video o embed |
| 31 | Sin CDN de imágenes | Transformaciones Cloudflare/Imgix |
| 32 | Sin búsqueda avanzada | Postgres full-text o Meilisearch |
| 33 | Sin cache | Redis para catálogo y sesiones |
| 34 | Sin colas | Celery/RQ para emails, imágenes, webhooks |
| 35 | Sin API versionada | `/api/v1/` antes de la app móvil |
| 36 | Sin Docker | `docker-compose` para desarrollo |
| 37 | Sin staging | Entorno de preproducción |
| 38 | Sin feature flags | Despliegues graduales |
| 39 | Sin auditoría de accesos | Logs de login y acciones de vendedor |
| 40 | Sin términos/privacidad | Páginas legales |

### 17.4. Observaciones técnicas

- **Contador de visitas:** se incrementa en cada `GET` del detalle. En desarrollo, React StrictMode puede duplicar la petición. En producción se puede deduplicar por sesión/IP durante 24 h.
- **`views_count` y `leads_count`:** son métricas simples; para analítica real conviene una tabla de eventos.
- **Precio y moneda:** no hay conversión entre USD/EUR/CUP/MLC. El filtro de precio no normaliza monedas. Si se mezclan monedas, el orden puede ser engañoso.
- **Fechas:** `TIME_ZONE = America/Havana`. El frontend formatea en la zona local del navegador; puede haber diferencias de un día en los bordes.
- **Slug:** si se cambia el título, el slug no se regenera. Es bueno para SEO, pero puede quedar desactualizado.
- **Imágenes:** el re-encode WebP elimina metadatos; si se necesita EXIF para geolocalización, guardar aparte.
- **Portada:** `set_cover` copia el nombre del archivo; no duplica el archivo. Si se borra la imagen de galería, la portada puede quedar apuntando a un archivo eliminado. Conviene validar y evitar borrar la imagen usada como portada.
- **Suscripción sin plan:** el registro depende de que exista al menos un plan activo. Si no hay planes, `start_trial` devuelve `None` y el usuario queda sin suscripción.
- **Admin sellers sin suscripción:** `_get_subscription` crea una suscripción vencida con el plan por defecto. Útil, pero conviene avisar en la UI.
- **Cobro externo:** la app no guarda pagos; si se pierde el comprobante o la conciliación manual, no hay rastro en la base. Mantener un registro externo disciplinado.
- **Precios:** los planes están en CUP; los anuncios pueden publicarse en USD/EUR/CUP/MLC. No hay conversión automática.
- **CORS:** en producción hay que restringir a los dominios reales; no usar `*`.
- **CSRF:** las APIs JWT no usan CSRF, pero el admin de Django sí. Mantener `CSRF_TRUSTED_ORIGINS` correcto.
- **Estáticos:** `collectstatic` requiere un servidor o WhiteNoise; el repo no configura WhiteNoise.
- **Storage:** si se configura Supabase Storage pero falta `django-storages`, el arranque falla. `requirements.txt` ya lo incluye.
- **Bucket público:** cualquiera con la URL puede ver las fotos. Es aceptable para anuncios, no para documentos privados.

---

## 18. Roadmap

### Fase 0 — MVP (completada)

- Auth de vendedores.
- Planes y suscripciones.
- CRUD de anuncios e imágenes.
- Catálogo público sin registro.
- Leads.
- Panel de vendedor.
- Panel de administración.
- Verificación de correo (Brevo SMTP) y recuperación de contraseña.
- Cobro externo por Transfermóvil a tarjeta BPA.
- Notas internas por vendedor.
- Datos demo.
- Documentación.

### Fase 1 — Producción (2–4 semanas)

- Supabase Postgres + Storage.
- Despliegue backend/frontend.
- Notificaciones de leads y avisos de vencimiento.
- Cron de vencimientos.
- 2FA admin.
- Sentry + backups.
- Tests + CI.
- Política de privacidad y términos.
- Registro externo de transferencias (opcional, fuera de la app).

### Fase 2 — Crecimiento (1–2 meses)

- SEO: SSR/prerender, meta dinámica, sitemap, JSON-LD.
- Landing pages por ciudad/tipo.
- Notificaciones de leads.
- Favoritos y alertas.
- Mapa y geocodificación.
- Perfil público de vendedor.
- Reportes de anuncios.
- Analítica de producto.
- Planes anuales y descuentos.

### Fase 3 — Móvil (1–2 meses)

- App Expo para compradores.
- App o modo vendedor en la misma app.
- Push notifications.
- Deep links.
- APK/AAB.
- API v1.

### Fase 4 — Escala

- Búsqueda avanzada (Postgres full-text/Meilisearch).
- Redis + Celery.
- CDN de imágenes.
- Multi-agencia/equipos.
- Facturación automática.
- Internacionalización.
- Expansión a otras regiones.

---

## 19. Variables de entorno

### 19.1. Backend

| Variable | Obligatoria | Ejemplo | Descripción |
| --- | --- | --- | --- |
| `DJANGO_SECRET_KEY` | Sí (prod) | `...` | Clave secreta de Django |
| `DJANGO_DEBUG` | No | `False` | Debug |
| `DJANGO_ALLOWED_HOSTS` | Sí (prod) | `api.cubaplace.app` | Hosts permitidos |
| `DATABASE_URL` | Sí (prod) | `postgresql://...` | Postgres de Supabase |
| `CORS_ALLOWED_ORIGINS` | Sí (prod) | `https://cubaplace.app` | Orígenes permitidos |
| `CSRF_TRUSTED_ORIGINS` | Sí (prod) | `https://cubaplace.app` | Orígenes CSRF |
| `JWT_ACCESS_MINUTES` | No | `60` | Vida del access token |
| `JWT_REFRESH_DAYS` | No | `14` | Vida del refresh token |
| `EMAIL_HOST` | No | `smtp-relay.brevo.com` | Servidor SMTP de Brevo; si está vacío se imprime en consola |
| `EMAIL_PORT` | No | `587` | Puerto SMTP |
| `EMAIL_USE_TLS` | No | `True` | TLS |
| `EMAIL_USE_SSL` | No | `False` | SSL |
| `EMAIL_HOST_USER` | No | `...` | Usuario SMTP de Brevo |
| `EMAIL_HOST_PASSWORD` | No | `...` | Clave SMTP de Brevo |
| `DEFAULT_FROM_EMAIL` | No | `CubaPlace <...>` | Remitente |
| `FRONTEND_URL` | No | `https://cubaplace.app` | Base de los enlaces de verificación y reset |
| `BILLING_CARD_NUMBER` | No | `0000 0000 0000 0000` | Tarjeta BPA mostrada al vendedor |
| `BILLING_CARD_HOLDER` | No | `Nombre del titular` | Titular de la tarjeta |
| `BILLING_CONTACT_PHONE` | No | `+53 56203081` | WhatsApp de soporte |
| `BILLING_CONTACT_EMAIL` | No | `pedroglzzz08@gmail.com` | Correo de soporte |
| `SUPABASE_S3_ENDPOINT` | No | `https://.../storage/v1/s3` | Endpoint S3 |
| `SUPABASE_STORAGE_BUCKET` | No | `cubaplace` | Bucket |
| `SUPABASE_S3_ACCESS_KEY` | No | `...` | Access key |
| `SUPABASE_S3_SECRET_KEY` | No | `...` | Secret key |
| `SUPABASE_S3_REGION` | No | `us-east-1` | Región |
| `SECURE_SSL_REDIRECT` | No | `True` | Redirección HTTPS |
| `LOG_LEVEL` | No | `INFO` | Nivel de logs |

### 19.2. Frontend

| Variable | Obligatoria | Ejemplo | Descripción |
| --- | --- | --- | --- |
| `VITE_API_URL` | Sí | `https://api.cubaplace.app/api` | URL base de la API |
| `VITE_SUPPORT_WHATSAPP` | No | `5356203081` | WhatsApp de soporte (respaldo) |
| `VITE_SUPPORT_EMAIL` | No | `pedroglzzz08@gmail.com` | Correo de soporte (respaldo) |
| `VITE_BILLING_CARD_NUMBER` | No | `0000 0000 0000 0000` | Tarjeta BPA de respaldo si la API no la envía |
| `VITE_BILLING_CARD_HOLDER` | No | `Nombre del titular` | Titular de respaldo |

---

## 20. Comandos útiles

### Backend

```powershell
# Activar entorno
cd backend
.venv\Scripts\Activate.ps1

# Desarrollo
python manage.py runserver 127.0.0.1:8000

# Migraciones
python manage.py makemigrations
python manage.py migrate

# Datos demo
python manage.py seed_demo

# Sincronizar suscripciones vencidas (cron)
python manage.py sync_subscriptions

# Superusuario
python manage.py createsuperuser

# Shell
python manage.py shell

# Verificar configuración
python manage.py check

# Recolectar estáticos
python manage.py collectstatic --noinput

# Tests (cuando se añadan)
python manage.py test
```

### Frontend

```powershell
cd frontend

# Desarrollo
npm run dev

# Build
npm run build

# Preview del build
npm run preview

# Lint
npm run lint
```

### API rápida

```powershell
# Health
Invoke-RestMethod http://127.0.0.1:8000/api/health/

# Catálogo
Invoke-RestMethod "http://127.0.0.1:8000/api/properties/?page_size=3"

# Login
$body = @{ email = "tu@correo.com"; password = "tu-contraseña" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/api/auth/login/ -ContentType "application/json" -Body $body
```

---

## Anexo: decisiones clave y trade-offs

| Decisión | Alternativa | Por qué se eligió |
| --- | --- | --- |
| Django auth + JWT | Supabase Auth | Una sola fuente de verdad, menos sincronización |
| Visibilidad derivada | Campo `is_visible` | Consistencia instantánea, menos mantenimiento |
| Compradores anónimos | Registro obligatorio | Menos fricción, más contactos |
| Cobro externo por Transfermóvil | Pasarela integrada | El pago se coordina por fuera; la app solo muestra la tarjeta BPA y activa el plan |
| Verificación de correo con Brevo | Supabase Auth | Mantiene Django como única capa de auth y permite publicar solo con correo confirmado |
| SQLite local | Postgres local | Cero configuración para desarrollar |
| Supabase Storage | Disco local en prod | Archivos persistentes y CDN |
| React SPA | SSR desde el día 1 | Más rápido de construir; SEO se puede mejorar después |
| Borrado lógico | Borrado físico | Recuperación y auditoría |
| Un plan por vendedor | Múltiples suscripciones | Simplicidad para el MVP |
| Admin separado | Solo Django Admin | Mejor UX para operaciones diarias |

---

## Contacto y soporte

- Soporte: `pedroglzzz08@gmail.com`
- WhatsApp: `+53 56203081`

> Documento vivo: actualizar cuando cambien modelos, endpoints, planes, despliegue o decisiones de producto.
