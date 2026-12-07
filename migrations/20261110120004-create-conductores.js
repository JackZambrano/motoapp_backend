'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('conductores', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      usuario_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: 'usuarios', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      empresa_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'empresas', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      identificacion: { type: Sequelize.STRING(20), allowNull: false, unique: true },
      licencia: { type: Sequelize.STRING(50), allowNull: false },
      matricula_vehiculo: { type: Sequelize.STRING(30), allowNull: false },
      fotografia: { type: Sequelize.STRING(255), allowNull: true },
      documentacion: { type: Sequelize.TEXT, allowNull: true },
      placa: { type: Sequelize.STRING(15), allowNull: false },
      color: { type: Sequelize.STRING(30), allowNull: false },
      estado_aprobacion: {
        type: Sequelize.ENUM('pendiente', 'aprobado', 'rechazado', 'suspendido'),
        allowNull: false,
        defaultValue: 'pendiente',
      },
      estado_operativo: {
        type: Sequelize.ENUM('disponible', 'ocupado', 'desconectado'),
        allowNull: false,
        defaultValue: 'desconectado',
      },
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

    await queryInterface.addIndex('conductores', ['empresa_id'], { name: 'idx_conductores_empresa' });
    await queryInterface.addIndex('conductores', ['estado_operativo'], { name: 'idx_conductores_estado_operativo' });
    await queryInterface.addIndex('conductores', ['estado_aprobacion'], { name: 'idx_conductores_estado_aprobacion' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('conductores');
  },
};
