import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Viaje, Oferta, Pasajero } from '../model/index.js';
import { obtenerPendientes, obtenerPorId, solicitudPendientePasajero } from '../controller/RequestsController.js';

const respuesta = () => ({
    statusCode: 200,
    status(codigo) { this.statusCode = codigo; return this; },
    json(datos) { this.datos = datos; return this; },
});

test('devuelve todas las solicitudes vigentes del pasajero y conserva la respuesta anterior', async () => {
    mock.method(Pasajero, 'findOne', async () => ({ id: 7 }));
    const buscar = mock.method(Viaje, 'findAll', async () => [{ id: 2, estado: 'pendiente' }, { id: 1, estado: 'en_negociacion' }]);
    try {
        const r = respuesta();
        await solicitudPendientePasajero({ user: { id: 12 } }, r);
        assert.equal(r.datos.pendiente, true);
        assert.deepEqual(r.datos.viajes.map((v) => v.id), [2, 1]);
        assert.equal(r.datos.viaje.id, 2);
        assert.equal(buscar.mock.calls[0].arguments[0].where.pasajero_id, 7);
        assert.ok(buscar.mock.calls[0].arguments[0].where.fecha_caducidad);
    } finally { mock.restoreAll(); }
});

test('la lista disponible limita los datos y conserva el estado de la negociación', async () => {
    const viaje = {
        id: 1, tipo_servicio: 'encomienda', precio_inicial: '2.00', origen: 'A', destino: 'B',
        pasajero_id: 7, pasajero: { usuario: { telefono: 'privado' } },
        encomienda: { descripcion: 'Caja', destinatario: 'privado', contacto_destinatario: 'privado' },
    };
    const buscarViajes = mock.method(Viaje, 'findAll', async () => [viaje]);
    mock.method(Oferta, 'findAll', async () => [{ viaje_id: 1, toJSON: () => ({ id: 3, precio: '2.25', estado: 'pendiente', usuario_id: 7 }) }]);
    try {
        const res = respuesta();
        await obtenerPendientes({ usuario: { conductor: { estado_operativo: 'disponible' } }, user: { id: 10, conductor_id: 5 } }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.datos, [{
            id: 1, tipo: 'encomienda', precio: '2.00', origen: 'A', destino: 'B', descripcion_paquete: 'Caja',
            oferta_propia: { id: 3, precio: '2.25', estado: 'pendiente', respuesta_del_pasajero: true },
        }]);
        assert.deepEqual(buscarViajes.mock.calls[0].arguments[0].include[0].attributes, ['descripcion']);
        const noDisponible = respuesta();
        await obtenerPendientes({ usuario: { conductor: { estado_operativo: 'no_disponible' } } }, noDisponible);
        assert.deepEqual(noDisponible.datos, []);
        assert.equal(buscarViajes.mock.callCount(), 1);
    } finally { mock.restoreAll(); }
});

test('detalle reservado al dueño, conductor asignado y administradores autorizados', async () => {
    const viaje = { id: 1, estado: 'asignado', pasajero: { usuario_id: 7, usuario: { telefono: 'privado' } }, conductor_id: 5, empresa_id: 2, encomienda: { contacto_destinatario: 'privado' } };
    mock.method(Viaje, 'findByPk', async () => viaje);
    try {
        const casos = [
            [{ id: 7, rol: 'pasajero' }, 200],
            [{ id: 8, rol: 'pasajero' }, 403],
            [{ id: 10, rol: 'conductor', conductor_id: 5 }, 200],
            [{ id: 11, rol: 'conductor', conductor_id: 6 }, 403],
            [{ id: 12, rol: 'administrador', empresa_id: 2 }, 200],
            [{ id: 13, rol: 'administrador', empresa_id: 3 }, 403],
            [{ id: 14, rol: 'superadministrador' }, 200],
        ];
        for (const [user, status] of casos) {
            const res = respuesta();
            await obtenerPorId({ params: { id: 1 }, user }, res);
            assert.equal(res.statusCode, status, JSON.stringify(user));
            if (status === 200) assert.equal(res.datos.encomienda.contacto_destinatario, 'privado');
        }
        viaje.conductor_id = null;
        const res = respuesta();
        await obtenerPorId({ params: { id: 1 }, user: { rol: 'conductor', conductor_id: 5 } }, res);
        assert.equal(res.statusCode, 403);
    } finally { mock.restoreAll(); }
});
