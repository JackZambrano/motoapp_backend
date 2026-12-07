'use strict';
module.exports = {
  async up(q, S) {
    await q.createTable('dispositivos_push', {
      id: { type: S.INTEGER, primaryKey: true, autoIncrement: true },
      usuario_id: { type: S.INTEGER, allowNull: false, references: { model: 'usuarios', key: 'id' }, onDelete: 'CASCADE' },
      token: { type: S.STRING(512), allowNull: false, unique: true },
      version_sesion: { type: S.INTEGER, allowNull: false },
      created_at: { type: S.DATE, allowNull: false },
      updated_at: { type: S.DATE, allowNull: false },
    });
    await q.addIndex('dispositivos_push', ['usuario_id']);
  },
  async down(q) { await q.dropTable('dispositivos_push'); },
};
