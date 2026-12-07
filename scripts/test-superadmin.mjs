// Pruebas aisladas, sin modificar la base de datos.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { requiereRol } from '../middleware/roles.js';
import { sequelize } from '../db/conexion.js';
import { Empresa, Viaje } from '../model/index.js';
import { cambiarEstadoEmpresa, registrarEmpresa, eliminarEmpresa } from '../controller/SuperAdminController.js';

const respuesta = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(body) { this.body = body; return this; } });
test('los administradores de empresa no pueden usar las rutas de superadministrador', () => {
    const res = respuesta(); let paso = false;
    requiereRol('superadministrador')({ user: { rol: 'administrador' } }, res, () => { paso = true; });
    assert.equal(res.statusCode, 403); assert.equal(paso, false);
});
test('no se suspende una empresa mientras tiene un servicio activo', async () => {
    mock.method(sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
    const update = mock.fn();
    mock.method(Empresa, 'findByPk', async () => ({ id: 1, update }));
    mock.method(Viaje, 'findOne', async () => ({ id: 5 }));
    try {
        const res = respuesta(); await cambiarEstadoEmpresa({ params: { id: 1 }, body: { activa: false } }, res);
        assert.equal(res.statusCode, 409); assert.equal(update.mock.calls.length, 0);
    } finally { mock.restoreAll(); }
});
test('la creación exige datos y contraseña válida antes de guardar', async () => {
    const res = respuesta(); await registrarEmpresa({ body: { nombre: 'Empresa' } }, res);
    assert.equal(res.statusCode, 400);
});
test('la eliminación exige identificación exacta y empresa suspendida', async () => {
    mock.method(sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
    mock.method(Empresa, 'findByPk', async () => ({ id: 1, identificacion: '123', estado: 'activo' }));
    try {
        const incorrecta = respuesta(); await eliminarEmpresa({ params: { id: 1 }, body: { confirmacion: 'errónea' } }, incorrecta); assert.equal(incorrecta.statusCode, 400);
        const activa = respuesta(); await eliminarEmpresa({ params: { id: 1 }, body: { confirmacion: '123' } }, activa); assert.equal(activa.statusCode, 409);
    } finally { mock.restoreAll(); }
});
