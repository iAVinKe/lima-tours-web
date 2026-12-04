const { Router } = require('express');
const { db } = require('../firebase');
const { requireAuth } = require('../middleware/auth');
const { findPackage } = require('../data/packages');

const router = Router();
const reservations = db.collection('reservations');

// Todas las rutas de reservas requieren usuario autenticado.
router.use(requireAuth);

// Fecha de hoy en Lima, formato YYYY-MM-DD.
const todayInLima = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

// GET /api/reservations -> reservas del usuario autenticado (más recientes primero)
router.get('/', async (req, res) => {
    const snapshot = await reservations.where('userId', '==', req.user.uid).get();
    const list = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    res.json({ reservations: list });
});

// POST /api/reservations -> crea una reserva
// Body: { packageId, date: "YYYY-MM-DD", numberOfPeople }
router.post('/', async (req, res) => {
    const { packageId, date } = req.body || {};
    const numberOfPeople = Number(req.body?.numberOfPeople);

    const pkg = findPackage(packageId);
    if (!pkg) {
        return res.status(400).json({ error: 'El paquete seleccionado no existe.' });
    }
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
        return res.status(400).json({ error: 'La fecha no es válida (formato AAAA-MM-DD).' });
    }
    if (date < todayInLima()) {
        return res.status(400).json({ error: 'La fecha de la reserva no puede ser pasada.' });
    }
    if (!Number.isInteger(numberOfPeople) || numberOfPeople < 1 || numberOfPeople > pkg.maxCapacity) {
        return res.status(400).json({
            error: `La cantidad de pasajeros debe estar entre 1 y ${pkg.maxCapacity} para este paquete.`
        });
    }

    // El precio lo calcula el servidor: el cliente no puede alterarlo.
    const reservation = {
        userId: req.user.uid,
        userEmail: req.user.email || null,
        packageId: pkg.id,
        packageName: pkg.title,
        date,
        numberOfPeople,
        pricePerPerson: pkg.price,
        totalPrice: pkg.price * numberOfPeople,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        updatedAt: null
    };

    const docRef = await reservations.add(reservation);
    return res.status(201).json({ reservation: { id: docRef.id, ...reservation } });
});

// PATCH /api/reservations/:id/cancel -> cancela una reserva propia
router.patch('/:id/cancel', async (req, res) => {
    const docRef = reservations.doc(req.params.id);
    const snapshot = await docRef.get();

    if (!snapshot.exists) {
        return res.status(404).json({ error: 'Reserva no encontrada.' });
    }
    const data = snapshot.data();
    if (data.userId !== req.user.uid) {
        return res.status(403).json({ error: 'No puedes modificar una reserva de otro usuario.' });
    }
    if (data.status === 'cancelled') {
        return res.status(409).json({ error: 'La reserva ya estaba cancelada.' });
    }

    const changes = { status: 'cancelled', updatedAt: new Date().toISOString() };
    await docRef.update(changes);
    return res.json({ reservation: { id: snapshot.id, ...data, ...changes } });
});

module.exports = router;
