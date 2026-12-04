const { Router } = require('express');
const { packages, findPackage } = require('../data/packages');

const router = Router();

// GET /api/packages -> lista pública de paquetes
router.get('/', (req, res) => {
    res.json({ packages });
});

// GET /api/packages/:id -> detalle de un paquete
router.get('/:id', (req, res) => {
    const pkg = findPackage(req.params.id);
    if (!pkg) {
        return res.status(404).json({ error: 'Paquete no encontrado.' });
    }
    return res.json({ package: pkg });
});

module.exports = router;
