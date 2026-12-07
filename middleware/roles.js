/**
 * Autorización por rol y por pertenencia a empresa.
 *
 * Debe usarse siempre después de verifyToken, que es quien deja disponible
 * req.user. Las comprobaciones de pertenencia se hacen aquí para que ningún
 * controlador dependa de datos enviados por el cliente.
 */

export const esSuperadministrador = (req) => req.user?.rol === 'superadministrador';

export const esAdministrador = (req) => req.user?.rol === 'administrador';

export const esConductor = (req) => req.user?.rol === 'conductor';

export const esPasajero = (req) => req.user?.rol === 'pasajero';

/** Restringe el acceso a los roles indicados. */
export const requiereRol = (...rolesPermitidos) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Debes iniciar sesión' });
  }

  if (!rolesPermitidos.includes(req.user.rol)) {
    return res.status(403).json({ message: 'No tienes permisos para realizar esta operación' });
  }

  return next();
};

/**
 * Indica si el usuario autenticado puede operar sobre los datos de una
 * empresa. El superadministrador tiene acceso global; el resto solo a la
 * empresa a la que pertenece (RNF-04, RN-06).
 */
export const puedeAccederEmpresa = (req, empresaId) => {
  if (esSuperadministrador(req)) return true;
  if (!req.user?.empresa_id) return false;
  if (empresaId === null || empresaId === undefined) return false;
  return Number(req.user.empresa_id) === Number(empresaId);
};
