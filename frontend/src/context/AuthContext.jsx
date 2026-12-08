import { createContext, useCallback, useContext, useEffect, useState } from "react";
const AuthContext = createContext(null);
const key = "swiftparcel.session";

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(key));
    return session?.token && session.customer?.role ? session : null;
  } catch { return null; }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const login = data => {
    localStorage.setItem(key, JSON.stringify(data));
    setSession(data);
  };
  const logout = useCallback(() => {
    localStorage.removeItem(key);
    setSession(null);
  }, []);
  useEffect(() => {
    const expired = event => { if (session?.token === event.detail) logout(); };
    window.addEventListener("swiftparcel:expired", expired);
    return () => window.removeEventListener("swiftparcel:expired", expired);
  }, [session, logout]);
  return <AuthContext.Provider value={{ customer: session?.customer, token: session?.token, role: session?.customer?.role, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
