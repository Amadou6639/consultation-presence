import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const UserManagementPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await api.admin.getUsers();
        setUsers(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Erreur lors de la récupération des utilisateurs."
        );
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleDelete = async (userId) => {
    if (
      !window.confirm(
        "Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible et supprimera aussi les élèves associés."
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      await api.admin.deleteUser(userId);
      setUsers((prevUsers) => prevUsers.filter((user) => user.id !== userId));
      setSuccessMessage("Utilisateur supprimé avec succès.");
    } catch (err) {
      setSuccessMessage("");
      setError(
        err.response?.data?.message || "Erreur lors de la suppression."
      );
    }
  };

  const handleEdit = (userId) => {
    alert(
      `La logique de modification est complexe et déjà implémentée dans le fichier AdminUserManagement.jsx.
Il est recommandé d'utiliser ce composant pour une expérience complète.`
    );
  };

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Gestion des Utilisateurs</h1>
        <Link to="/dashboard" className="btn btn-secondary">
          Retour au Tableau de Bord
        </Link>
      </div>
      <div className="card">
        {successMessage && <p className="success-message">{successMessage}</p>}
        {loading && <p>Chargement...</p>}
        {error && <p className="error-message">{error}</p>}
        {!loading && !error && (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom d'utilisateur</th>
                <th>Rôle</th>
                <th>Date de création</th>
                <th>Détails (Enfants/Classes)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.username}</td>
                  <td>{user.role}</td>
                  <td>
                    {new Date(user.created_at).toLocaleDateString("fr-FR")}
                  </td>
                  <td className="user-details">
                    {user.role === 'parent' && (user.children || 'Aucun')}
                    {user.role === 'teacher' && (user.assigned_classes || 'Aucune')}
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-warning"
                      onClick={() => handleEdit(user.id)}
                    >
                      Modifier
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(user.id)}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default UserManagementPage;
