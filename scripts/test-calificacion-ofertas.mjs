// Prueba aislada: no usa la base de datos real.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { obtenerOfertasPorViaje } from '../controller/OfertController.js';
import { Viaje, Oferta, Pasajero, Calificacion } from '../model/index.js';

test('las ofertas incluyen el promedio y el número de calificaciones del conductor', async () => {
    mock.method(Viaje, 'findByPk', async () => ({ id: 10, pasajero_id: 20 }));
    mock.method(Pasajero, 'findOne', async () => ({ id: 20 }));
    mock.method(Oferta, 'findAll', async () => [
        { conductor_id: 1, viaje_id: 10, precio: 2, conductor: { numero_unidad: '14', usuario: { nombres: 'Conductor' } } },
        { conductor_id: 2, viaje_id: 10, precio: 3, conductor: { usuario: { nombres: 'Nuevo' } } },
    ]);
    mock.method(Calificacion, 'findAll', async () => [{ conductor_id: 1, promedio: '4.5000', cantidad: '2' }]);
    const res = { status(n) { this.statusCode = n; return this; }, json(data) { this.body = data; return this; } };
    try {
        await obtenerOfertasPorViaje({ params: { id_solicitud: 10 }, user: { id: 50, rol: 'pasajero' } }, res);
        assert.deepEqual(res.body[0].calificacion_conductor, { promedio: 4.5, cantidad: 2 });
        assert.equal(res.body[1].calificacion_conductor, null);
        assert.equal(res.body[0].precio_oferta, 2);
        assert.equal(res.body[0].conductor.numero_unidad, '14');
        assert.equal(res.body[1].conductor.numero_unidad, null);
        assert.equal(Calificacion.findAll.mock.calls.length, 1);
    } finally { mock.restoreAll(); }
});
