const { Router } = require('express');
const { db } = require('../firebase');
const { requireAuth } = require('../middleware/auth');

const router = Router();
const users = db.collection('users');

router.use(requireAuth);

// GET /api/users/me -> perfil del usuario autenticado
router.get('/me', async (req, res) => {
    const snapshot = await users.doc(req.user.uid).get();
    if (!snapshot.exists) {
        return res.status(404).json({ error: 'Perfil no encontrado.' });
    }
    return res.json({ profile: { id: snapshot.id, ...snapshot.data() } });
});

// POST /api/users/me -> crea el perfil tras el registro
// Body: { name, apellido, dni }
router.post('/me', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const apellido = String(req.body?.apellido || '').trim();
    const dni = String(req.body?.dni || '').trim();

    if (!name || !apellido) {
        return res.status(400).json({ error: 'Nombre y apellido son obligatorios.' });
    }
    if (!/^\d{8}$/.test(dni)) {
        return res.status(400).json({ error: 'El DNI debe tener 8 dígitos numéricos.' });
    }

    const docRef = users.doc(req.user.uid);
    if ((await docRef.get()).exists) {
        return res.status(409).json({ error: 'El perfil ya existe.' });
    }

    const profile = {
        userId: req.user.uid,
        email: req.user.email || null,
        name,
        apellido,
        dni,
        fullName: `${name} ${apellido}`,
        createdAt: new Date().toISOString()
    };
    await docRef.set(profile);
    return res.status(201).json({ profile: { id: req.user.uid, ...profile } });
});

module.exports = router;
