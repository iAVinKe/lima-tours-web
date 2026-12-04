const { auth } = require('../firebase');

// Verifica el ID token de Firebase enviado en "Authorization: Bearer <token>".
// Si es válido, deja los datos del usuario en req.user.
const requireAuth = async (req, res, next) => {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Debes iniciar sesión (falta el token).' });
    }

    try {
        const decoded = await auth.verifyIdToken(token);
        req.user = { uid: decoded.uid, email: decoded.email };
        return next();
    } catch (error) {
        return res.status(401).json({ error: 'Sesión inválida o expirada. Vuelve a iniciar sesión.' });
    }
};

module.exports = { requireAuth };
