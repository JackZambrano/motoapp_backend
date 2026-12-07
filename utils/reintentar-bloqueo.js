const erroresTemporales = new Set(['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT']);

// Solo para operaciones idempotentes: una transacción completa debe reiniciarse
// desde fuera, nunca reintentarse parcialmente.
export async function reintentarBloqueo(operacion, { intentos = 3, esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}) {
    for (let intento = 1; intento <= intentos; intento++) {
        try { return await operacion(); }
        catch (error) {
            const codigo = error?.original?.code || error?.parent?.code || error?.code;
            if (!erroresTemporales.has(codigo) || intento === intentos) throw error;
            await esperar(100 * intento);
        }
    }
}
