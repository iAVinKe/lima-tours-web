// Firebase simulado en memoria para las pruebas de integración de la API.
// Reemplaza a src/firebase.js, así las pruebas no tocan la base de datos real.

// Tokens válidos de prueba -> usuario
const TOKENS = {
    'token-ana': { uid: 'uid-ana', email: 'ana@test.com' },
    'token-luis': { uid: 'uid-luis', email: 'luis@test.com' }
};

const auth = {
    async verifyIdToken(token) {
        const user = TOKENS[token];
        if (!user) {
            const error = new Error('Token inválido');
            error.code = 'auth/argument-error';
            throw error;
        }
        return { ...user };
    }
};

// Firestore mínimo: collection().doc().get/set/update, add, where().get()
let store = {};
let nextId = 1;

const snapshotOf = (id, data) => ({ id, exists: data !== undefined, data: () => (data ? { ...data } : undefined) });

const docRef = (collection, id) => {
    // Igual que Firestore: un ID con "/" no apunta a un documento válido.
    if (typeof id !== 'string' || id === '' || id.includes('/')) {
        throw new Error(`Value for argument "documentPath" must point to a document, but was "${id}".`);
    }
    const col = () => (store[collection] ||= {});
    return {
        id,
        async get() { return snapshotOf(id, col()[id]); },
        async set(data) { col()[id] = { ...data }; },
        async update(changes) {
            if (!col()[id]) throw new Error('NOT_FOUND');
            col()[id] = { ...col()[id], ...changes };
        }
    };
};

const db = {
    collection(name) {
        return {
            doc: (id) => docRef(name, id),
            async add(data) {
                const id = `res-${nextId++}`;
                (store[name] ||= {})[id] = { ...data };
                return { id };
            },
            where(field, op, value) {
                return {
                    async get() {
                        const docs = Object.entries(store[name] || {})
                            .filter(([, d]) => op === '==' && d[field] === value)
                            .map(([id, d]) => snapshotOf(id, d));
                        return { docs };
                    }
                };
            }
        };
    }
};

const reset = (seed = {}) => {
    store = JSON.parse(JSON.stringify(seed));
    nextId = 1;
};
const dump = () => JSON.parse(JSON.stringify(store));

module.exports = { auth, db, reset, dump };
