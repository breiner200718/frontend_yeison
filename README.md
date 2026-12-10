# PersonalHub — App Móvil en React Native (Expo)

Aplicación móvil desarrollada en **React Native + Expo** para consumir los tres microservicios desplegados en Vercel:
- **Autenticación (`srv-autenticacion`):** https://srv-autenticacion.vercel.app
- **Gestión de personal (`srv-gestion`):** https://srv-gestion.vercel.app
- **Reportes en PDF (`srv-reportes`):** https://srv-reportes.vercel.app

## Funcionalidades
- **Autenticación completa:** registro con validación de contraseña en vivo, verificación por código de 6 dígitos (EmailJS), reenvío de código, inicio de sesión con correo e inicio de sesión directo con **Google (OAuth 2.0)**.
- **Gestión de personal:** listado con buscador, creación, edición, borrado lógico y vista de detalle con CRUD de **teléfonos** y **perfiles sociales**.
- **Redes sociales:** catálogo completo (crear, editar y eliminar con control de conflictos `409`).
- **Reportes en PDF:** descarga directa desde `srv-reportes` enviando el JWT en `Authorization: Bearer <token>` y compartición/apertura nativa del archivo PDF.
- **Configuración en vivo:** botón **URLs** en el login y en la pestaña **Cuenta** para apuntar a las URLs públicas de Render/Vercel o locales sin recompilar.

## Ejecución local
1. Copie `.env.example` a `.env` y ajuste sus URLs:
   ```bash
   cp .env.example .env
   ```
2. Instale dependencias e inicie Expo:
   ```bash
   npm install
   npx expo start
   ```
3. Para abrir en el teléfono con **Expo Go**, escanee el QR; si los microservicios corren localmente, use las URLs públicas desplegadas o la IP de su PC en lugar de `localhost`.
4. Para la revisión en clase con OAuth 2.0 en la app móvil:
   - En `srv-autenticacion` el esquema `miapp://auth` ya está permitido en `redirect_to`.

## Generar APK instalable para Android (EAS Build)
1. Crea una cuenta gratuita en [https://expo.dev](https://expo.dev) si no tienes una.
2. Desde `frontend/` inicia sesión en Expo y genera el APK en la nube:
   ```bash
   npx eas-cli login
   npx eas-cli build -p android --profile preview
   ```
3. Al finalizar la compilación (~5–10 min), EAS te entregará un enlace directo y un QR para descargar el archivo `.apk` e instalarlo en Android.
