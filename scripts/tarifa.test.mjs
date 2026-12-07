import test from 'node:test';
import assert from 'node:assert/strict';
import { tarifaValida } from '../utils/tarifa.js';

test('acepta tarifas desde 0,75 en pasos de 0,25', () => {
    for (const tarifa of [0.75, 1, 1.25, '2.50']) assert.equal(tarifaValida(tarifa), true);
});

test('rechaza valores fuera del mínimo o del paso y valores inválidos', () => {
    for (const tarifa of [0.5, 0.76, 1.001, '', null, true, 'Infinity', '1e3']) {
        assert.equal(tarifaValida(tarifa), false, String(tarifa));
    }
});
