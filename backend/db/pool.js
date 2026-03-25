const { Pool } = require('pg');

// Pool de connexions PostgreSQL :
// il evite d'ouvrir/fermer une connexion a chaque requete SQL.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

module.exports = pool;