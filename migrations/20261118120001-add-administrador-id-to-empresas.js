'use strict';

/**
 * Vincula cada empresa con su único administrador (RN-67).
 *
 * El DERCAS §19.1 y §19.2 no definen el campo que relaciona ambas tablas,
 * por lo que se añade aquí como decisión aprobada por el propietario.
 *
 * Se deja NULL para permitir que el superadministrador cree la empresa antes
 * de crear la cuenta de su administrador. La unicidad garantiza que una misma
 * cuenta no administre dos empresas.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('empresas', 'administrador_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.addConstraint('empresas', {
      fields: ['administrador_id'],
      type: 'foreign key',
      name: 'fk_empresas_administrador',
      references: { table: 'usuarios', field: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addConstraint('empresas', {
      fields: ['administrador_id'],
      type: 'unique',
      name: 'uq_empresas_administrador',
    });
  },

  async down(queryInterface) {
    // La clave foránea usa el índice único, así que debe eliminarse primero.
    await queryInterface.removeConstraint('empresas', 'fk_empresas_administrador');
    await queryInterface.removeConstraint('empresas', 'uq_empresas_administrador');
    await queryInterface.removeColumn('empresas', 'administrador_id');
  },
};
