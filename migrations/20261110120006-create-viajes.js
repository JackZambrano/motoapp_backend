'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('viajes', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      pasajero_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'pasajeros', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      conductor_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'conductores', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      empresa_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'empresas', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      tipo_servicio: {
        type: Sequelize.ENUM('viaje', 'encomienda'),
        allowNull: false,
        defaultValue: 'viaje',
      },
      origen: { type: Sequelize.STRING(255), allowNull: false },
      latitud_origen: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      longitud_origen: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      destino: { type: Sequelize.STRING(255), allowNull: false },
      latitud_destino: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      longitud_destino: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      distancia: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      tiempo_estimado: { type: Sequelize.INTEGER, allowNull: true },
      precio_inicial: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      precio_acordado: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      estado: {
        type: Sequelize.ENUM(
          'pendiente',
          'en_negociacion',
          'aceptado',
          'asignado',
          'conductor_en_camino',
          'conductor_en_punto',
          'en_curso',
          'finalizado',
          'caducado',
          'sin_acuerdo'
        ),
        allowNull: false,
        defaultValue: 'pendiente',
      },
      estado_negociacion: {
        type: Sequelize.ENUM('sin_negociacion', 'en_negociacion', 'acuerdo', 'sin_acuerdo'),
        allowNull: false,
        defaultValue: 'sin_negociacion',
      },
      forma_pago: {
        type: Sequelize.ENUM('efectivo'),
        allowNull: false,
        defaultValue: 'efectivo',
      },
      fecha_solicitud: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      fecha_caducidad: { type: Sequelize.DATE, allowNull: false },
      fecha_asignacion: { type: Sequelize.DATE, allowNull: true },
      fecha_inicio: { type: Sequelize.DATE, allowNull: true },
      fecha_finalizacion: { type: Sequelize.DATE, allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('viajes', ['estado'], { name: 'idx_viajes_estado' });
    await queryInterface.addIndex('viajes', ['pasajero_id'], { name: 'idx_viajes_pasajero' });
    await queryInterface.addIndex('viajes', ['conductor_id'], { name: 'idx_viajes_conductor' });
    await queryInterface.addIndex('viajes', ['empresa_id'], { name: 'idx_viajes_empresa' });
    await queryInterface.addIndex('viajes', ['fecha_caducidad'], { name: 'idx_viajes_caducidad' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('viajes');
  },
};
