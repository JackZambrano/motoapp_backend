'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('destinos_guardados', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      pasajero_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'pasajeros', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      nombre: { type: Sequelize.STRING(100), allowNull: false },
      direccion: { type: Sequelize.STRING(255), allowNull: false },
      latitud: { type: Sequelize.DECIMAL(10, 7), allowNull: false },
      longitud: { type: Sequelize.DECIMAL(10, 7), allowNull: false },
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

    await queryInterface.addIndex('destinos_guardados', ['pasajero_id'], { name: 'idx_destinos_pasajero' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('destinos_guardados');
  },
};
