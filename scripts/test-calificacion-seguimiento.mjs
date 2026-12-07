// Prueba aislada: no modifica ni consulta la base de datos.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { obtenerPorId } from '../controller/RequestsController.js';
import { Viaje, Calificacion } from '../model/index.js';

test('el detalle autorizado incluye solo el resumen de calificaciones', async () => {
    mock.method(Viaje, 'findByPk', async () => ({ id: 1, conductor_id: 3, pasajero: { usuario_id: 5 }, conductor: { numero_unidad: '14', placa: 'ABC', usuario: { nombres: 'Conductor' } } }));
    mock.method(Calificacion, 'findOne', async () => ({ promedio: '4.5000', cantidad: '2' }));
    const response = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(data) { this.body = data; return this; } });
    try {
        const permitido = response();
        await obtenerPorId({ params: { id: 1 }, user: { rol: 'pasajero', id: 5 } }, permitido);
        assert.deepEqual(permitido.body.conductor_info.calificacion, { promedio: 4.5, cantidad: 2 });
        assert.equal(permitido.body.conductor_info.numero_unidad, '14');
        const denegado = response();
        await obtenerPorId({ params: { id: 1 }, user: { rol: 'pasajero', id: 6 } }, denegado);
        assert.equal(denegado.statusCode, 403);
        assert.equal(Calificacion.findOne.mock.calls.length, 1);
    } finally { mock.restoreAll(); }
});
