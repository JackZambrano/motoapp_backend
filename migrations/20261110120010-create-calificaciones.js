'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('calificaciones', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      viaje_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: 'viajes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      pasajero_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'pasajeros', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      conductor_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'conductores', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      puntuacion: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false },
      comentario: { type: Sequelize.TEXT, allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('calificaciones', ['conductor_id'], { name: 'idx_calificaciones_conductor' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('calificaciones');
  },
};
