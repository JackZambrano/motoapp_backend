'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('viajes', 'clave_solicitud', { type: Sequelize.STRING(64), allowNull: true });
    await queryInterface.addColumn('viajes', 'hash_solicitud', { type: Sequelize.STRING(64), allowNull: true });
    await queryInterface.addIndex('viajes', ['pasajero_id', 'clave_solicitud'], { unique: true, name: 'uq_viajes_pasajero_clave' });
  },
  async down() { throw new Error('La eliminación automática de claves de solicitud está deshabilitada para proteger los datos.'); },
};
