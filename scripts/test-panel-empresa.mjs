// Pruebas aisladas: no usan ni modifican la base de datos real.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { sequelize } from '../db/conexion.js';
import { Conductor, Viaje } from '../model/index.js';
import { cambiarEstadoConductor, editarConductorEmpresa, reportesEmpresa } from '../controller/PanelEmpresaController.js';
import { requiereRol } from '../middleware/roles.js';

const respuesta = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(datos) { this.body = datos; return this; } });
test('solo el rol administrador puede acceder al panel', () => {
    const r = respuesta(); let siguiente = false;
    requiereRol('administrador')({ user: { rol: 'conductor' } }, r, () => { siguiente = true; });
    assert.equal(r.statusCode, 403); assert.equal(siguiente, false);
});
test('editar y desactivar buscan exclusivamente en la empresa de la sesión', async () => {
    mock.method(sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
    mock.method(Conductor, 'findOne', async () => null);
    try {
        const edit = respuesta();
        await editarConductorEmpresa({ user: { empresa_id: 7 }, params: { id: 88 }, body: { nombres: 'Ana', apellidos: '', telefono: '0991234567', placa: 'ABC', color: 'azul', identificacion: '1234567890', licencia: 'L', matricula_vehiculo: 'M' } }, edit);
        assert.equal(edit.statusCode, 404);
        assert.equal(Conductor.findOne.mock.calls[0].arguments[0].where.empresa_id, 7);
        const estado = respuesta();
        await cambiarEstadoConductor({ user: { empresa_id: 7 }, params: { id: 88 }, body: { activo: false } }, estado);
        assert.equal(estado.statusCode, 404);
        assert.equal(Conductor.findOne.mock.calls[1].arguments[0].where.empresa_id, 7);
    } finally { mock.restoreAll(); }
});
test('no se desactiva un conductor con servicio en curso', async () => {
    mock.method(sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
    const actualizar = mock.fn();
    mock.method(Conductor, 'findOne', async () => ({ id: 1, update: actualizar }));
    mock.method(Viaje, 'findOne', async () => ({ id: 2 }));
    try { const r = respuesta(); await cambiarEstadoConductor({ user: { empresa_id: 7 }, params: { id: 1 }, body: { activo: false } }, r); assert.equal(r.statusCode, 409); assert.equal(actualizar.mock.calls.length, 0); } finally { mock.restoreAll(); }
});
test('los reportes solo consultan servicios de la empresa y validan el mes', async () => {
    mock.method(Conductor, 'findAll', async () => []);
    mock.method(Viaje, 'findAll', async () => []);
    try {
        const invalido = respuesta(); await reportesEmpresa({ user: { empresa_id: 7 }, query: { mes: '2026-99' } }, invalido); assert.equal(invalido.statusCode, 400);
        const valido = respuesta(); await reportesEmpresa({ user: { empresa_id: 7 }, query: { mes: '2026-12' } }, valido); assert.equal(valido.statusCode, 200);
        assert.equal(Conductor.findAll.mock.calls[0].arguments[0].where.empresa_id, 7);
        assert.equal(Viaje.findAll.mock.calls[0].arguments[0].where.empresa_id, 7);
    } finally { mock.restoreAll(); }
});
