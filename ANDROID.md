# CubaPlace para Android

La app Android es una capa nativa de Capacitor 8 alrededor del mismo frontend
React que usa la web. No es una reescritura: comparte pantallas, estilos,
autenticación y API con `https://cubaplace.app`.

- **Nombre visible:** CubaPlace
- **Application ID:** `com.cubaplace.mobile`
- **Frontend:** React + Vite
- **Contenedor nativo:** Capacitor 8
- **Backend:** el mismo Django/DRF de Render
- **API en Android:** `https://cubaplace-api.onrender.com/api`

El Application ID es permanente una vez que publiques la primera versión en
Play Store. Si quieres usar otro, cámbialo ahora en `capacitor.config.json` y en
`android/app/build.gradle` antes de generar el proyecto definitivo.

---

## 1. Requisitos en el equipo

- Node.js 22 o superior.
- JDK 21. Android Studio incluye uno válido en:
  `C:\Program Files\Android\Android Studio\jbr`
- Android Studio instalado.
- Android SDK Platform 36 y Build Tools 36.
- Un dispositivo Android con depuración USB o un emulador.

En Windows, los scripts del proyecto detectan automáticamente el JDK de Android
Studio y el SDK, así que normalmente no hace falta configurar nada:

```powershell
cd frontend
npm run android:debug
```

Si prefieres compilar con Gradle directamente, define las variables:

```powershell
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
```

El proyecto usa **Gradle 8.11.1** y **AGP 8.7.2**, que ya estaban disponibles en
caché en este equipo. `compileSdk` y `targetSdk` se mantienen en **36** para
cumplir los requisitos de Play Store. Si tu red permite descargar más, puedes
subir AGP/Gradle y las versiones de AndroidX en `variables.gradle`; en ese caso
actualiza también la versión forzada en `android/settings.gradle`. No es
obligatorio para publicar.

---

## 2. Configurar la URL de la API

Android **no pasa por el Worker de Cloudflare**, por eso no puede usar
`VITE_API_URL=/api`. Necesita una URL absoluta.

```powershell
cd frontend
Copy-Item .env.android.example .env.android
```

Edita `frontend/.env.android`:

```env
VITE_API_URL=https://cubaplace-api.onrender.com/api
VITE_SUPPORT_WHATSAPP=5356203081
VITE_SUPPORT_EMAIL=pedroglzzz08@gmail.com
VITE_BILLING_CARD_NUMBER=9204129979085901
VITE_BILLING_CARD_HOLDER=
```

Si usas un dominio propio para la API, por ejemplo
`https://api.cubaplace.app/api`, actualízalo aquí y en `wrangler.jsonc`.

`frontend/.env.android` está ignorado por Git. El archivo de ejemplo sí se
versiona.

---

## 3. Sincronizar y abrir el proyecto

Cada vez que cambies código React, ejecuta:

```powershell
cd frontend
npm run android:sync
```

Eso compila con `vite build --mode android` y copia los assets a Android.

Para abrir Android Studio:

```powershell
npm run android:open
```

Para instalar y ejecutar directamente en un dispositivo conectado:

```powershell
npm run android:run
```

También puedes abrir `frontend/android` manualmente desde Android Studio.

---

## 4. Compilar un APK de prueba

```powershell
cd frontend
npm run android:debug
```

El APK queda en:

```text
frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

También puedes usar Android Studio:

**Build → Build Bundle(s) / APK(s) → Build APK(s)**

Este APK es solo para probar. No lo subas a Play Store.

---

## 5. Crear la clave de firma

Play Store exige que la app esté firmada. Crea una keystore **una sola vez** y
guárdala en un lugar seguro. Si la pierdes, no podrás publicar actualizaciones
con la misma identidad.

Desde `frontend/android`:

```powershell
New-Item -ItemType Directory -Force keystore
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v `
  -keystore keystore/cubaplace-release.jks `
  -alias cubaplace `
  -keyalg RSA `
  -keysize 2048 `
  -validity 10000
```

Te pedirá una contraseña. Usa una contraseña fuerte y guárdala en un gestor de
contraseñas.

Copia el archivo de ejemplo:

```powershell
Copy-Item keystore.properties.example keystore.properties
```

Completa `frontend/android/keystore.properties`:

```properties
storeFile=../keystore/cubaplace-release.jks
storePassword=TU_CONTRASENA
keyAlias=cubaplace
keyPassword=TU_CONTRASENA
```

No subas `keystore.properties`, la carpeta `keystore/` ni el `.jks` a GitHub.
Ya están en `.gitignore`.

### Importante

Haz una copia de seguridad de:

- `cubaplace-release.jks`
- La contraseña de la keystore.
- La contraseña del alias.
- El alias (`cubaplace`).

Sin eso no podrás actualizar la app en Play Store.

---

## 6. Generar el AAB para Play Store

Antes de cada publicación sube el `versionCode` y el `versionName` en
`frontend/android/app/build.gradle`:

```gradle
versionCode 2
versionName "1.0.1"
```

Reglas:

- `versionCode` siempre debe aumentar: 1, 2, 3...
- `versionName` es el número visible para el usuario: `1.0.0`, `1.0.1`, etc.

Genera el bundle:

```powershell
cd frontend
npm run android:release
```

El archivo queda en:

```text
frontend/android/app/build/outputs/bundle/release/app-release.aab
```

Ese `.aab` es el que se sube a Play Store. No subas el APK de debug.

También puedes hacerlo desde Android Studio:

**Build → Generate Signed Bundle / APK → Android App Bundle**

---

## 7. Publicar en Google Play

### 7.1. Crear la cuenta

1. Entra en <https://play.google.com/console>.
2. Crea una cuenta de desarrollador.
3. Paga la cuota única de Google (actualmente 25 USD).
4. Completa la verificación de identidad y, si aplica, la verificación de
   organización.

