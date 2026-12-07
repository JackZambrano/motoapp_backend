export const soloDigitos = valor => typeof valor === 'string' && /^[0-9]{10}$/.test(valor);
export const cedulaValida = valor => typeof valor === 'string' && /^[0-9]{10}$/.test(valor);
export const rucValido = valor => typeof valor === 'string' && /^[0-9]{13}$/.test(valor);
export const correoValido = valor => typeof valor === 'string' && valor.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
export const textoValido = (valor, maximo, requerido = true) => typeof valor === 'string' && valor.trim().length <= maximo && (!requerido || valor.trim().length > 0);
