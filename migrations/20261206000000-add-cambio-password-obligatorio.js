module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('usuarios', 'cambio_password_obligatorio', { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false });
    },
    async down(queryInterface) {
        await queryInterface.removeColumn('usuarios', 'cambio_password_obligatorio');
    },
};
