import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import Login from "./pages/LoginPage";
import Register from "./pages/RegistrationPage";
import DashboardPage from "./pages/DashboardPage";
import AdminUserManagement from "./pages/AdminUserManagement";
import AdminStudentManagement from "./pages/AdminStudentManagement";
import AdminClassManagement from "./pages/AdminClassManagement";
import AdminJustificationManagement from "./pages/AdminJustificationManagement";
import AdminBulletinManagement from "./pages/AdminBulletinManagement";
import ProfilePage from "./pages/ProfilePage";
import ReceiptManagement from "./pages/ReceiptManagement";
import PrivateRoute from "./components/PrivateRoute.jsx";

import "./App.css";

function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Redirect root based on role */}
      <Route
        path="/"
        element={
          // Simplification de la redirection : si l'utilisateur est connecté, il va au tableau de bord, sinon à la page de connexion.
          user ? <Navigate to="/dashboard" /> : <Navigate to="/login" />
        }
      />

      {/* Role-based dashboard */}
      <Route
        path="/dashboard"
        element={
          <PrivateRoute roles={["admin", "teacher", "parent"]}>
            <DashboardPage />
          </PrivateRoute>
        }
      />

      {/* Admin-specific routes */}
      <Route
        path="/admin/users"
        element={
          <PrivateRoute roles={["admin"]}>
            <AdminUserManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <PrivateRoute roles={["admin"]}>
            <AdminStudentManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/classes"
        element={
          <PrivateRoute roles={["admin"]}>
            <AdminClassManagement />
          </PrivateRoute>
        }
      />
       <Route
        path="/admin/bulletins"
        element={
          <PrivateRoute roles={["admin"]}>
            <AdminBulletinManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/justifications"
        element={
          <PrivateRoute roles={["admin"]}>
            <AdminJustificationManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/receipts"
        element={
          <PrivateRoute roles={["admin"]}>
            <ReceiptManagement />
          </PrivateRoute>
        }
      />

      {/* Profile Page */}
      <Route
        path="/profile"
        element={
          <PrivateRoute roles={["admin", "teacher", "parent"]}>
            <ProfilePage />
          </PrivateRoute>
        }
      />
      <Route
        path="/unauthorized"
        element={
          <div>
            <h1>Accès non autorisé</h1>
            <p>Vous n'avez pas les permissions pour voir cette page.</p>
          </div>
        }
      />
      <Route
        path="*"
        element={
          <div>
            <h1>404 - Page non trouvée</h1>
          </div>
        }
      />
    </Routes>
  );
}

export default App;
