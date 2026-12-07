import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { Usuario } from '../model/index.js';
import { LoginGoogle } from '../controller/UserController.js';

const res = () => ({ statusCode: 200, status(code) { this.statusCode = code; return this; }, json(data) { this.data = data; return this; } });
const payload = { sub: 'google-123', email: 'prueba@example.com', email_verified: true };

test('rechaza credenciales falsas o correos no verificados', async () => {
    const verificacion = mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({ getPayload: () => ({ ...payload, email_verified: false }) }));
    try {
        const r = res();
        await LoginGoogle({ body: { credential: 'token' } }, r);
        assert.equal(r.statusCode, 401);
        assert.equal(verificacion.mock.calls[0].arguments[0].audience, '207634372334-0n6vnq153m0vcqamni6mru1ohjf8p675.apps.googleusercontent.com');
    } finally { mock.restoreAll(); }
});

test('solicita teléfono a una cuenta nueva y protege las existentes', async () => {
    mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({ getPayload: () => payload }));
    const passwordHash = await bcrypt.hash('contraseña', 4);
    let existente = null;
    mock.method(Usuario, 'findOne', async ({ where }) => where.google_sub ? null : existente);
    const update = mock.method(Usuario, 'update', async () => [1]);
    try {
        const nuevo = res();
        await LoginGoogle({ body: { credential: 'token' } }, nuevo);
        assert.equal(nuevo.data.codigo, 'REQUIERE_TELEFONO');
        existente = { id: 1, rol: 'pasajero', estado: 'activo', google_sub: null, password: passwordHash };
        const sinClave = res();
        await LoginGoogle({ body: { credential: 'token' } }, sinClave);
        assert.equal(sinClave.data.codigo, 'REQUIERE_PASSWORD');
        const claveMala = res();
        await LoginGoogle({ body: { credential: 'token', password: 'incorrecta' } }, claveMala);
        assert.equal(claveMala.statusCode, 401);
        assert.equal(update.mock.callCount(), 0);
        existente.rol = 'conductor';
        const conductor = res();
        await LoginGoogle({ body: { credential: 'token', password: 'contraseña' } }, conductor);
        assert.equal(conductor.statusCode, 403);
    } finally { mock.restoreAll(); }
});
