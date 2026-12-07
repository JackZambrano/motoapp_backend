import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { Usuario } from '../model/index.js';
import { Login } from '../controller/UserController.js';

const respuesta = () => ({
    statusCode: 200,
    status(codigo) { this.statusCode = codigo; return this; },
    json(datos) { this.datos = datos; return this; },
});

test('no revela la suspensión si la contraseña es incorrecta', async () => {
    const password = await bcrypt.hash('clave-correcta', 4);
    mock.method(Usuario, 'findOne', async () => ({ estado: 'suspendido', password }));
    try {
        const incorrecta = respuesta();
        await Login({ body: { Email: 'prueba@example.com', Password: 'incorrecta' } }, incorrecta);
        assert.equal(incorrecta.statusCode, 401);
        assert.equal(incorrecta.datos.message, 'Credenciales incorrectas');
        const correcta = respuesta();
        await Login({ body: { Email: 'prueba@example.com', Password: 'clave-correcta' } }, correcta);
        assert.equal(correcta.statusCode, 403);
        const invalida = respuesta();
        await Login({ body: { Email: {}, Password: 'clave' } }, invalida);
        assert.equal(invalida.statusCode, 400);
    } finally { mock.restoreAll(); }
});
