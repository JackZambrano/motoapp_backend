'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('pasajeros', 'foto_actualizada_en', { type: Sequelize.DATE, allowNull: true });
  },
  async down() { throw new Error('La eliminación automática de la fecha de fotografía está deshabilitada.'); },
};
