import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sequelize } from '../db/conexion.js';
import { Usuario } from '../model/index.js';
import { TOKEN_KEY } from '../config/config.js';
import { verifyToken } from '../middleware/auth.js';
import { cambiarPasswordTemporal } from '../controller/PasswordTemporalController.js';
import { RegisterRouter } from '../router/UserRouter.js';

const response = () => ({ statusCode: 200, status(n) { this.statusCode = n; return this; }, json(body) { this.body = body; return this; } });
test('la ruta de cambio permite administradores y conductores, no pasajeros', () => {
    const ruta = RegisterRouter.router.stack.find(capa => capa.route?.path === '/cambiar-password-temporal').route;
    const autorizar = ruta.stack[1].handle;
    for (const rol of ['administrador', 'conductor']) {
        let paso = false; autorizar({ user: { rol } }, response(), () => { paso = true; }); assert.equal(paso, true);
    }
    const res = response(); let paso = false;
    autorizar({ user: { rol: 'pasajero' } }, res, () => { paso = true; });
    assert.equal(res.statusCode, 403); assert.equal(paso, false);
});
test('el conductor con contraseña temporal solo puede usar la ruta de cambio', async () => {
    const usuario = { id: 1, rol: 'conductor', estado: 'activo', version_sesion: 0, cambio_password_obligatorio: true, conductor: { id: 2, empresa_id: 3, estado_aprobacion: 'aprobado', empresa: { estado: 'activo' } } };
    mock.method(Usuario, 'findByPk', async () => usuario);
    const token = jwt.sign({ id: 1, version_sesion: 0 }, TOKEN_KEY);
    const req = { header: () => `Bearer ${token}`, baseUrl: '/api/solicitudes', path: '/pendientes', method: 'GET' };
    try {
        const bloqueada = response(); let siguiente = false;
        await verifyToken(req, bloqueada, () => { siguiente = true; });
        assert.equal(bloqueada.statusCode, 403); assert.equal(siguiente, false);
        const permitida = response();
        await verifyToken({ ...req, baseUrl: '/api/usuarios', path: '/cambiar-password-temporal', method: 'POST' }, permitida, () => { siguiente = true; });
        assert.equal(siguiente, true);
    } finally { mock.restoreAll(); }
});
test('el cambio exige la contraseña temporal e invalida el token anterior', async () => {
    const usuario = { id: 1, rol: 'conductor', version_sesion: 0, cambio_password_obligatorio: true, password: await bcrypt.hash('temporal123', 4), async update(datos) { Object.assign(this, datos); } };
    mock.method(sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
    mock.method(Usuario, 'findByPk', async () => usuario);
    try {
        const incorrecta = response(); await cambiarPasswordTemporal({ user: { id: 1 }, body: { actual: 'incorrecta', nueva: 'nuevaSegura123' } }, incorrecta);
        assert.equal(incorrecta.statusCode, 400); assert.equal(usuario.cambio_password_obligatorio, true);
        const correcta = response(); await cambiarPasswordTemporal({ user: { id: 1 }, body: { actual: 'temporal123', nueva: 'nuevaSegura123' } }, correcta);
        assert.equal(correcta.statusCode, 200); assert.equal(usuario.version_sesion, 1); assert.equal(usuario.cambio_password_obligatorio, false);
        assert.equal(await bcrypt.compare('nuevaSegura123', usuario.password), true);
        assert.equal(jwt.verify(correcta.body.token, TOKEN_KEY).version_sesion, 1);
    } finally { mock.restoreAll(); }
});
test('el administrador con contraseña temporal queda bloqueado hasta cambiarla', async () => {
    const usuario = { id: 4, rol: 'administrador', estado: 'activo', version_sesion: 0, cambio_password_obligatorio: true, empresa_administrada: { id: 3, estado: 'activo' }, password: await bcrypt.hash('temporal123', 4), async update(datos) { Object.assign(this, datos); } };
    mock.method(Usuario, 'findByPk', async () => usuario);
    mock.method(sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
    const token = jwt.sign({ id: 4, version_sesion: 0 }, TOKEN_KEY);
    const req = { header: () => `Bearer ${token}`, baseUrl: '/api/panel-empresa', path: '/resumen', method: 'GET' };
    try {
        let paso = false; const bloqueada = response();
        await verifyToken(req, bloqueada, () => { paso = true; });
        assert.equal(bloqueada.statusCode, 403); assert.equal(paso, false);
        const cambioReq = { ...req, baseUrl: '/api/usuarios', path: '/cambiar-password-temporal', method: 'POST' };
        await verifyToken(cambioReq, response(), () => { paso = true; });
        assert.equal(paso, true);
        const cambiada = response();
        await cambiarPasswordTemporal({ user: { id: 4 }, body: { actual: 'temporal123', nueva: 'nuevaSegura123' } }, cambiada);
        assert.equal(cambiada.statusCode, 200); assert.equal(usuario.cambio_password_obligatorio, false);
        const antigua = response(); await verifyToken(req, antigua, () => {}); assert.equal(antigua.statusCode, 401);
        paso = false; await verifyToken({ ...req, header: () => `Bearer ${cambiada.body.token}` }, response(), () => { paso = true; }); assert.equal(paso, true);
    } finally { mock.restoreAll(); }
});