### 7.2. Crear la app

En Play Console:

1. **Crear app**.
2. Nombre: `CubaPlace`.
3. Idioma predeterminado: español.
4. Tipo: aplicación.
5. Gratuita.
6. Acepta las declaraciones.

El Application ID que debe aparecer es `com.cubaplace.mobile`.

### 7.3. Completar la ficha

Prepara:

- **Icono:** 512 × 512 PNG. Ya existe en
  `frontend/resources/play-store-icon-512.png`.
- **Gráfico destacado:** 1024 × 500 PNG/JPG.
- **Capturas de teléfono:** mínimo 2, idealmente 4–8.
- **Nombre:** CubaPlace.
- **Descripción corta:** máximo 80 caracteres.
- **Descripción completa:** máximo 4000 caracteres.
- **Correo de contacto:** `pedroglzzz08@gmail.com`.
- **Política de privacidad:** `https://cubaplace.app/privacidad`.
- **Eliminación de cuenta:** `https://cubaplace.app/eliminar-cuenta`.

Las páginas `/privacidad` y `/eliminar-cuenta` ya están creadas en el frontend
y enlazadas desde el pie de página. Revísalas con un asesor legal antes de
publicar.

### 7.4. Clasificación y seguridad

En **Contenido de la app** declara:

- **Anuncios:** no.
- **Clasificación de contenido:** completa el cuestionario.
- **Público objetivo:** mayores de 18 años.
- **Data safety / Seguridad de los datos:** indica que se recogen nombre,
  correo, teléfono, fotos, mensajes y datos de uso; que se cifran en tránsito;
  que se pueden solicitar la eliminación de la cuenta; y que no se comparten
  con anunciantes.
- **Pagos:** CubaPlace no procesa pagos dentro de la app. El cobro de planes es
  externo por Transfermóvil. No declares compras integradas en la app.
- **Permisos:** solo Internet. La app no pide ubicación, cámara ni contactos.

### 7.5. Pruebas

1. Sube el `.aab` a **Pruebas internas**.
2. Instala la app desde el enlace de prueba.
3. Verifica:
   - registro y aviso de activación pendiente;
   - inicio de sesión;
   - catálogo y detalle de inmueble;
   - contacto por WhatsApp;
   - publicación de un anuncio con fotos;
   - panel de vendedor;
   - panel de administrador;
   - cierre de sesión.

Si tu cuenta es personal y es nueva, Google puede exigir una prueba cerrada con
un número mínimo de testers durante 14 días antes de habilitar producción. Play
Console te mostrará el requisito exacto vigente.

### 7.6. Producción

Cuando las pruebas pasen:

1. **Producción → Crear nueva versión**.
2. Sube el nuevo `.aab` con un `versionCode` mayor.
3. Revisa el resumen.
4. Envía a revisión.
5. Espera la aprobación de Google.

Google suele tardar desde unas horas hasta varios días. Si rechazan la app,
corrige el motivo indicado y vuelve a enviar.

---

## 8. Actualizaciones

Cada vez que cambies el frontend:

```powershell
cd frontend
npm run android:sync
```

Luego:

1. Sube `versionCode` y `versionName`.
2. Genera un nuevo `.aab` con `npm run android:release`.
3. Súbelo a Play Console.
4. Envía a revisión.

No cambies el Application ID ni la keystore.

---

## 9. Problemas comunes

### La app abre en blanco

- Confirma que `frontend/.env.android` tiene una URL absoluta.
- Ejecuta `npm run android:sync` después de cambiar el `.env.android`.
- Revisa Logcat en Android Studio.

### Error de CORS

El backend debe permitir `https://localhost` y `capacitor://localhost`. Ya están
incluidos en `backend/config/settings.py` y en `render.yaml`. Si Render tiene
una variable `CORS_ALLOWED_ORIGINS` propia, añádelos también allí.

### No aparecen las imágenes

- Confirma que el bucket de Supabase es público.
- Confirma que `SUPABASE_S3_ENDPOINT` y las claves están bien en Render.
- Abre una URL de imagen directamente en el navegador.

### Error de Gradle o SDK

- Usa JDK 21, no Java 8. Los scripts `npm run android:*` lo detectan solos.
- Instala Android SDK Platform 36 y Build Tools 36 desde Android Studio:
  **Settings → Languages & Frameworks → Android SDK**.
- Si Gradle tarda en descargar, aumenta `networkTimeout` en
  `android/gradle/wrapper/gradle-wrapper.properties` o abre el proyecto una vez
  en Android Studio para que descargue las dependencias.
- `android/build.gradle` incluye espejos de Maven (Aliyun) porque
  `dl.google.com` y `services.gradle.org` pueden ser muy lentos o no responder
  en algunas redes. Gradle reutiliza la caché local cuando ya tiene un artefacto.

### La tecla atrás cierra la app de golpe

La app ya usa el plugin `@capacitor/app`: si hay historial, vuelve atrás; si
estás en la pantalla inicial, cierra la app. Si añades modales nuevos, puedes
mejorar el comportamiento emitiendo un evento antes de salir.

---

## 10. Qué falta opcionalmente

- **App Links** para abrir enlaces internos de la app directamente:
  requiere `assetlinks.json` en el dominio y configuración de intent filters.
- **Notificaciones push** para nuevos contactos: requiere Firebase.
- **Cámara nativa** para subir fotos: se puede añadir `@capacitor/camera`.
- **Compartir anuncios** con el selector nativo de Android.
- **Actualizaciones OTA** del contenido web: no recomendadas para Play Store;
  publica una nueva versión cuando cambie la app.

La base actual ya es suficiente para generar un APK, probarlo y publicar un AAB
en Play Store.
