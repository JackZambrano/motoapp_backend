'use strict';
module.exports = {
  async up(q, S) {
    await q.addColumn('usuarios', 'version_sesion', { type: S.INTEGER, allowNull: false, defaultValue: 0 });
    await q.createTable('recuperacion_contrasena', {
      usuario_id: { type: S.INTEGER, primaryKey: true, allowNull: false, references: { model: 'usuarios', key: 'id' }, onDelete: 'CASCADE' },
      token_hash: { type: S.STRING(64), allowNull: false, unique: true },
      expira: { type: S.DATE, allowNull: false },
    });
  },
  async down(q) { await q.dropTable('recuperacion_contrasena'); await q.removeColumn('usuarios', 'version_sesion'); },
};
