import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

// Ce provider centralise toute la logique d'authentification cote frontend.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Au demarrage de l'app, on restaure la session depuis le localStorage.
    // Si le token existe mais n'est plus valide, on le supprime.
    const token = localStorage.getItem('taskflow_token');
    if (token) {
      api.me().then(setUser).catch(() => localStorage.removeItem('taskflow_token')).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    // Login = appel API + sauvegarde du token JWT + mise a jour de l'etat user.
    const { token, user } = await api.login(email, password);
    localStorage.setItem('taskflow_token', token);
    setUser(user);
    return user;
  };

  const register = async (email, full_name, password) => {
    // Meme principe que login, mais apres creation de compte.
    const { token, user } = await api.register(email, full_name, password);
    localStorage.setItem('taskflow_token', token);
    setUser(user);
    return user;
  };

  const logout = () => {
    // Logout local : on oublie le token et l'utilisateur courant.
    localStorage.removeItem('taskflow_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);