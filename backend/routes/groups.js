const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/auth');

// Ce routeur gere les groupes, les membres et les taches d'un groupe.
// Recuperer mes groupes
router.get('/', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT g.*, u.full_name as owner_name,
      (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) as member_count,
      (SELECT COUNT(*) FROM tasks t WHERE t.group_id = g.id) as task_count
    FROM groups g
    JOIN group_members gm ON gm.group_id = g.id AND gm.user_id = $1
    JOIN users u ON u.id = g.owner_id
    ORDER BY g.created_at DESC
  `, [req.user.id]);
  res.json(result.rows);
});

// Creer un groupe
router.post('/', auth, async (req, res) => {
  const { name, description } = req.body;
  const client = await pool.connect();
  try {
    // Transaction SQL :
    // on cree le groupe ET son proprietaire membre dans une operation atomique.
    await client.query('BEGIN');
    const g = await client.query(
      'INSERT INTO groups (name, description, owner_id) VALUES ($1, $2, $3) RETURNING *',
      [name, description || null, req.user.id]
    );
    const group = g.rows[0];
    await client.query(
      'INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3)',
      [group.id, req.user.id, 'owner']
    );
    await client.query('COMMIT');
    res.json(group);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

// Supprimer un groupe (proprietaire uniquement)
router.delete('/:id', auth, async (req, res) => {
  const result = await pool.query('SELECT * FROM groups WHERE id = $1 AND owner_id = $2', [req.params.id, req.user.id]);
  if (!result.rows[0]) return res.status(403).json({ error: 'Non autorisé' });
  await pool.query('DELETE FROM groups WHERE id = $1', [req.params.id]);
  res.json({ success: true });
});

// Recuperer les membres
router.get('/:id/members', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT gm.id, gm.role, gm.created_at, u.id as user_id, u.email, u.full_name
    FROM group_members gm
    JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = $1
    ORDER BY gm.created_at ASC
  `, [req.params.id]);
  res.json(result.rows);
});

// Ajouter un membre par email
router.post('/:id/members', auth, async (req, res) => {
  const { email } = req.body;
  // On impose que seul le proprietaire puisse gerer les membres.
  const isOwner = await pool.query('SELECT id FROM groups WHERE id = $1 AND owner_id = $2', [req.params.id, req.user.id]);
  if (!isOwner.rows[0]) return res.status(403).json({ error: 'Non autorisé' });

  const user = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (!user.rows[0]) return res.status(404).json({ error: 'Utilisateur non trouvé. Il doit avoir un compte.' });

  const result = await pool.query(
    'INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING *',
    [req.params.id, user.rows[0].id, 'member']
  );
  res.json(result.rows[0]);
});

// Retirer un membre
router.delete('/:id/members/:memberId', auth, async (req, res) => {
  const isOwner = await pool.query('SELECT id FROM groups WHERE id = $1 AND owner_id = $2', [req.params.id, req.user.id]);
  if (!isOwner.rows[0]) return res.status(403).json({ error: 'Non autorisé' });
  await pool.query('DELETE FROM group_members WHERE id = $1 AND group_id = $2', [req.params.memberId, req.params.id]);
  res.json({ success: true });
});

// Recuperer les taches d'un groupe
router.get('/:id/tasks', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT t.*, u.full_name as assigned_name, u.email as assigned_email
    FROM tasks t
    LEFT JOIN users u ON u.id = t.assigned_to
    WHERE t.group_id = $1
    ORDER BY t.position ASC, t.created_at ASC
  `, [req.params.id]);
  res.json(result.rows);
});

// Creer une tache
router.post('/:id/tasks', auth, async (req, res) => {
  const { title, description, status, priority, assigned_to_email, due_date } = req.body;
  let assignedUserId = null;
  if (assigned_to_email) {
    const u = await pool.query('SELECT id FROM users WHERE email = $1', [assigned_to_email]);
    assignedUserId = u.rows[0]?.id || null;
  }
  const result = await pool.query(
    `INSERT INTO tasks (title, description, status, priority, group_id, assigned_to, due_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [title, description || null, status || 'todo', priority || 'medium', req.params.id, assignedUserId, due_date || null]
  );
  res.json(result.rows[0]);
});

module.exports = router;