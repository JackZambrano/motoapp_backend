// Prueba aislada: no modifica la base de datos.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { obtenerPendientes } from '../controller/RequestsController.js';
import { Viaje, Oferta } from '../model/index.js';

test('el radar oculta solo las solicitudes con negociación cerrada del conductor', async () => {
    const viajes = [{ id: 1, estado: 'en_negociacion' }, { id: 2, estado: 'pendiente' }, { id: 3, estado: 'en_negociacion' }];
    mock.method(Viaje, 'findAll', async () => viajes);
    mock.method(Oferta, 'findAll', async ({ where }) => where.conductor_id === 10
        ? [{ viaje_id: 1, toJSON: () => ({ id: 5, estado: 'sin_acuerdo' }) }, { viaje_id: 3, toJSON: () => ({ id: 6, estado: 'pendiente', usuario_id: 99 }) }]
        : []);
    const respuesta = () => ({ status(n) { this.statusCode = n; return this; }, json(data) { this.body = data; return this; } });
    try {
        const primero = respuesta();
        await obtenerPendientes({ usuario: { conductor: { estado_operativo: 'disponible' } }, user: { id: 50, conductor_id: 10 } }, primero);
        assert.deepEqual(primero.body.map(v => v.id), [2, 3]);
        const otro = respuesta();
        await obtenerPendientes({ usuario: { conductor: { estado_operativo: 'disponible' } }, user: { id: 51, conductor_id: 11 } }, otro);
        assert.deepEqual(otro.body.map(v => v.id), [1, 2, 3]);
    } finally { mock.restoreAll(); }
});
