// Carga la app de Express con Firebase simulado (sin red ni credenciales).
process.env.NODE_ENV = 'test';

const path = require('path');
const fake = require('./fake-firebase');

const firebasePath = path.resolve(__dirname, '../../src/firebase.js');
require.cache[firebasePath] = {
    id: firebasePath, filename: firebasePath, loaded: true, exports: { auth: fake.auth, db: fake.db }
};

const app = require('../../src/app');

// Fecha relativa a hoy en Lima, formato YYYY-MM-DD.
const limaDate = (offsetDays = 0) => {
    const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
    return d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
};

module.exports = { app, fake, limaDate };
