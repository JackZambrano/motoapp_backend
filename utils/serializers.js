/**
 * Serializadores de compatibilidad.
 *
 * El frontend actual (prototipo) consume nombres de campo anteriores a la
 * migración (tipo, precio, cliente, precio_oferta, etc.). Estos helpers
 * mantienen esos campos mientras se actualizan las pantallas en las fases
 * de aplicación móvil. El estado real de la base se expone en `estado_real`.
 */

export const nombreCompleto = (usuario) =>
    [usuario?.nombres, usuario?.apellidos].filter(Boolean).join(' ').trim();

const ESTADOS_LEGACY = {
    asignado: 'aceptado',
    conductor_en_camino: 'aceptado',
    conductor_en_punto: 'llegado',
};

export const serializarViaje = (viaje) => {
    if (!viaje) return viaje;

    const data = typeof viaje.toJSON === 'function' ? viaje.toJSON() : viaje;
    const pasajeroUsuario = data.pasajero?.usuario;
    const conductorUsuario = data.conductor?.usuario;
    const estadoReal = data.estado;

    return {
        ...data,
        estado_real: estadoReal,
        estado: ESTADOS_LEGACY[estadoReal] ?? estadoReal,
        tipo: data.tipo_servicio,
        precio: data.precio_acordado ?? data.precio_inicial,
        descripcion_paquete: data.encomienda?.descripcion ?? null,
        cliente: pasajeroUsuario
            ? { Usuario: nombreCompleto(pasajeroUsuario), Phone: pasajeroUsuario.telefono }
            : null,
        conductor_info: conductorUsuario
            ? {
                Usuario: nombreCompleto(conductorUsuario),
                Phone: conductorUsuario.telefono,
                numero_unidad: data.conductor?.numero_unidad ?? null,
                empresa: data.conductor?.empresa?.nombre ?? null,
                placa: data.conductor?.placa,
                color: data.conductor?.color,
            }
            : null,
    };
};

// Vista mínima para solicitudes aún no asignadas. No copiar el objeto completo:
// nuevas columnas o asociaciones podrían contener datos personales.
export const serializarSolicitudDisponible = (viaje) => {
    const data = typeof viaje.toJSON === 'function' ? viaje.toJSON() : viaje;
    return {
        id: data.id,
        tipo: data.tipo_servicio,
        precio: data.precio_inicial,
        origen: data.origen,
        destino: data.destino,
        descripcion_paquete: data.encomienda?.descripcion ?? null,
    };
};

export const serializarOferta = (oferta, calificacion = null) => {
    if (!oferta) return oferta;

    const data = typeof oferta.toJSON === 'function' ? oferta.toJSON() : oferta;
    const usuario = data.conductor?.usuario;

    return {
        ...data,
        solicitud_id: data.viaje_id,
        precio_oferta: data.precio,
        calificacion_conductor: calificacion,
        conductor: usuario
            ? { Usuario: nombreCompleto(usuario), Phone: usuario.telefono, numero_unidad: data.conductor?.numero_unidad ?? null }
            : data.conductor,
    };
};
