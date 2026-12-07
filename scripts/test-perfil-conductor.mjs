import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Conductor, Calificacion } from '../model/index.js';
import { miPerfilConductor } from '../controller/PerfilConductorController.js';

test('el perfil usa el conductor autenticado y devuelve solo datos necesarios', async () => {
    mock.method(Conductor, 'findByPk', async () => ({ id: 7, placa: 'ABC', color: 'Azul', empresa: { nombre: 'Empresa' }, licencia: 'privada' }));
    mock.method(Calificacion, 'findOne', async () => ({ promedio: '4.5', cantidad: '2' }));
    const res = { status(n) { this.statusCode = n; return this; }, json(body) { this.body = body; return this; } };
    try {
        await miPerfilConductor({ user: { conductor_id: 7 }, usuario: { nombres: 'Ana', apellidos: 'Pérez', email: 'a@example.test', telefono: '123' } }, res);
        assert.equal(Conductor.findByPk.mock.calls[0].arguments[0], 7);
        assert.deepEqual(res.body.calificacion, { promedio: 4.5, cantidad: 2 });
        assert.equal(res.body.licencia, undefined);
        assert.equal(res.body.empresa, 'Empresa');
    } finally { mock.restoreAll(); }
});
