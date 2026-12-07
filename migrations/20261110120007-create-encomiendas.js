'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('encomiendas', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      viaje_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: 'viajes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      descripcion: { type: Sequelize.STRING(255), allowNull: true },
      tipo_objeto: { type: Sequelize.STRING(100), allowNull: true },
      tamano: { type: Sequelize.STRING(50), allowNull: true },
      destinatario: { type: Sequelize.STRING(150), allowNull: true },
      contacto_destinatario: { type: Sequelize.STRING(30), allowNull: true },
      direccion_entrega: { type: Sequelize.STRING(255), allowNull: true },
      observaciones: { type: Sequelize.TEXT, allowNull: true },
      estado_entrega: {
        type: Sequelize.ENUM('pendiente', 'recogida', 'entregada'),
        allowNull: false,
        defaultValue: 'pendiente',
      },
      fecha_recogida: { type: Sequelize.DATE, allowNull: true },
      fecha_entrega: { type: Sequelize.DATE, allowNull: true },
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

    await queryInterface.addIndex('encomiendas', ['estado_entrega'], { name: 'idx_encomiendas_estado_entrega' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('encomiendas');
  },
};
