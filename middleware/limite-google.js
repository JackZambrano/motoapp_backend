// Límite local de defensa básica; en despliegue con varias instancias se
// necesita un almacén compartido y configurar el proxy de confianza.
const intentos = new Map();
const ventana = 15 * 60 * 1000;
export const limitarGoogle = (req, res, next) => {
    const ahora = Date.now();
    for (const [ip, registro] of intentos) if (registro.hasta <= ahora) intentos.delete(ip);
    const ip = req.ip;
    let registro = intentos.get(ip);
    if (!registro) {
        if (intentos.size >= 10000) return res.status(503).json({ message: 'Servicio temporalmente ocupado.' });
        registro = { cuenta: 0, hasta: ahora + ventana };
        intentos.set(ip, registro);
    }
    if (++registro.cuenta > 20) return res.status(429).json({ message: 'Demasiados intentos. Espera unos minutos.' });
    return next();
};
