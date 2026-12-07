// Configuración de Sequelize CLI (CommonJS).
// El backend usa ESM ("type": "module"), por eso el archivo es .cjs.
require('dotenv').config();

const base = {
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || null,
  database: process.env.DB_DATABASE || 'app_prueba',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  dialect: process.env.DB_CONNECTION || 'mysql',
  logging: false,
  define: {
    underscored: true,
  },
};

module.exports = {
  development: base,
  test: { ...base, database: process.env.DB_DATABASE_TEST || `${base.database}_test` },
  production: base,
};
