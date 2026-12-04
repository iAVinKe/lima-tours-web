# Lima Tours

Aplicación web para reservar paquetes turísticos en Lima.

- **Frontend:** React (Create React App) + Firebase Authentication
- **Backend (`server/`):** API REST con Node.js + Express + Firebase Admin SDK
- **Base de datos:** Cloud Firestore

## Arquitectura

```
Navegador (React)
   │  1. Inicia sesión con Firebase Authentication
   │  2. Llama a la API con "Authorization: Bearer <ID token>"
   ▼
API Express (server/)  ── verifica el token, valida datos, calcula precios
   │  Firebase Admin SDK
   ▼
Cloud Firestore  (colecciones: users, reservations)
```

El navegador **no** accede directamente a Firestore: las reglas (`firestore.rules`)
bloquean todo acceso de clientes y solo la API puede leer y escribir.

## Endpoints de la API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/health` | No | Estado del servicio |
| GET | `/api/packages` | No | Lista de paquetes |
| GET | `/api/packages/:id` | No | Detalle de un paquete |
| GET | `/api/reservations` | Sí | Reservas del usuario |
| POST | `/api/reservations` | Sí | Crear reserva `{ packageId, date, numberOfPeople }` |
| PATCH | `/api/reservations/:id/cancel` | Sí | Cancelar una reserva propia |
| GET | `/api/users/me` | Sí | Perfil del usuario |
| POST | `/api/users/me` | Sí | Crear perfil `{ name, apellido, dni }` |

## Puesta en marcha

Requisitos: Node.js 20 o superior y un proyecto de Firebase con Authentication
(correo/contraseña) y Firestore habilitados.

1. Instalar dependencias (frontend y API):
   ```
   npm run install:all
   ```
2. Variables del frontend: copiar `.env.example` a `.env` y completar los datos
   de la app web de Firebase.
3. Variables de la API: copiar `server/.env.example` a `server/.env` e indicar en
   `GOOGLE_APPLICATION_CREDENTIALS` la ruta al `.json` de la cuenta de servicio
   (Firebase > Configuración del proyecto > Cuentas de servicio).
   **Ese archivo nunca se sube al repositorio.**
4. Publicar las reglas: copiar `firestore.rules` en Firebase > Firestore Database > Reglas.
5. Levantar frontend y API a la vez:
   ```
   npm run dev
   ```
   - Frontend: http://localhost:3000
   - API: http://localhost:4000/api/health
