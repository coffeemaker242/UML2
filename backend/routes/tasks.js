const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/auth');

// Ce routeur contient les operations transverses sur les taches.
// Recuperer toutes mes taches (tous groupes confondus)
router.get('/mine', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT t.*, g.name as group_name, u.full_name as assigned_name, u.email as assigned_email
    FROM tasks t
    JOIN groups g ON g.id = t.group_id
    JOIN group_members gm ON gm.group_id = g.id AND gm.user_id = $1
    LEFT JOIN users u ON u.id = t.assigned_to
    ORDER BY t.created_at DESC
  `, [req.user.id]);
  res.json(result.rows);
});

// Mettre a jour une tache
router.put('/:id', auth, async (req, res) => {
  const { title, description, status, priority, assigned_to_email, due_date, position } = req.body;

  // Conversion email -> id utilisateur pour la colonne assigned_to.
  let assignedUserId = null;
  if (assigned_to_email) {
    const u = await pool.query('SELECT id FROM users WHERE email = $1', [assigned_to_email]);
    assignedUserId = u.rows[0]?.id || null;
  }

  const result = await pool.query(
    `UPDATE tasks SET
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      status = COALESCE($3, status),
      priority = COALESCE($4, priority),
      assigned_to = $5,
      due_date = $6,
      position = COALESCE($7, position),
      updated_at = NOW()
    WHERE id = $8
    RETURNING *`,
    [title, description, status, priority, assignedUserId, due_date || null, position, req.params.id]
  );
  res.json(result.rows[0]);
});

// Supprimer une tache
router.delete('/:id', auth, async (req, res) => {
  await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;