# Recursos para Google Play — CubaPlace

Carpeta con los materiales que se suben a Play Console. No forma parte de la app.

## Archivos

| Archivo | Uso | Especificación |
| --- | --- | --- |
| `icon-512.png` | Icono de la ficha | 512×512 PNG, sin transparencia |
| `feature-graphic-1024x500.png` | Gráfico destacado | 1024×500 PNG |
| `screenshots/` | Capturas de teléfono | Añadir 2–8 capturas |

### Capturas recomendadas

Tomarlas desde la app instalada (o desde el móvil con la web en modo app):

1. Portada con el buscador.
2. Listado de propiedades con filtros.
3. Ficha de una propiedad (fotos, precio y botón de WhatsApp).
4. Panel del vendedor.
5. Pantalla de suscripción / planes.

Requisitos: PNG o JPEG, mínimo 320 px de lado, máximo 3840 px, relación 9:16 o 16:9.

## Datos de la app

- **Nombre:** CubaPlace
- **Paquete:** `com.cubaplace.mobile`
- **Versión:** 1.0.0 (versionCode 1)
- **Categoría:** Casa y hogar
- **Precio:** Gratis
- **Anuncios:** No
- **Compras dentro de la app:** No procesa pagos
- **Correo de contacto:** pedroglzzz08@gmail.com
- **Política de privacidad:** https://cubaplace.pedroglzzz08.workers.dev/privacidad
- **Eliminación de cuenta:** https://cubaplace.pedroglzzz08.workers.dev/eliminar-cuenta

## Descripción corta (máx. 80 caracteres)

```
Compra, vende y alquila inmuebles en Cuba. Contacta directo al vendedor.
```

## Descripción completa (máx. 4000 caracteres)

```
CubaPlace es el marketplace inmobiliario para comprar, vender y alquilar en Cuba.

Encuentra casas, apartamentos, terrenos y locales comerciales en todas las provincias. Explora el catálogo sin registrarte, filtra por provincia, tipo de inmueble, precio y habitaciones, y contacta directamente al vendedor por teléfono o WhatsApp.

¿Por qué usar CubaPlace?
• Catálogo claro y actualizado de inmuebles en Cuba.
• Contacto directo con el vendedor, sin intermediarios.
• Publica tus anuncios con fotos, precio, medidas y ubicación.
• Filtros por provincia, tipo de operación, habitaciones y precio.
• Diseño ligero, pensado para conexiones lentas.
• Gestiona tus anuncios y contactos desde tu panel de vendedor.

Para vendedores:
Crea tu cuenta, publica tu inmueble y gestiona los interesados. La activación de la cuenta y los planes se coordinan con el administrador por WhatsApp. La app no procesa pagos ni cobra dentro de la aplicación.

Privacidad:
CubaPlace no vende tus datos. Puedes eliminar tu cuenta y tus datos en cualquier momento desde tu panel de vendedor o desde nuestra página de eliminación de cuenta.

CubaPlace: inmuebles en Cuba, más cerca de ti.
```

## Seguridad de los datos (formulario de Play)

Datos que la app recoge y comparte:

- **Información personal:** nombre, correo electrónico, teléfono y WhatsApp.
- **Dirección:** la dirección del inmueble, que introduce el vendedor (no es GPS).
- **Fotos:** imágenes de los inmuebles publicados.
- **Mensajes:** consultas enviadas a los vendedores.
- **Información de la cuenta:** estado de la suscripción y fechas de vencimiento.

Respuestas:

- **Ubicación aproximada del dispositivo:** No. La app no usa GPS ni permisos de ubicación.
- ¿Se comparten con terceros? Sí, con proveedores de infraestructura (Supabase, Render y Cloudflare) solo para operar el servicio.
- ¿Se cifran en tránsito? Sí.
- ¿Se puede solicitar la eliminación? Sí, dentro de la app y en la web.
- ¿Se recogen datos de pago? No. El pago se coordina fuera de la app por Transfermóvil.

## Clasificación de contenido

- Violencia, sexo, drogas, apuestas: no.
- Contenido generado por usuarios: sí (anuncios y mensajes).
- Moderación: el administrador puede ocultar anuncios y suspender cuentas.
- Resultado esperado: Todos / Adolescentes según el cuestionario IARC.

## Acceso para revisores

La navegación del catálogo es pública, pero el panel de vendedor requiere cuenta.
Crear una cuenta de prueba y rellenar el formulario **Acceso a la app**:

- Correo: `revision@cubaplace.app` (crear antes de enviar)
- Contraseña: (la que definas)
- Instrucciones: iniciar sesión y abrir «Panel de vendedor».

## Publicación

1. Crear la app en Play Console.
2. Subir `app-release.aab` a **Pruebas internas**.
3. Completar ficha, seguridad de datos, clasificación y acceso.
4. Probar desde el enlace de tester.
5. Cuenta personal nueva: prueba cerrada con **12 testers durante 14 días**.
6. Solicitar acceso a producción y publicar.

## Recompilar el AAB

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd frontend
npm run android:release
```

Salida: `frontend/android/app/build/outputs/bundle/release/app-release.aab`

> El keystore y sus contraseñas están en `frontend/android/` (ignorados por git) y
> en el respaldo `C:\Users\Student\Documents\CubaPlace-firma`. No los pierdas.
