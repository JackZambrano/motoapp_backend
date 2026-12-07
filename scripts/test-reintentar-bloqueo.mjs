import assert from 'node:assert/strict';
import { reintentarBloqueo } from '../utils/reintentar-bloqueo.js';

const sinEspera = async () => {};
let llamadas = 0;
const resultado = await reintentarBloqueo(async () => {
    llamadas++;
    if (llamadas < 3) throw { original: { code: 'ER_LOCK_DEADLOCK' } };
    return 'ok';
}, { esperar: sinEspera });
assert.equal(resultado, 'ok');
assert.equal(llamadas, 3);

llamadas = 0;
await assert.rejects(reintentarBloqueo(async () => { llamadas++; throw new Error('Error diferente'); }, { esperar: sinEspera }), /Error diferente/);
assert.equal(llamadas, 1);

llamadas = 0;
await assert.rejects(reintentarBloqueo(async () => { llamadas++; throw Object.assign(new Error('Bloqueado'), { code: 'ER_LOCK_WAIT_TIMEOUT' }); }, { esperar: sinEspera }), /Bloqueado/);
assert.equal(llamadas, 3);
console.log('Reintentos: recuperación, límite y errores no temporales verificados.');
