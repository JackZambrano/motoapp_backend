// Prueba aislada: no consulta Firebase ni la base de datos.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { avisarNuevaSolicitud } from '../services/push-ofertas.js';
import { Conductor, Viaje, Usuario } from '../model/index.js';

test('avisa únicamente a conductores disponibles sin servicio activo', async () => {
    const anterior = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    process.env.GOOGLE_APPLICATION_CREDENTIALS = 'prueba-aislada';
    mock.method(Conductor, 'findAll', async () => [{ id: 1, usuario_id: 101 }, { id: 2, usuario_id: 102 }]);
    mock.method(Viaje, 'findAll', async () => [{ conductor_id: 2 }]);
    mock.method(Usuario, 'findByPk', async () => null);
    try {
        await avisarNuevaSolicitud(10);
        assert.equal(Usuario.findByPk.mock.calls.length, 1);
        assert.equal(Usuario.findByPk.mock.calls[0].arguments[0], 101);
        assert.equal(Conductor.findAll.mock.calls[0].arguments[0].where.estado_operativo, 'disponible');
        assert.equal(Conductor.findAll.mock.calls[0].arguments[0].where.estado_aprobacion, 'aprobado');
    } finally {
        mock.restoreAll();
        if (anterior === undefined) delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
        else process.env.GOOGLE_APPLICATION_CREDENTIALS = anterior;
    }
});
