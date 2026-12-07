import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solicitarRecuperacion, restablecerContrasena } from '../controller/RecuperacionController.js';
const res = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(data) { this.data = data; return this; } });
test('rechaza correo, enlace y contraseña inválidos', async () => {
  const correo = res();
  await solicitarRecuperacion({ body: { email: 'no-es-correo' } }, correo);
  assert.equal(correo.statusCode, 400);
  const enlace = res();
  await restablecerContrasena({ body: { token: 'incorrecto', password: 'correcta123' } }, enlace);
  assert.equal(enlace.statusCode, 400);
  const clave = res();
  await restablecerContrasena({ body: { token: 'a'.repeat(64), password: 'corta' } }, clave);
  assert.equal(clave.statusCode, 400);
});
