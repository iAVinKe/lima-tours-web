// Inicializa Firebase Admin SDK con la cuenta de servicio.
// La ruta del archivo .json se toma de GOOGLE_APPLICATION_CREDENTIALS (ver server/.env).
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error(
        'Falta GOOGLE_APPLICATION_CREDENTIALS en server/.env (ruta al .json de la cuenta de servicio).'
    );
}

const app = initializeApp({ credential: applicationDefault() });

const auth = getAuth(app);
const db = getFirestore(app);

module.exports = { auth, db };
