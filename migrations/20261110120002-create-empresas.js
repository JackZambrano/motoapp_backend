'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('empresas', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      nombre: { type: Sequelize.STRING(150), allowNull: false },
      identificacion: { type: Sequelize.STRING(20), allowNull: false, unique: true },
      direccion: { type: Sequelize.STRING(255), allowNull: true },
      telefono: { type: Sequelize.STRING(30), allowNull: true },
      correo: { type: Sequelize.STRING(150), allowNull: true },
      logotipo: { type: Sequelize.STRING(255), allowNull: true },
      estado: {
        type: Sequelize.ENUM('activo', 'suspendido'),
        allowNull: false,
        defaultValue: 'activo',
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

    await queryInterface.addIndex('empresas', ['estado'], { name: 'idx_empresas_estado' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('empresas');
  },
};
