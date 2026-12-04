// Verifica que las reglas de Firestore bloqueen el acceso directo desde clientes.
// Hace una lectura y un intento de escritura a Firestore SIN pasar por la API,
// usando la configuración pública de la app web (archivo .env de la raíz).
// Resultado esperado: HTTP 403 PERMISSION_DENIED en ambos casos.
//
// Uso (desde server/):  node scripts/verificar-reglas.js
const fs = require('fs');
const path = require('path');

const envPath = path.resolve(__dirname, '../../.env');
const env = Object.fromEntries(
    fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
        .filter((line) => line.includes('='))
        .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).trim()])
);

const projectId = env.REACT_APP_FIREBASE_PROJECT_ID;
const apiKey = env.REACT_APP_FIREBASE_API_KEY;
const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/reservations?key=${apiKey}`;

const report = async (label, response) => {
    const body = await response.json();
    console.log(label);
    console.log('HTTP', response.status, '|', body.error?.status || 'OK', '|', body.error?.message || 'acceso permitido');
    return response.status === 403;
};

(async () => {
    const readBlocked = await report('GET directo a Firestore /reservations (sin pasar por la API)', await fetch(url));
    const writeBlocked = await report('POST directo a Firestore /reservations (intento de escritura)', await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { status: { stringValue: 'prueba' } } })
    }));
    const ok = readBlocked && writeBlocked;
    console.log(ok ? 'RESULTADO: acceso directo bloqueado correctamente' : 'RESULTADO: ¡las reglas permiten acceso directo!');
    process.exit(ok ? 0 : 1);
})();
