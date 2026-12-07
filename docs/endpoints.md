# API REST · Endpoints y permisos

Base: `http://localhost:3000/api`

## Autenticación

Salvo `POST /usuarios/Register` y `POST /usuarios/login`, **todas** las rutas exigen:

```
Authorization: Bearer <token>
```

El token se obtiene en el login (o en el registro) y expira según `JWT_EXPIRES_IN` (8 h por defecto).

En cada petición el backend recarga el usuario desde la base de datos, por lo que una cuenta suspendida o un conductor no aprobado pierde el acceso aunque su token siga vigente.

### Códigos de error de autenticación

| Código | Situación |
|---|---|
| 401 | Falta el token, está mal firmado o expiró |
| 403 | El rol no permite la operación, la cuenta está suspendida, la empresa está suspendida o no eres dueño del recurso |

## Usuarios

| Método | Ruta | Acceso | Notas |
|---|---|---|---|
| POST | `/usuarios/Register` | Público | Registra un pasajero. Devuelve `token` y `usuario`. |
| POST | `/usuarios/login` | Público | Devuelve `token` y `usuario`. |
| POST | `/usuarios/crear-conductor` | Administrador | La empresa se toma **del token**; se ignora cualquier `empresa_id` del cuerpo. |

## Solicitudes (viajes y encomiendas)

| Método | Ruta | Acceso | Notas |
|---|---|---|---|
| POST | `/solicitudes/crear` | Pasajero | El pasajero se resuelve desde el token. Vigencia de 5 minutos. |
| GET | `/solicitudes/pendientes` | Conductor | Solo solicitudes vigentes. |
| POST | `/solicitudes/aceptar-oferta` | Pasajero dueño | Rechaza ofertas de viajes ajenos. |
| POST | `/solicitudes/actualizar-estado` | Conductor asignado | Cuerpo: `id_solicitud`, `nuevo_estado`. |
| POST | `/solicitudes/:id/recogida` | Conductor asignado | Registra recogida y comienza la encomienda después de la llegada. |
| POST | `/solicitudes/:id/entrega` | Conductor asignado | Registra la entrega manual y finaliza el servicio. |
| GET | `/solicitudes/activo/:conductor_id` | Conductor dueño | `conductor_id` es el **id de usuario**. |
| GET | `/solicitudes/historial/:conductor_id` | Conductor dueño | Solo servicios finalizados. |
| GET | `/solicitudes/historial-pasajero` | Pasajero | Sus servicios finalizados y su calificación, si existe. |
| POST | `/solicitudes/:id/calificacion` | Pasajero dueño | Puntuación entera de 1 a 5 y comentario opcional; una por servicio finalizado. |
| GET | `/solicitudes/:id` | Pasajero dueño · conductor asignado · administrador de la empresa · superadministrador | — |

## Ofertas y contraofertas

| Método | Ruta | Acceso | Notas |
|---|---|---|---|
| POST | `/ofertas/crear` | Conductor | El conductor se resuelve desde el token; `conductor_id` del cuerpo se ignora. |
| POST | `/ofertas/contraofertar` | Pasajero dueño | Recibe `id_oferta` y `precio`; responde a la primera contraoferta pendiente del conductor. |
| POST | `/ofertas/aceptar-contraoferta` | Conductor correspondiente | Recibe `id_oferta`; acepta la propuesta pendiente del pasajero y asigna el servicio. |
| POST | `/ofertas/rechazar` | Receptor de la oferta | Recibe `id_oferta`; cierra esa negociación sin afectar a otros conductores. |
| GET | `/ofertas/viaje/:id_solicitud` | Pasajero dueño · conductor participante · administrador de la empresa · superadministrador | El conductor solo ve sus propias ofertas. |

## Destinos guardados

Todas las rutas requieren el rol pasajero y operan exclusivamente sobre sus propios destinos. Para crear y editar se envían `nombre`, `direccion`, `latitud` y `longitud`.

| Método | Ruta | Operación |
|---|---|---|
| GET | `/destinos` | Lista privada |
| POST | `/destinos` | Crear |
| GET | `/destinos/:id` | Consultar |
| PUT | `/destinos/:id` | Editar |
| DELETE | `/destinos/:id` | Eliminar |

Las coordenadas se validan geográficamente por rango; aún está pendiente la validación de cobertura específica de Tosagua.

## Aislamiento entre empresas

- El administrador solo opera sobre la empresa a la que está vinculado (`empresas.administrador_id`).
- El superadministrador tiene acceso global.
- Una cuenta solo puede administrar una empresa (restricción `UNIQUE` en `empresas.administrador_id`).

## Pruebas de permisos

```bash
cd Backend
npm run test:permisos
```

Requiere el backend en ejecución (`npm run dev`) y la base de datos migrada. El script crea datos temporales y los elimina al terminar.

### Caducidad y pruebas de negociación

El servidor revisa solicitudes vencidas al arrancar y cada cinco segundos. Las operaciones de oferta y asignación comprueban también la fecha directamente, por lo que no pueden aceptarse después de su vencimiento aunque el proceso periódico aún no haya actualizado su estado. Si el servidor está detenido, el estado se actualiza al reiniciar.

`npm run test:negociacion` requiere `API_URL` y `DB_DATABASE` apuntando al mismo servidor y a una base de pruebas cuyo nombre empiece por `app_validacion_`. El script crea datos y los conserva en esa base; no debe ejecutarse contra datos de trabajo.

`npm run test:encomiendas` utiliza las mismas variables y condiciones; también conserva sus datos en la base de validación.
