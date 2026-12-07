import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Viaje = sequelize.define('Viaje', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    pasajero_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    clave_solicitud: { type: DataTypes.STRING(64), allowNull: true },
    hash_solicitud: { type: DataTypes.STRING(64), allowNull: true },
    conductor_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    empresa_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    tipo_servicio: {
        type: DataTypes.ENUM('viaje', 'encomienda'),
        allowNull: false,
        defaultValue: 'viaje',
    },
    origen: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },
    referencia_origen: { type: DataTypes.STRING(255), allowNull: true },
    latitud_origen: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
    },
    longitud_origen: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
    },
    destino: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },
    referencia_destino: { type: DataTypes.STRING(255), allowNull: true },
    latitud_destino: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
    },
    longitud_destino: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
    },
    distancia: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
    },
    tiempo_estimado: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    precio_inicial: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
    },
    precio_acordado: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
    },
    estado: {
        type: DataTypes.ENUM(
            'pendiente',
            'en_negociacion',
            'aceptado',
            'asignado',
            'conductor_en_camino',
            'conductor_en_punto',
            'en_curso',
            'finalizado',
            'caducado',
            'sin_acuerdo',
            'cancelado'
        ),
        allowNull: false,
        defaultValue: 'pendiente',
    },
    estado_negociacion: {
        type: DataTypes.ENUM('sin_negociacion', 'en_negociacion', 'acuerdo', 'sin_acuerdo'),
        allowNull: false,
        defaultValue: 'sin_negociacion',
    },
    forma_pago: {
        type: DataTypes.ENUM('efectivo'),
        allowNull: false,
        defaultValue: 'efectivo',
    },
    fecha_solicitud: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
    fecha_caducidad: {
        type: DataTypes.DATE,
        allowNull: false,
    },
    fecha_asignacion: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    fecha_inicio: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    fecha_finalizacion: {
        type: DataTypes.DATE,
        allowNull: true,
    },
}, {
    tableName: 'viajes',
    underscored: true,
    timestamps: true,
    indexes: [
        { name: 'idx_viajes_estado', fields: ['estado'] },
        { name: 'idx_viajes_pasajero', fields: ['pasajero_id'] },
        { name: 'idx_viajes_conductor', fields: ['conductor_id'] },
        { name: 'idx_viajes_empresa', fields: ['empresa_id'] },
        { name: 'idx_viajes_caducidad', fields: ['fecha_caducidad'] },
    ],
});

export default Viaje;
export { Viaje };
