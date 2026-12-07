import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const token = localStorage.getItem('token');
    const expiresIn = localStorage.getItem('expiresIn');
    const loginAt = localStorage.getItem('loginAt');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) return null;
    try {
      return {
        token,
        expiresIn: expiresIn ? Number(expiresIn) : null,
        loginAt: loginAt ? Number(loginAt) : null,
        user: JSON.parse(userStr),
      };
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('expiresIn');
      localStorage.removeItem('loginAt');
      localStorage.removeItem('user');
      return null;
    }
  });

  const login = ({ token, expiresIn, user }) => {
    const loginAt = Date.now();
    localStorage.setItem('token', token);
    localStorage.setItem('expiresIn', String(expiresIn || ''));
    localStorage.setItem('loginAt', String(loginAt));
    localStorage.setItem('user', JSON.stringify(user));
    setSession({ token, expiresIn, loginAt, user });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('expiresIn');
    localStorage.removeItem('loginAt');
    localStorage.removeItem('user');
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);