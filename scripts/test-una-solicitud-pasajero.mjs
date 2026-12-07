import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Op } from 'sequelize';
import { sequelize } from '../db/conexion.js';
import { Pasajero, Viaje } from '../model/index.js';
import { crearSolicitud } from '../controller/RequestsController.js';

const respuesta = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(data) { this.data = data; return this; } });
const solicitud = (clave) => ({ body: { origen: 'A', destino: 'B', precio: 1, tipo: 'viaje' }, user: { id: 7 }, get: () => clave });

test('bloquea una solicitud adicional cuando ya existe un servicio o solicitud vigente', async () => {
    const tx = { LOCK: { UPDATE: 'UPDATE' } };
    mock.method(sequelize, 'transaction', async (operacion) => operacion(tx));
    mock.method(Pasajero, 'findOne', async () => ({ id: 3 }));
    mock.method(Pasajero, 'findByPk', async () => ({ id: 3 }));
    const buscar = mock.method(Viaje, 'findOne', async () => ({ id: 11 }));
    const crear = mock.method(Viaje, 'create', async () => { throw new Error('No debe crear'); });
    try {
        const res = respuesta();
        await crearSolicitud(solicitud(), res);
        assert.equal(res.statusCode, 409);
        assert.equal(crear.mock.callCount(), 0);
        const condiciones = buscar.mock.calls[0].arguments[0];
        assert.equal(condiciones.lock, 'UPDATE');
        assert.equal(condiciones.where.pasajero_id, 3);
        assert.deepEqual(condiciones.where[Op.or][0].estado[Op.in], ['asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso']);
        assert.deepEqual(condiciones.where[Op.or][1].estado[Op.in], ['pendiente', 'en_negociacion']);
        assert.ok(condiciones.where[Op.or][1].fecha_caducidad[Op.gt] instanceof Date);
    } finally { mock.restoreAll(); }
});

test('permite crear si no hay solicitud vigente', async () => {
    const tx = { LOCK: { UPDATE: 'UPDATE' } };
    mock.method(sequelize, 'transaction', async (operacion) => operacion(tx));
    mock.method(Pasajero, 'findOne', async () => ({ id: 3 }));
    mock.method(Pasajero, 'findByPk', async () => ({ id: 3 }));
    mock.method(Viaje, 'findOne', async () => null);
    const crear = mock.method(Viaje, 'create', async () => ({ id: 99 }));
    mock.method(Viaje, 'findByPk', async () => ({ id: 99, estado: 'pendiente' }));
    try {
        const res = respuesta();
        await crearSolicitud(solicitud(), res);
        assert.equal(res.statusCode, 201);
        assert.equal(crear.mock.callCount(), 1);
    } finally { mock.restoreAll(); }
});
