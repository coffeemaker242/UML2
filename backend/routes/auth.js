const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const authMiddleware = require('../middleware/auth');

// Route d'inscription :
// cree un utilisateur, hash le mot de passe, puis renvoie un JWT.
// Inscription
router.post('/register', async (req, res) => {
  const { email, full_name, password } = req.body;
  if (!email || !full_name || !password)
    return res.status(400).json({ error: 'Champs manquants' });

  const hash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    'INSERT INTO users (email, full_name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, full_name, role',
    [email, full_name, hash]
  );
  const user = result.rows[0];
  const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user });
});

// Route de connexion :
// verifie email + mot de passe, puis renvoie un JWT.
// Connexion
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ error: 'Email ou mot de passe incorrect' });

  const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role } });
});

// Route protegee pour recuperer le profil de l'utilisateur connecte.
// Profil utilisateur
router.get('/me', authMiddleware, async (req, res) => {
  const result = await pool.query(
    'SELECT id, email, full_name, role, created_at FROM users WHERE id = $1',
    [req.user.id]
  );
  res.json(result.rows[0]);
});

module.exports = router;