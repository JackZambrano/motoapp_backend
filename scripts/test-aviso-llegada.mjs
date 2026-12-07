import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Pasajero, Viaje } from '../model/index.js';
import { actualizarEstado } from '../controller/RequestsController.js';

const respuesta = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(body) { this.body = body; return this; } });
test('la llegada exitosa busca al pasajero una sola vez; una repetición no envía aviso', async () => {
    const viaje = { id: 1, conductor_id: 2, pasajero_id: 3, tipo_servicio: 'viaje', estado: 'conductor_en_camino' };
    mock.method(Viaje, 'findByPk', async () => viaje);
    mock.method(Viaje, 'update', async () => [1]);
    const buscarPasajero = mock.method(Pasajero, 'findByPk', async () => null);
    try {
        const req = { body: { id_solicitud: 1, nuevo_estado: 'llegado' }, user: { conductor_id: 2 } };
        const exito = respuesta(); await actualizarEstado(req, exito);
        assert.equal(exito.statusCode, 200); assert.equal(buscarPasajero.mock.calls.length, 1);
        viaje.estado = 'conductor_en_punto';
        const repetida = respuesta(); await actualizarEstado(req, repetida);
        assert.equal(repetida.statusCode, 409); assert.equal(buscarPasajero.mock.calls.length, 1);
    } finally { mock.restoreAll(); }
});
