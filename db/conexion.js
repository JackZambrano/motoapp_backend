import {
  DB_CONNECTION,
  DB_HOST,
  DB_PORT,
  DB_DATABASE,
  DB_USERNAME,
  DB_PASSWORD,
} from '../config/config.js';
import Sequelize from 'sequelize';

export const sequelize = new Sequelize(DB_DATABASE, DB_USERNAME, DB_PASSWORD, {
  host: DB_HOST,
  port: Number(DB_PORT || 3306),
  dialect: DB_CONNECTION,
  logging: false,
  define: {
    underscored: true,
  },
});
