import { test } from 'node:test';
import assert from 'node:assert/strict';
import { soloDigitos, cedulaValida, rucValido, correoValido, textoValido } from '../utils/validacion-campos.js';
import { editarConductorEmpresa } from '../controller/PanelEmpresaController.js';
import { registrarEmpresa } from '../controller/SuperAdminController.js';
import { RegisterUser } from '../controller/UserController.js';
import { crearSolicitud } from '../controller/RequestsController.js';
const respuesta = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(body) { this.body = body; return this; } });
test('teléfonos, cédula y RUC requieren solo dígitos y longitud correcta', () => {
  assert.equal(soloDigitos('0991234567'), true); assert.equal(soloDigitos('123456789'), false); assert.equal(soloDigitos('12345678901'), false); assert.equal(soloDigitos('+593991234567'), false); assert.equal(soloDigitos('123 45'), false);
  assert.equal(cedulaValida('0123456789'), true); assert.equal(cedulaValida('123'), false); assert.equal(cedulaValida('abcdefghij'), false);
  assert.equal(rucValido('0123456789001'), true); assert.equal(rucValido('0123456789'), false);
  assert.equal(correoValido('a@ejemplo.com'), true); assert.equal(correoValido('no-es-correo'), false);
  assert.equal(textoValido('   ', 100), false);
});
test('registro y encomienda rechazan teléfonos con letras', async () => {
  const registro = respuesta(); await RegisterUser({ body: { Usuario: 'Ana', Email: 'ana@ejemplo.com', Phone: '099abc', Password: 'clave12345' } }, registro); assert.equal(registro.statusCode, 400);
  const solicitud = respuesta(); await crearSolicitud({ get: () => null, body: { origen: 'A', destino: 'B', precio: 1, tipo: 'encomienda', descripcion: 'Caja', destinatario: 'Ana', contacto_destinatario: '099abc' } }, solicitud); assert.equal(solicitud.statusCode, 400);
});
test('el servidor rechaza cédulas y RUC incorrectos antes de guardar', async () => {
  const r = respuesta(); await editarConductorEmpresa({ body: { nombres: 'Ana', apellidos: '', telefono: '0991234567', placa: 'ABC123', color: 'azul', identificacion: 'abc', licencia: 'L', matricula_vehiculo: 'M' } }, r); assert.equal(r.statusCode, 400);
  const e = respuesta(); await registrarEmpresa({ body: { nombre: 'Empresa', identificacion: '123', admin_nombres: 'Ana', admin_telefono: '123', admin_email: 'a@ejemplo.com', admin_password: 'clave12345' } }, e); assert.equal(e.statusCode, 400);
});
