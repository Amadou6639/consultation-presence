import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchNotifications = useCallback(async () => {
    if (!localStorage.getItem("token")) return;
    try {
      const data = await api.notifications.getNotifications();
      setNotifications(data);
    } catch (error) {
      console.error("Erreur lors de la récupération des notifications:", error);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setNotifications([]);
    localStorage.removeItem("token");
    navigate("/login");
  }, [navigate]);

  useEffect(() => {
    const checkLoggedIn = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const userData = await api.auth.getProfile();
          setUser(userData);
          await fetchNotifications();
        } catch (error) {
          console.error("Session invalide, déconnexion.");
          logout();
        }
      }
      setLoading(false);
    };
    checkLoggedIn();
  }, [fetchNotifications, logout]);

  // Rafraîchir les notifications périodiquement
  useEffect(() => {
    if (user) {
      const interval = setInterval(fetchNotifications, 60000); // Toutes les minutes
      return () => clearInterval(interval);
    }
  }, [user, fetchNotifications]);

  const login = async (credentials) => {
    const { user, token } = await api.auth.login(credentials);
    localStorage.setItem("token", token);
    setUser(user);
    await fetchNotifications();
    const from = location.state?.from?.pathname || "/dashboard";
    navigate(from, { replace: true });
  };

  const value = {
    user,
    loading,
    login,
    logout,
    notifications,
    fetchNotifications,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  return useContext(AuthContext);
};
