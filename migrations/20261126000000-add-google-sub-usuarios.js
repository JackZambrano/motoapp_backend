'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('usuarios', 'google_sub', { type: Sequelize.STRING(255), allowNull: true, unique: true });
  },
  async down(queryInterface) { await queryInterface.removeColumn('usuarios', 'google_sub'); },
};
