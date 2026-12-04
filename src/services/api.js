// Cliente de la API de Lima Tours (carpeta server/).
// Cada petición envía el ID token de Firebase del usuario logueado.
import { auth } from '../firebase/config';

const API_URL = (process.env.REACT_APP_API_URL || 'http://localhost:4000').replace(/\/$/, '');

const request = async (path, { method = 'GET', body } = {}) => {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('Debes iniciar sesión.');
    }
    const token = await user.getIdToken();

    let response;
    try {
        response = await fetch(`${API_URL}${path}`, {
            method,
            headers: {
                Authorization: `Bearer ${token}`,
                ...(body ? { 'Content-Type': 'application/json' } : {})
            },
            body: body ? JSON.stringify(body) : undefined
        });
    } catch (error) {
        throw new Error('No se pudo conectar con el servidor. ¿Está la API en ejecución?');
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || `Error del servidor (${response.status})`);
    }
    return data;
};

// Envuelve cada llamada para devolver { success, ... } como antes.
const wrap = async (fn) => {
    try {
        return { success: true, ...(await fn()) };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ==========================================
// RESERVAS
// ==========================================

// Crear reserva: { packageId, date, numberOfPeople }. El precio lo calcula la API.
export const createReservation = (reservationData) =>
    wrap(() => request('/api/reservations', { method: 'POST', body: reservationData }));

// Reservas del usuario logueado.
export const getUserReservations = () =>
    wrap(() => request('/api/reservations'));

// Cancelar una reserva propia.
export const cancelReservation = (reservationId) =>
    wrap(() => request(`/api/reservations/${encodeURIComponent(reservationId)}/cancel`, { method: 'PATCH' }));

// ==========================================
// USUARIOS
// ==========================================

// Crear el perfil del usuario logueado: { name, apellido, dni }.
export const createUserProfile = (profileData) =>
    wrap(() => request('/api/users/me', { method: 'POST', body: profileData }));

// Obtener el perfil del usuario logueado.
export const getUserProfile = () =>
    wrap(() => request('/api/users/me'));
