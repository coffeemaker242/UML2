const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Lit le JWT stocke localement pour l'envoyer aux routes protegees.
function getToken() {
  return localStorage.getItem('taskflow_token');
}

// Fonction utilitaire unique pour toutes les requetes HTTP.
// Elle ajoute automatiquement le header Authorization si un token existe.
async function request(method, path, body) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    // On essaie d'extraire un message d'erreur JSON depuis l'API.
    const err = await res.json().catch(() => ({ error: 'Erreur réseau' }));
    throw new Error(err.error || 'Erreur');
  }
  return res.json();
}

export const api = {
  // Authentification
  login: (email, password) => request('POST', '/api/auth/login', { email, password }),
  register: (email, full_name, password) => request('POST', '/api/auth/register', { email, full_name, password }),
  me: () => request('GET', '/api/auth/me'),

  // Groupes
  getGroups: () => request('GET', '/api/groups'),
  createGroup: (data) => request('POST', '/api/groups', data),
  deleteGroup: (id) => request('DELETE', `/api/groups/${id}`),

  // Membres
  getMembers: (groupId) => request('GET', `/api/groups/${groupId}/members`),
  addMember: (groupId, email) => request('POST', `/api/groups/${groupId}/members`, { email }),
  removeMember: (groupId, memberId) => request('DELETE', `/api/groups/${groupId}/members/${memberId}`),

  // Taches
  getGroupTasks: (groupId) => request('GET', `/api/groups/${groupId}/tasks`),
  createTask: (groupId, data) => request('POST', `/api/groups/${groupId}/tasks`, data),
  updateTask: (id, data) => request('PUT', `/api/tasks/${id}`, data),
  deleteTask: (id) => request('DELETE', `/api/tasks/${id}`),
  getMyTasks: () => request('GET', '/api/tasks/mine'),
};

export { getToken };