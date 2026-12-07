'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('viajes', 'referencia_origen', { type: Sequelize.STRING(255), allowNull: true });
        await queryInterface.addColumn('viajes', 'referencia_destino', { type: Sequelize.STRING(255), allowNull: true });
    },
    async down(queryInterface) {
        await queryInterface.removeColumn('viajes', 'referencia_destino');
        await queryInterface.removeColumn('viajes', 'referencia_origen');
    },
};
