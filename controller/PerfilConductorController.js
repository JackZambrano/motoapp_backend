import { fn, col } from 'sequelize';
import { Conductor, Empresa, Calificacion } from '../model/index.js';

// Solo información necesaria del conductor autenticado, sin documentos privados.
export async function miPerfilConductor(req, res) {
    try {
        const conductor = await Conductor.findByPk(req.user.conductor_id, {
            attributes: ['id', 'placa', 'color'],
            include: [{ model: Empresa, as: 'empresa', attributes: ['nombre'] }],
        });
        if (!conductor) return res.status(404).json({ message: 'Perfil de conductor no disponible.' });
        const resumen = await Calificacion.findOne({ attributes: [[fn('AVG', col('puntuacion')), 'promedio'], [fn('COUNT', col('id')), 'cantidad']], where: { conductor_id: conductor.id }, raw: true });
        const cantidad = Number(resumen?.cantidad || 0);
        return res.json({
            nombre: [req.usuario.nombres, req.usuario.apellidos].filter(Boolean).join(' ').trim(),
            email: req.usuario.email,
            telefono: req.usuario.telefono,
            placa: conductor.placa,
            color: conductor.color,
            empresa: conductor.empresa?.nombre || null,
            calificacion: cantidad ? { promedio: Number(resumen.promedio), cantidad } : null,
        });
    } catch { return res.status(500).json({ message: 'No se pudo cargar el perfil del conductor.' }); }
}
