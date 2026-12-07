import { Op, fn, col } from 'sequelize';
import { sequelize } from '../db/conexion.js';
import { Empresa, Conductor, Usuario, Viaje, Calificacion } from '../model/index.js';
import { soloDigitos, cedulaValida } from '../utils/validacion-campos.js';

const activos = ['asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso'];
const texto = (valor, max, obligatorio = true) => typeof valor === 'string' && valor.trim().length <= max && (!obligatorio || valor.trim().length > 0);
const limitesMes = (mes) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes || '')) return null;
    const [ano, numero] = mes.split('-').map(Number);
    if (ano < 2000 || ano > 2100) return null;
    return [new Date(Date.UTC(ano, numero - 1, 1)), new Date(Date.UTC(ano, numero, 1))];
};

export async function resumenEmpresa(req, res) {
    try {
        const empresa = await Empresa.findByPk(req.user.empresa_id, { attributes: ['id', 'nombre', 'estado'] });
        if (!empresa) return res.status(404).json({ message: 'Empresa no encontrada' });
        const conductores = await Conductor.findAll({ where: { empresa_id: empresa.id }, attributes: ['id', 'usuario_id', 'numero_unidad', 'placa', 'color', 'identificacion', 'licencia', 'matricula_vehiculo', 'estado_aprobacion', 'estado_operativo'], include: [{ model: Usuario, as: 'usuario', attributes: ['nombres', 'apellidos', 'email', 'telefono', 'estado'] }], order: [['id', 'DESC']] });
        const ids = conductores.map(c => c.id);
        const calificaciones = ids.length ? await Calificacion.findAll({ attributes: ['conductor_id', [fn('AVG', col('puntuacion')), 'promedio'], [fn('COUNT', col('id')), 'cantidad']], where: { conductor_id: { [Op.in]: ids } }, group: ['conductor_id'], raw: true }) : [];
        const mapa = new Map(calificaciones.map(c => [Number(c.conductor_id), { promedio: Number(c.promedio), cantidad: Number(c.cantidad) }]));
        const mes = new Date().toISOString().slice(0, 7);
        const [desde, hasta] = limitesMes(mes);
        const total = await Viaje.sum('precio_acordado', { where: { empresa_id: empresa.id, estado: 'finalizado', fecha_finalizacion: { [Op.gte]: desde, [Op.lt]: hasta } } });
        return res.json({ empresa, mes, valor_servicios_mes: Number(total || 0), conductores: conductores.map(c => ({ ...c.toJSON(), calificacion: mapa.get(Number(c.id)) || null })) });
    } catch (error) { console.error('Error consultando panel de empresa:', error.name); return res.status(500).json({ message: 'No se pudo cargar el panel' }); }
}

export async function editarConductorEmpresa(req, res) {
    const { nombres, apellidos, telefono, placa, color, identificacion, licencia, matricula_vehiculo, numero_unidad } = req.body;
    if (!texto(nombres, 100) || !texto(apellidos, 100, false) || !soloDigitos(telefono) || !texto(placa, 15) || !texto(color, 30) || !cedulaValida(identificacion) || !texto(licencia, 50) || !texto(matricula_vehiculo, 30) || (numero_unidad !== undefined && !texto(numero_unidad, 20))) return res.status(400).json({ message: 'Revisa los campos: la cédula y el teléfono deben tener 10 dígitos.' });
    try {
        const actualizado = await sequelize.transaction(async transaction => {
            const conductor = await Conductor.findOne({ where: { id: req.params.id, empresa_id: req.user.empresa_id }, transaction, lock: transaction.LOCK.UPDATE });
            if (!conductor) return false;
            await Usuario.update({ nombres: nombres.trim(), apellidos: apellidos.trim(), telefono: telefono.trim() }, { where: { id: conductor.usuario_id, rol: 'conductor' }, transaction });
            await conductor.update({ placa: placa.trim(), color: color.trim(), identificacion: identificacion.trim(), licencia: licencia.trim(), matricula_vehiculo: matricula_vehiculo.trim(), ...(numero_unidad !== undefined ? { numero_unidad: numero_unidad.trim() } : {}) }, { transaction });
            return true;
        });
        return actualizado ? res.json({ message: 'Conductor actualizado' }) : res.status(404).json({ message: 'Conductor no encontrado' });
    } catch (error) { if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ message: 'Uno de los datos ya está registrado' }); return res.status(500).json({ message: 'No se pudo actualizar el conductor' }); }
}

export async function cambiarEstadoConductor(req, res) {
    if (typeof req.body.activo !== 'boolean') return res.status(400).json({ message: 'Indica el estado del conductor' });
    try {
        const resultado = await sequelize.transaction(async transaction => {
            const conductor = await Conductor.findOne({ where: { id: req.params.id, empresa_id: req.user.empresa_id }, transaction, lock: transaction.LOCK.UPDATE });
            if (!conductor) return 404;
            if (!req.body.activo) {
                const viaje = await Viaje.findOne({ where: { conductor_id: conductor.id, estado: { [Op.in]: activos } }, transaction, lock: transaction.LOCK.UPDATE });
                if (viaje) return 409;
            }
            await conductor.update({ estado_aprobacion: req.body.activo ? 'aprobado' : 'suspendido', estado_operativo: 'desconectado' }, { transaction });
            return 200;
        });
        if (resultado === 404) return res.status(404).json({ message: 'Conductor no encontrado' });
        if (resultado === 409) return res.status(409).json({ message: 'El conductor tiene un servicio activo. Espera a que lo finalice antes de desactivarlo.' });
        return res.json({ message: req.body.activo ? 'Conductor activado' : 'Conductor desactivado' });
    } catch { return res.status(500).json({ message: 'No se pudo cambiar el estado' }); }
}

export async function reportesEmpresa(req, res) {
    const limites = limitesMes(req.query.mes);
    if (!limites) return res.status(400).json({ message: 'Indica el mes con formato AAAA-MM' });
    try {
        const conductores = await Conductor.findAll({ where: { empresa_id: req.user.empresa_id }, attributes: ['id', 'placa'], include: [{ model: Usuario, as: 'usuario', attributes: ['nombres', 'apellidos'] }] });
        const viajes = await Viaje.findAll({ where: { empresa_id: req.user.empresa_id, estado: 'finalizado', fecha_finalizacion: { [Op.gte]: limites[0], [Op.lt]: limites[1] } }, attributes: ['conductor_id', 'tipo_servicio', 'precio_acordado'], raw: true });
        const reportes = conductores.map(c => {
            const propios = viajes.filter(v => Number(v.conductor_id) === Number(c.id));
            const total = propios.reduce((suma, v) => suma + Math.round(Number(v.precio_acordado || 0) * 100), 0) / 100;
            return { id: c.id, nombre: [c.usuario?.nombres, c.usuario?.apellidos].filter(Boolean).join(' '), placa: c.placa, viajes: propios.filter(v => v.tipo_servicio === 'viaje').length, encomiendas: propios.filter(v => v.tipo_servicio === 'encomienda').length, total };
        });
        return res.json({ mes: req.query.mes, zona_horaria: 'UTC', reportes });
    } catch { return res.status(500).json({ message: 'No se pudieron cargar los reportes' }); }
}
