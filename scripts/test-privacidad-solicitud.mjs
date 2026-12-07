import assert from 'node:assert/strict';
import { serializarSolicitudDisponible, serializarViaje } from '../utils/serializers.js';

const viaje = {
    id: 1, tipo_servicio: 'encomienda', precio_inicial: '2.00',
    origen: 'Centro', destino: 'Mercado', estado: 'pendiente',
    pasajero_id: 42, clave_solicitud: 'privada',
    pasajero: { usuario: { nombres: 'Ana', telefono: '0999999999' } },
    encomienda: { descripcion: 'Caja', destinatario: 'Luis', contacto_destinatario: '0888888888' },
};
assert.deepEqual(serializarSolicitudDisponible(viaje), {
    id: 1, tipo: 'encomienda', precio: '2.00', origen: 'Centro', destino: 'Mercado', descripcion_paquete: 'Caja',
});
assert.equal(serializarViaje(viaje).cliente.Phone, '0999999999');
assert.equal(serializarViaje(viaje).encomienda.contacto_destinatario, '0888888888');
assert.equal(serializarSolicitudDisponible({ toJSON: () => viaje }).descripcion_paquete, 'Caja');
console.log('Privacidad de solicitudes: pruebas correctas');
