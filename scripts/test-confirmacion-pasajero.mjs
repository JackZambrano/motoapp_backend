// Prueba aislada del controlador: no conecta ni modifica la base de datos.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { aceptarContraoferta, contraofertar, rechazarOferta } from '../controller/OfertController.js';
import { sequelize } from '../db/conexion.js';
import { Viaje, Oferta, Conductor, Pasajero, Notificacion, Usuario } from '../model/index.js';
import { DispositivoPush } from '../model/DispositivoPushModel.js';

test('la aceptación del conductor espera confirmación del pasajero', async () => {
    const tx = { LOCK: { UPDATE: 'UPDATE' } };
    const viaje = { id: 10, pasajero_id: 20, estado: 'en_negociacion', fecha_caducidad: new Date(Date.now() + 60000), update: mock.fn() };
    const propuesta = { id: 30, viaje_id: 10, conductor_id: 40, usuario_id: 50, estado: 'pendiente', precio: '2.25', numero_ronda: 1, update: mock.fn() };
    let creada;
    mock.method(sequelize, 'transaction', async (fn) => fn(tx));
    mock.method(Viaje, 'findByPk', async () => viaje);
    mock.method(Viaje, 'findOne', async () => null);
    mock.method(Oferta, 'findByPk', async () => propuesta);
    mock.method(Oferta, 'findOne', async () => propuesta);
    mock.method(Oferta, 'create', async (datos) => (creada = { id: 31, ...datos }));
    mock.method(Pasajero, 'findByPk', async () => ({ usuario_id: 50 }));
    mock.method(Conductor, 'findByPk', async () => ({ estado_operativo: 'disponible' }));
    mock.method(Notificacion, 'create', async () => ({}));
    mock.method(Usuario, 'findByPk', async () => null);
    mock.method(DispositivoPush, 'findAll', async () => []);
    const res = { statusCode: 200, status(n) { this.statusCode = n; return this; }, json(data) { this.body = data; return this; } };
    try {
        await aceptarContraoferta({ body: { id_oferta: 30 }, user: { id: 60, conductor_id: 40 } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(viaje.update.mock.calls.length, 0, 'no se debe asignar el viaje');
        assert.equal(creada.usuario_id, 60);
        assert.equal(creada.conductor_id, 40);
        assert.equal(creada.precio, '2.25');
        assert.equal(creada.estado, 'pendiente');
        assert.equal(creada.tipo, 'oferta');
        assert.equal(Notificacion.create.mock.calls.length, 1);
        assert.match(res.body.message, /esperando confirmación/i);
    } finally { mock.restoreAll(); }
});

test('la contraoferta y el rechazo del pasajero notifican al conductor', async () => {
    const tx = { LOCK: { UPDATE: 'UPDATE' } };
    const viaje = { id: 10, pasajero_id: 20, estado: 'en_negociacion', fecha_caducidad: new Date(Date.now() + 60000) };
    const oferta = { id: 30, viaje_id: 10, conductor_id: 40, usuario_id: 60, tipo: 'contraoferta', numero_ronda: 1, estado: 'pendiente', update: mock.fn() };
    mock.method(sequelize, 'transaction', async (fn) => fn(tx));
    mock.method(Viaje, 'findByPk', async () => viaje);
    mock.method(Oferta, 'findByPk', async () => oferta);
    mock.method(Oferta, 'findOne', async () => oferta);
    mock.method(Oferta, 'create', async (datos) => ({ id: 31, ...datos }));
    mock.method(Pasajero, 'findOne', async () => ({ id: 20 }));
    mock.method(Pasajero, 'findByPk', async () => ({ usuario_id: 50 }));
    mock.method(Conductor, 'findByPk', async () => ({ usuario_id: 60 }));
    mock.method(Notificacion, 'create', async () => ({}));
    mock.method(Usuario, 'findByPk', async () => null);
    const respuesta = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(data) { this.body = data; return this; } });
    try {
        const contra = respuesta();
        await contraofertar({ body: { id_oferta: 30, precio: 2.25 }, user: { id: 50, rol: 'pasajero' } }, contra);
        assert.equal(contra.statusCode, 201);
        assert.equal(Notificacion.create.mock.calls[0].arguments[0].usuario_id, 60);
        assert.match(Notificacion.create.mock.calls[0].arguments[0].mensaje, /contraoferta/);
        const rechazo = respuesta();
        await rechazarOferta({ body: { id_oferta: 30 }, user: { id: 50, rol: 'pasajero' } }, rechazo);
        assert.equal(rechazo.statusCode, 200);
        assert.equal(Notificacion.create.mock.calls[1].arguments[0].usuario_id, 60);
        assert.match(Notificacion.create.mock.calls[1].arguments[0].mensaje, /rechazó/);
    } finally { mock.restoreAll(); }
});
