module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('conductores', 'numero_unidad', { type: Sequelize.STRING(20), allowNull: true });
    },
    async down(queryInterface) {
        await queryInterface.removeColumn('conductores', 'numero_unidad');
    },
};
