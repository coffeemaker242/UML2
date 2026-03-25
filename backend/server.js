require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
// Middleware globaux :
// - cors() autorise le frontend a appeler l'API depuis un autre port
// - express.json() parse automatiquement le JSON des requetes
app.use(cors());
app.use(express.json());

// Montage des routeurs par domaine metier.
app.use('/api/auth',   require('./routes/auth'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/tasks',  require('./routes/tasks'));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API lancée sur http://localhost:${PORT}`));