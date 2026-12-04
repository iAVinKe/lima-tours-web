const express = require('express');
const cors = require('cors');

const packagesRouter = require('./routes/packages');
const reservationsRouter = require('./routes/reservations');
const usersRouter = require('./routes/users');

const app = express();

// Orígenes permitidos (frontend). Varios separados por coma.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '10kb' }));

// Registro simple de peticiones en consola (se omite durante las pruebas).
app.use((req, res, next) => {
    if (process.env.NODE_ENV === 'test') return next();
    const start = Date.now();
    res.on('finish', () => {
        console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`);
    });
    next();
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'lima-tours-api', time: new Date().toISOString() });
});

app.use('/api/packages', packagesRouter);
app.use('/api/reservations', reservationsRouter);
app.use('/api/users', usersRouter);

// Ruta no encontrada.
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada.' });
});

// Manejo centralizado de errores (Express 5 captura también errores async).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido.' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
});

module.exports = app;
