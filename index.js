import express from 'express';
import cors from 'cors';
import { sequelize } from './db/conexion.js';
import './model/index.js';
import { PORT, TOKEN_KEY } from './config/config.js';
import { RegisterRouter } from './router/UserRouter.js';
import { RequestsRouter } from './router/RequestsRouter.js';
import { OfertRouter } from './router/OfertRouter.js';
import { DestinoRouter } from './router/DestinoRouter.js';
import { iniciarCaducidad } from './services/caducidad.js';
import { PanelEmpresaRouter } from './router/PanelEmpresaRouter.js';
import { SuperAdminRouter } from './router/SuperAdminRouter.js';

const app = express();
const port = PORT || 3000;

if (!TOKEN_KEY) {
    console.error('Falta TOKEN_KEY en el archivo .env: no se pueden firmar los tokens de sesión.');
    process.exit(1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.use('/api/usuarios', RegisterRouter);
app.use('/api/solicitudes', RequestsRouter);
app.use('/api/ofertas', OfertRouter);
app.use('/api/destinos', DestinoRouter);
app.use('/api/panel-empresa', PanelEmpresaRouter);
app.use('/api/superadmin', SuperAdminRouter);

const main = async () => {
    try {
        await sequelize.authenticate();
        console.log('Connection has been established successfully.');
        iniciarCaducidad();

        app.listen(port, () => {
            console.log(`Servidor corriendo en el puerto ${port}`);
        });
    } catch (error) {
        await sequelize.close();
        console.error(`Error ${error}`);
        process.exitCode = 1;
    }
};

main();
