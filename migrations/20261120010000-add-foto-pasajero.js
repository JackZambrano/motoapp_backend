'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('pasajeros', 'foto_datos', { type: Sequelize.BLOB('medium'), allowNull: true });
    await queryInterface.addColumn('pasajeros', 'foto_tipo', { type: Sequelize.STRING(20), allowNull: true });
  },
  async down() { throw new Error('La eliminación automática de fotografías está deshabilitada para proteger los datos.'); },
};
