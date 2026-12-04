// Catálogo de paquetes: fuente oficial de precios y capacidades para la API.
// Debe coincidir con src/utils/packageData.js del frontend.
const packages = [
    { id: 'cultural', title: 'Turismo Cultural', price: 595, duration: '3 días', maxCapacity: 4 },
    { id: 'nocturnal', title: 'Turismo Nocturno', price: 615, duration: '3 días', maxCapacity: 5 },
    { id: 'luxury', title: 'Turismo de Lujo', price: 695, duration: '4 días', maxCapacity: 4 }
];

const findPackage = (id) => packages.find((pkg) => pkg.id === id);

module.exports = { packages, findPackage };
