require('dotenv').config({ quiet: true });

const app = require('./app');

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
    console.log(`API de Lima Tours escuchando en http://localhost:${PORT}`);
});
