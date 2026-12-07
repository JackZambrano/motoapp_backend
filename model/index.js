import Usuario from './UsuarioModel.js';
import Empresa from './EmpresaModel.js';
import Pasajero from './PasajeroModel.js';
import Conductor from './ConductorModel.js';
import DestinoGuardado from './DestinoGuardadoModel.js';
import Viaje from './ViajeModel.js';
import Encomienda from './EncomiendaModel.js';
import Oferta from './OfertaModel.js';
import Ubicacion from './UbicacionModel.js';
import Calificacion from './CalificacionModel.js';
import Notificacion from './NotificacionModel.js';

// --- Empresa y conductores ---
Empresa.hasMany(Conductor, { foreignKey: 'empresa_id', as: 'conductores' });
Conductor.belongsTo(Empresa, { foreignKey: 'empresa_id', as: 'empresa' });

// --- Empresa y su único administrador (RN-67) ---
Empresa.belongsTo(Usuario, { foreignKey: 'administrador_id', as: 'administrador' });
Usuario.hasOne(Empresa, { foreignKey: 'administrador_id', as: 'empresa_administrada' });

// --- Usuario y perfiles ---
Usuario.hasOne(Pasajero, { foreignKey: 'usuario_id', as: 'pasajero' });
Pasajero.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

Usuario.hasOne(Conductor, { foreignKey: 'usuario_id', as: 'conductor' });
Conductor.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

// --- Destinos guardados ---
Pasajero.hasMany(DestinoGuardado, { foreignKey: 'pasajero_id', as: 'destinos' });
DestinoGuardado.belongsTo(Pasajero, { foreignKey: 'pasajero_id', as: 'pasajero' });

// --- Viajes ---
Pasajero.hasMany(Viaje, { foreignKey: 'pasajero_id', as: 'viajes' });
Viaje.belongsTo(Pasajero, { foreignKey: 'pasajero_id', as: 'pasajero' });

Conductor.hasMany(Viaje, { foreignKey: 'conductor_id', as: 'viajes' });
Viaje.belongsTo(Conductor, { foreignKey: 'conductor_id', as: 'conductor' });

Empresa.hasMany(Viaje, { foreignKey: 'empresa_id', as: 'viajes' });
Viaje.belongsTo(Empresa, { foreignKey: 'empresa_id', as: 'empresa' });

// --- Encomiendas ---
Viaje.hasOne(Encomienda, { foreignKey: 'viaje_id', as: 'encomienda' });
Encomienda.belongsTo(Viaje, { foreignKey: 'viaje_id', as: 'viaje' });

// --- Ofertas y contraofertas ---
Viaje.hasMany(Oferta, { foreignKey: 'viaje_id', as: 'ofertas' });
Oferta.belongsTo(Viaje, { foreignKey: 'viaje_id', as: 'viaje' });

Conductor.hasMany(Oferta, { foreignKey: 'conductor_id', as: 'ofertas' });
Oferta.belongsTo(Conductor, { foreignKey: 'conductor_id', as: 'conductor' });

Usuario.hasMany(Oferta, { foreignKey: 'usuario_id', as: 'ofertas_realizadas' });
Oferta.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'emisor' });

// --- Ubicaciones GPS ---
Conductor.hasMany(Ubicacion, { foreignKey: 'conductor_id', as: 'ubicaciones' });
Ubicacion.belongsTo(Conductor, { foreignKey: 'conductor_id', as: 'conductor' });

Viaje.hasMany(Ubicacion, { foreignKey: 'viaje_id', as: 'ubicaciones' });
Ubicacion.belongsTo(Viaje, { foreignKey: 'viaje_id', as: 'viaje' });

// --- Calificaciones ---
Viaje.hasOne(Calificacion, { foreignKey: 'viaje_id', as: 'calificacion' });
Calificacion.belongsTo(Viaje, { foreignKey: 'viaje_id', as: 'viaje' });

Pasajero.hasMany(Calificacion, { foreignKey: 'pasajero_id', as: 'calificaciones' });
Calificacion.belongsTo(Pasajero, { foreignKey: 'pasajero_id', as: 'pasajero' });

Conductor.hasMany(Calificacion, { foreignKey: 'conductor_id', as: 'calificaciones' });
Calificacion.belongsTo(Conductor, { foreignKey: 'conductor_id', as: 'conductor' });

// --- Notificaciones ---
Usuario.hasMany(Notificacion, { foreignKey: 'usuario_id', as: 'notificaciones' });
Notificacion.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

export {
    Usuario,
    Empresa,
    Pasajero,
    Conductor,
    DestinoGuardado,
    Viaje,
    Encomienda,
    Oferta,
    Ubicacion,
    Calificacion,
    Notificacion,
};
