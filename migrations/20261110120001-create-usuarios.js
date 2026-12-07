'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('usuarios', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      nombres: { type: Sequelize.STRING(100), allowNull: false },
      apellidos: { type: Sequelize.STRING(100), allowNull: false, defaultValue: '' },
      email: { type: Sequelize.STRING(150), allowNull: false, unique: true },
      telefono: { type: Sequelize.STRING(30), allowNull: false },
      password: { type: Sequelize.STRING(255), allowNull: false },
      rol: {
        type: Sequelize.ENUM('pasajero', 'conductor', 'administrador', 'superadministrador'),
        allowNull: false,
        defaultValue: 'pasajero',
      },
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

    await queryInterface.addIndex('usuarios', ['rol'], { name: 'idx_usuarios_rol' });
    await queryInterface.addIndex('usuarios', ['estado'], { name: 'idx_usuarios_estado' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('usuarios');
  },
};
