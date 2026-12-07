'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('notificaciones', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      usuario_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'usuarios', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      titulo: { type: Sequelize.STRING(150), allowNull: false },
      mensaje: { type: Sequelize.TEXT, allowNull: false },
      tipo: { type: Sequelize.STRING(50), allowNull: true },
      leida: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('notificaciones', ['usuario_id'], { name: 'idx_notificaciones_usuario' });
    await queryInterface.addIndex('notificaciones', ['leida'], { name: 'idx_notificaciones_leida' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('notificaciones');
  },
};
