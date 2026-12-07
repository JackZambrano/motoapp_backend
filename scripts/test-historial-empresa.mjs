import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { historialPasajero } from '../controller/RequestsController.js';
import { Pasajero, Viaje } from '../model/index.js';

test('el historial incluye la empresa del conductor y solo consulta el pasajero autenticado', async () => {
    mock.method(Pasajero, 'findOne', async () => ({ id: 4 }));
    mock.method(Viaje, 'findAll', async () => [{ id: 1, pasajero_id: 4, conductor: { numero_unidad: '14', empresa: { nombre: 'Cooperativa' }, usuario: { nombres: 'Conductor' } } }]);
    const res = { status(n) { this.statusCode = n; return this; }, json(body) { this.body = body; return this; } };
    try {
        await historialPasajero({ user: { id: 8 } }, res);
        assert.equal(Viaje.findAll.mock.calls[0].arguments[0].where.pasajero_id, 4);
        assert.equal(res.body[0].conductor_info.empresa, 'Cooperativa');
        assert.equal(res.body[0].conductor_info.numero_unidad, '14');
    } finally { mock.restoreAll(); }
});
