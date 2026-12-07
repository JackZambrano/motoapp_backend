# Backend Yavoy

API Node.js para la aplicación de pasajeros y conductores y los paneles administrativos.

## Configuración local

Instala las dependencias con `npm install` y configura las variables de entorno a partir de `.env.example`. Nunca publiques el archivo `.env` ni credenciales de Firebase.

Aplica las migraciones con `npm run db:migrate` e inicia el servidor con `npm start`. La base de datos debe existir previamente.

Este repositorio no incluye datos reales ni las cuentas de demostración de la instalación local. Algunas pruebas y datos iniciales locales se han omitido para no publicar contraseñas; no hay cuentas precargadas por defecto.

Este código requiere revisión de seguridad y de dependencias antes de su uso en producción. No ejecutes `npm run db:reset` en bases de datos con información que quieras conservar.
