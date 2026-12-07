import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

if (!process.env.API_URL || !process.env.DB_DATABASE?.startsWith('app_validacion_')) throw new Error('Usa una base app_validacion_ aislada');
async function api(path, method = 'GET', body, token) {
    const res = await fetch(process.env.API_URL + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const text = await res.text();
    return { status: res.status, data: text ? JSON.parse(text) : null };
}
const sufijo = randomUUID().slice(0, 8);
async function registrar(n) {
    const r = await api('/usuarios/Register', 'POST', { Usuario: 'Prueba', Email: `${n}.${sufijo}@motoapp.local`, Phone: '0999999999', Password: 'Prueba123!' });
    assert.equal(r.status, 201);
    return r.data.token;
}
const a = await registrar('destinoa');
const b = await registrar('destinob');
const datos = { nombre: 'Casa', direccion: 'Tosagua', latitud: -0.786, longitud: -80.23 };
assert.equal((await api('/destinos', 'GET')).status, 401);
assert.equal((await api('/destinos', 'POST', { ...datos, latitud: 91 }, a)).status, 400);
const creado = await api('/destinos', 'POST', datos, a);
assert.equal(creado.status, 201);
const id = creado.data.id;
assert.equal((await api(`/destinos/${id}`, 'GET', null, b)).status, 404);
assert.equal((await api(`/destinos/${id}`, 'PUT', datos, b)).status, 404);
assert.equal((await api(`/destinos/${id}`, 'DELETE', null, b)).status, 404);
assert.equal((await api('/destinos', 'GET', null, b)).data.length, 0);
assert.equal((await api(`/destinos/${id}`, 'PUT', { ...datos, nombre: 'Trabajo' }, a)).data.nombre, 'Trabajo');
const viaje = await api('/solicitudes/crear', 'POST', { origen: 'Tosagua', destino: 'Centro', precio: 1, tipo: 'viaje', latitud_origen: datos.latitud, longitud_origen: datos.longitud }, a);
assert.equal(viaje.status, 201);
assert.equal(Number(viaje.data.data.latitud_origen), datos.latitud);
assert.equal((await api(`/destinos/${id}`, 'DELETE', null, a)).status, 204);
assert.equal((await api(`/destinos/${id}`, 'GET', null, a)).status, 404);
console.log('Destinos: CRUD, privacidad, validación y coordenadas en solicitudes correctos.');
