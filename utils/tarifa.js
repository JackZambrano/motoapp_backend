// Se trabaja en centavos para evitar errores de precisión de punto flotante.
export const tarifaValida = (valor) => {
    if (typeof valor !== 'number' && typeof valor !== 'string') return false;
    if (typeof valor === 'string' && !/^\d+(?:\.\d{1,2})?$/.test(valor.trim())) return false;
    const numero = Number(valor);
    const centavos = Math.round(numero * 100);
    return Number.isFinite(numero) && Math.abs(numero * 100 - centavos) < 1e-7
        && centavos >= 75 && centavos % 25 === 0;
};
