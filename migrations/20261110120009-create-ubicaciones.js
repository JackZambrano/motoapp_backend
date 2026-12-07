'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ubicaciones', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      conductor_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'conductores', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      viaje_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'viajes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      latitud: { type: Sequelize.DECIMAL(10, 7), allowNull: false },
      longitud: { type: Sequelize.DECIMAL(10, 7), allowNull: false },
      fecha_registro: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('ubicaciones', ['conductor_id'], { name: 'idx_ubicaciones_conductor' });
    await queryInterface.addIndex('ubicaciones', ['viaje_id'], { name: 'idx_ubicaciones_viaje' });
    await queryInterface.addIndex('ubicaciones', ['fecha_registro'], { name: 'idx_ubicaciones_fecha' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('ubicaciones');
  },
};
