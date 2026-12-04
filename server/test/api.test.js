// Pruebas de integración de la API de Lima Tours.
// Ejecutar con: npm test  (desde la carpeta server/)
const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fake, limaDate } = require('./helpers/setup');

const ANA = 'Bearer token-ana';
const LUIS = 'Bearer token-luis';

beforeEach(() => fake.reset());

describe('Servicio y catálogo', () => {
    test('CP-01 GET /api/health responde 200 con estado ok', async () => {
        const res = await request(app).get('/api/health');
        assert.equal(res.status, 200);
        assert.equal(res.body.status, 'ok');
    });

    test('CP-02 GET /api/packages lista los 3 paquetes con precio', async () => {
        const res = await request(app).get('/api/packages');
        assert.equal(res.status, 200);
        assert.deepEqual(res.body.packages.map((p) => p.id), ['cultural', 'nocturnal', 'luxury']);
        assert.ok(res.body.packages.every((p) => p.price > 0));
    });

    test('CP-03 GET /api/packages/:id inexistente responde 404', async () => {
        const res = await request(app).get('/api/packages/no-existe');
        assert.equal(res.status, 404);
    });
});

describe('Autenticación', () => {
    test('CP-04 sin token la API rechaza con 401', async () => {
        const res = await request(app).get('/api/reservations');
        assert.equal(res.status, 401);
    });

    test('CP-05 con token inválido la API rechaza con 401', async () => {
        const res = await request(app).get('/api/reservations').set('Authorization', 'Bearer token-falso');
        assert.equal(res.status, 401);
    });
});

describe('Crear reserva', () => {
    test('CP-06 reserva válida: 201 y el precio lo calcula el servidor', async () => {
        const res = await request(app)
            .post('/api/reservations')
            .set('Authorization', ANA)
            // El cliente intenta enviar un precio falso: debe ignorarse.
            .send({ packageId: 'nocturnal', date: limaDate(10), numberOfPeople: 2, totalPrice: 1, userId: 'otro' });
        assert.equal(res.status, 201);
        assert.equal(res.body.reservation.totalPrice, 1230);
        assert.equal(res.body.reservation.pricePerPerson, 615);
        assert.equal(res.body.reservation.userId, 'uid-ana');
        assert.equal(res.body.reservation.status, 'confirmed');
    });

    test('CP-07 más pasajeros que la capacidad del paquete: 400', async () => {
        const res = await request(app)
            .post('/api/reservations').set('Authorization', ANA)
            .send({ packageId: 'cultural', date: limaDate(10), numberOfPeople: 5 });
        assert.equal(res.status, 400);
        assert.match(res.body.error, /entre 1 y 4/);
    });

    test('CP-08 fecha pasada: 400', async () => {
        const res = await request(app)
            .post('/api/reservations').set('Authorization', ANA)
            .send({ packageId: 'cultural', date: limaDate(-1), numberOfPeople: 1 });
        assert.equal(res.status, 400);
    });

    test('CP-09 fecha inexistente (31 de febrero): 400', async () => {
        const year = new Date().getFullYear() + 1;
        const res = await request(app)
            .post('/api/reservations').set('Authorization', ANA)
            .send({ packageId: 'cultural', date: `${year}-02-31`, numberOfPeople: 1 });
        assert.equal(res.status, 400);
    });

    test('CP-10 paquete inexistente: 400', async () => {
        const res = await request(app)
            .post('/api/reservations').set('Authorization', ANA)
            .send({ packageId: 'falso', date: limaDate(10), numberOfPeople: 1 });
        assert.equal(res.status, 400);
    });

    test('CP-11 cuerpo que no es JSON válido: 400', async () => {
        const res = await request(app)
            .post('/api/reservations').set('Authorization', ANA)
            .set('Content-Type', 'application/json').send('{"packageId": ');
        assert.equal(res.status, 400);
    });
});

describe('Listar y cancelar reservas', () => {
    const seed = () => fake.reset({
        reservations: {
            'r-ana': { userId: 'uid-ana', packageId: 'cultural', status: 'confirmed', createdAt: '2026-12-01T10:00:00.000Z' },
            'r-ana-2': { userId: 'uid-ana', packageId: 'luxury', status: 'confirmed', createdAt: '2026-12-02T10:00:00.000Z' },
            'r-luis': { userId: 'uid-luis', packageId: 'nocturnal', status: 'confirmed', createdAt: '2026-12-01T12:00:00.000Z' }
        }
    });

    test('CP-12 cada usuario solo ve sus reservas (más recientes primero)', async () => {
        seed();
        const res = await request(app).get('/api/reservations').set('Authorization', ANA);
        assert.equal(res.status, 200);
        assert.deepEqual(res.body.reservations.map((r) => r.id), ['r-ana-2', 'r-ana']);
    });

    test('CP-13 cancelar una reserva propia: 200 y estado cancelled', async () => {
        seed();
        const res = await request(app).patch('/api/reservations/r-ana/cancel').set('Authorization', ANA);
        assert.equal(res.status, 200);
        assert.equal(res.body.reservation.status, 'cancelled');
        assert.equal(fake.dump().reservations['r-ana'].status, 'cancelled');
    });

    test('CP-14 cancelar la reserva de otro usuario: 403 y no cambia', async () => {
        seed();
        const res = await request(app).patch('/api/reservations/r-luis/cancel').set('Authorization', ANA);
        assert.equal(res.status, 403);
        assert.equal(fake.dump().reservations['r-luis'].status, 'confirmed');
    });

    test('CP-15 cancelar una reserva ya cancelada: 409', async () => {
        seed();
        await request(app).patch('/api/reservations/r-ana/cancel').set('Authorization', ANA);
        const res = await request(app).patch('/api/reservations/r-ana/cancel').set('Authorization', ANA);
        assert.equal(res.status, 409);
    });

    test('CP-16 cancelar una reserva inexistente: 404', async () => {
        seed();
        const res = await request(app).patch('/api/reservations/no-existe/cancel').set('Authorization', LUIS);
        assert.equal(res.status, 404);
    });

    test('CP-17 ID de reserva con caracteres no válidos (%2F): 404, no error 500', async () => {
        seed();
        const res = await request(app).patch('/api/reservations/a%2Fb/cancel').set('Authorization', ANA);
        assert.equal(res.status, 404);
    });
});

describe('Perfil de usuario', () => {
    test('CP-18 crear perfil con DNI de 8 dígitos: 201', async () => {
        const res = await request(app).post('/api/users/me').set('Authorization', ANA)
            .send({ name: 'Ana', apellido: 'Pérez', dni: '12345678' });
        assert.equal(res.status, 201);
        assert.equal(res.body.profile.email, 'ana@test.com');
    });

    test('CP-19 DNI inválido: 400', async () => {
        const res = await request(app).post('/api/users/me').set('Authorization', ANA)
            .send({ name: 'Ana', apellido: 'Pérez', dni: '123' });
        assert.equal(res.status, 400);
    });

    test('CP-20 perfil duplicado: 409', async () => {
        const body = { name: 'Ana', apellido: 'Pérez', dni: '12345678' };
        await request(app).post('/api/users/me').set('Authorization', ANA).send(body);
        const res = await request(app).post('/api/users/me').set('Authorization', ANA).send(body);
        assert.equal(res.status, 409);
    });
});
