// Pruebas unitarias del cliente de la API (src/services/api.js).
// Ejecutar con: npm test
import { createReservation, getUserReservations, cancelReservation } from './api';
import { auth } from '../firebase/config';

jest.mock('../firebase/config', () => ({ auth: { currentUser: null } }));

const okResponse = (body, status = 200) => Promise.resolve({
    ok: status < 400, status, json: () => Promise.resolve(body)
});

beforeEach(() => {
    auth.currentUser = { getIdToken: jest.fn().mockResolvedValue('token-de-prueba') };
    global.fetch = jest.fn();
});

test('UT-01 envía el token del usuario en la cabecera Authorization', async () => {
    fetch.mockReturnValue(okResponse({ reservations: [] }));

    const result = await getUserReservations();

    expect(result).toEqual({ success: true, reservations: [] });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('http://localhost:4000/api/reservations');
    expect(options.headers.Authorization).toBe('Bearer token-de-prueba');
});

test('UT-02 crea la reserva enviando solo paquete, fecha y pasajeros', async () => {
    fetch.mockReturnValue(okResponse({ reservation: { id: 'r1' } }, 201));

    await createReservation({ packageId: 'cultural', date: '2027-01-15', numberOfPeople: 2 });

    const [, options] = fetch.mock.calls[0];
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ packageId: 'cultural', date: '2027-01-15', numberOfPeople: 2 });
});

test('UT-03 devuelve el mensaje de error de la API cuando la respuesta falla', async () => {
    fetch.mockReturnValue(okResponse({ error: 'La fecha de la reserva no puede ser pasada.' }, 400));

    const result = await createReservation({ packageId: 'cultural', date: '2020-01-01', numberOfPeople: 1 });

    expect(result).toEqual({ success: false, error: 'La fecha de la reserva no puede ser pasada.' });
});

test('UT-04 muestra un mensaje claro si la API no está en ejecución', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await cancelReservation('r1');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/No se pudo conectar con el servidor/);
});

test('UT-05 sin sesión iniciada no llama a la API', async () => {
    auth.currentUser = null;

    const result = await getUserReservations();

    expect(result).toEqual({ success: false, error: 'Debes iniciar sesión.' });
    expect(fetch).not.toHaveBeenCalled();
});
