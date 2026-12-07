'use strict';

const estados = ['pendiente', 'en_negociacion', 'aceptado', 'asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso', 'finalizado', 'caducado', 'sin_acuerdo'];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('viajes', 'estado', { type: Sequelize.ENUM(...estados, 'cancelado'), allowNull: false, defaultValue: 'pendiente' });
  },
  async down() {
    throw new Error('No se puede retirar el estado cancelado automáticamente: puede haber servicios cancelados.');
  },
};
