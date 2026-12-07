import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

export const DispositivoPush = sequelize.define('DispositivoPush', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    usuario_id: { type: DataTypes.INTEGER, allowNull: false },
    token: { type: DataTypes.STRING(512), allowNull: false, unique: true },
    version_sesion: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'dispositivos_push', underscored: true, timestamps: true });
