const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Le header attendu est "Authorization: Bearer <token>".
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Token manquant' });

  const token = header.split(' ')[1];
  try {
    // Si le token est valide, on recupere la charge utile (id, email...)
    // et on la place dans req.user pour les handlers suivants.
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token invalide' });
  }
};