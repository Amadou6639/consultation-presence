import React from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { Navigate } from "react-router-dom";
import AdminDashboard from "./AdminDashboard.jsx";
import TeacherDashboard from "./TeacherDashboard.jsx";
import ParentDashboard from "./ParentDashboard.jsx";

const DashboardPage = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-container" style={{ textAlign: "center" }}>
        <h2>Chargement...</h2>
      </div>
    );
  }

  if (!user && !loading) {
    // Si le chargement est terminé et qu'il n'y a pas d'utilisateur, rediriger vers la connexion.
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case "admin":
      return <AdminDashboard />;
    case "teacher":
      return <TeacherDashboard />;
    case "parent":
      return <ParentDashboard />;
    default:
      // Gérer le cas où le rôle est inconnu ou non défini
      return (
        <div className="page-container">
          <p>Rôle utilisateur non reconnu. Veuillez contacter le support.</p>
        </div>
      );
  }
};

export default DashboardPage;
