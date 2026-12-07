'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ofertas', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      viaje_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'viajes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      usuario_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'usuarios', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      conductor_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'conductores', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      precio: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      tipo: {
        type: Sequelize.ENUM('oferta', 'contraoferta'),
        allowNull: false,
        defaultValue: 'oferta',
      },
      numero_ronda: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      estado: {
        type: Sequelize.ENUM('pendiente', 'aceptada', 'rechazada', 'sin_acuerdo', 'expirada'),
        allowNull: false,
        defaultValue: 'pendiente',
      },
      fecha_respuesta: { type: Sequelize.DATE, allowNull: true },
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

    await queryInterface.addIndex('ofertas', ['viaje_id'], { name: 'idx_ofertas_viaje' });
    await queryInterface.addIndex('ofertas', ['conductor_id'], { name: 'idx_ofertas_conductor' });
    await queryInterface.addIndex('ofertas', ['viaje_id', 'conductor_id'], { name: 'idx_ofertas_viaje_conductor' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('ofertas');
  },
};
