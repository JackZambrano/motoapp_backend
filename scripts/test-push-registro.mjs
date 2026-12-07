import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { DispositivoPush } from '../model/DispositivoPushModel.js';
import { registrarDispositivo, quitarDispositivo } from '../controller/PushController.js';
import { enviarAvisoOferta } from '../services/push-ofertas.js';

const respuesta = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(data) { this.data = data; return this; }, sendStatus(n) { this.statusCode = n; return this; } });
test('registro usa la sesión autenticada y elimina solo el dispositivo propio', async () => {
    const guardar = mock.method(DispositivoPush, 'upsert', async () => {});
    const borrar = mock.method(DispositivoPush, 'destroy', async () => 1);
    const token = 'token-valido-01234567890123456789';
    try {
        const req = { body: { token, usuario_id: 999 }, user: { id: 7 }, usuario: { version_sesion: 2 } };
        const r = respuesta();
        await registrarDispositivo(req, r);
        assert.equal(r.statusCode, 204);
        assert.deepEqual(guardar.mock.calls[0].arguments[0], { token, usuario_id: 7, version_sesion: 2 });
        const salida = respuesta();
        await quitarDispositivo(req, salida);
        assert.deepEqual(borrar.mock.calls[0].arguments[0].where, { token, usuario_id: 7 });
        const invalido = respuesta();
        await registrarDispositivo({ ...req, body: { token: 'x' } }, invalido);
        assert.equal(invalido.statusCode, 400);
    } finally { mock.restoreAll(); }
});

test('sin credenciales Firebase no interrumpe el flujo', async () => {
    const anterior = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    try { await assert.doesNotReject(enviarAvisoOferta(1, 2, 'oferta')); }
    finally { if (anterior !== undefined) process.env.GOOGLE_APPLICATION_CREDENTIALS = anterior; }
});
