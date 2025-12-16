import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../services/api";
import "./AdminUserManagement.css";
import { useAuth } from "../context/AuthContext";
import Notifications from "../components/Notifications.jsx";

const AdminUserManagement = () => {
  const [users, setUsers] = useState([]);
  const { user, logout, fetchNotifications } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null); // User object to edit
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newUserData, setNewUserData] = useState({
    username: "",
    password: "",
    role: "teacher",
    classIds: [],
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] =
    useState(false);
  const [resettingUser, setResettingUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");

  // Pour le filtrage par rôle via l'URL
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const roleFilter = searchParams.get("role");

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        // Fetch users and classes in parallel
        const [usersData, classesData] = await Promise.all([
          api.admin.getUsers(),
          api.admin.getAllClasses(),
        ]);
        setUsers(usersData);
        setClasses(classesData);
      } catch (err) {
        setError(
          "Impossible de charger les utilisateurs. " +
            (err.response?.data?.message || err.message)
        );
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  const handleStatusChange = async (userToUpdate, newStatus) => {
    // Optimistic update
    const originalUsers = users;
    const updatedUsers = users.map((u) =>
      u.id === userToUpdate.id ? { ...u, status: newStatus } : u
    );
    setUsers(updatedUsers);

    try {
      // Create a minimal user object for the update
      const userDataToUpdate = {
        username: userToUpdate.username,
        role: userToUpdate.role,
        status: newStatus,
      };
      await api.admin.updateUser(userToUpdate.id, userDataToUpdate);
      setSuccessMessage("Statut de l'utilisateur mis à jour.");
    } catch (err) {
      // Revert on error
      setUsers(originalUsers);
      setError(
        "Impossible de mettre à jour le statut. " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleDelete = async (userId) => {
    // Affiche une boîte de dialogue de confirmation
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
        "Impossible de supprimer l'utilisateur. " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleEditClick = async (user) => {
    // Copie l'utilisateur pour éviter de modifier l'état original directement
    setError("");
    setSuccessMessage("");

    const userToEdit = { ...user, classIds: [] };

    // Si c'est un enseignant, charger ses classes assignées
    if (user.role === "teacher") {
      try {
        const assignedClassIds = await api.admin.getTeacherAssignments(user.id);
        userToEdit.classIds = assignedClassIds;
      } catch (err) {
        setError(
          "Impossible de charger les classes assignées de l'enseignant."
        );
        // On continue quand même pour permettre la modification des autres champs
      }
    }

    setEditingUser(userToEdit);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setError("");
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;

    const userDataToUpdate = {
      username: editingUser.username,
      role: editingUser.role,
      status: editingUser.status,
    };

    if (editingUser.role === "teacher") {
      userDataToUpdate.classIds = editingUser.classIds || [];
    }

    try {
      await api.admin.updateUser(editingUser.id, userDataToUpdate);

      // Mettre à jour l'utilisateur dans la liste locale
      setUsers(
        users.map((user) => (user.id === editingUser.id ? editingUser : user))
      );
      setSuccessMessage("Utilisateur mis à jour avec succès.");
      handleModalClose();
    } catch (err) {
      setError(
        "Impossible de mettre à jour l'utilisateur. " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleInputChange = (e) => {
    const { name, value, options } = e.target;
    if (name === "classIds") {
      const selectedIds = Array.from(options)
        .filter((option) => option.selected)
        .map((option) => parseInt(option.value, 10));
      setEditingUser((prev) => ({ ...prev, [name]: selectedIds }));
    } else {
      setEditingUser((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleAddClick = () => {
    setIsAddModalOpen(true);
    setError("");
    setSuccessMessage("");
    // Reset form
    setNewUserData({
      username: "",
      password: "",
      role: "teacher",
      classIds: [],
    });
  };

  const handleAddModalClose = () => {
    setIsAddModalOpen(false);
    setError(""); // Clear error on close
  };

  const handleNewUserInputChange = (e) => {
    const { name, value, options } = e.target;
    if (name === "classIds") {
      // Handle multi-select
      const selectedIds = Array.from(options)
        .filter((option) => option.selected)
        .map((option) => parseInt(option.value, 10));
      setNewUserData((prev) => ({ ...prev, [name]: selectedIds }));
    } else {
      setNewUserData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleResetPasswordClick = (user) => {
    setResettingUser(user);
    setIsResetPasswordModalOpen(true);
    setError("");
    setSuccessMessage("");
  };

  const handleResetPasswordModalClose = () => {
    setIsResetPasswordModalOpen(false);
    setResettingUser(null);
    setNewPassword("");
    setError("");
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resettingUser || !newPassword) return;

    try {
      await api.admin.resetUserPassword(resettingUser.id, newPassword);
      setSuccessMessage(
        `Mot de passe pour ${resettingUser.username} réinitialisé avec succès.`
      );
      handleResetPasswordModalClose();
    } catch (err) {
      setSuccessMessage("");
      setError(
        "Impossible de réinitialiser le mot de passe. " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { newUser } = await api.admin.createUser(newUserData);
      setUsers((prevUsers) => [newUser, ...prevUsers]); // Add new user to the top of the list
      setSuccessMessage("Utilisateur ajouté avec succès.");
      handleAddModalClose();
    } catch (err) {
      setSuccessMessage("");
      setError(
        "Impossible d'ajouter l'utilisateur. " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const filteredUsers = users
    .filter((user) => {
      // Appliquer le filtre de rôle s'il est présent dans l'URL
      if (!roleFilter) return true;
      return user.role === roleFilter;
    })
    .filter((user) =>
      // Appliquer le filtre de recherche
      user.username.toLowerCase().includes(searchTerm.toLowerCase())
    );

  if (loading) {
    return (
      <div className="page-container">
        <h2>Chargement des utilisateurs...</h2>
      </div>
    );
  }

  if (error && !isModalOpen && !isAddModalOpen && !isResetPasswordModalOpen) {
    return <div className="page-container error-message">{error}</div>;
  }

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>
          {roleFilter === "teacher"
            ? "Gestion des Enseignants"
            : "Gestion des Utilisateurs"}
        </h1>
        <div className="header-actions">
          <Notifications fetchNotifications={fetchNotifications} />
          <Link to="/admin/justifications" className="btn btn-info">
            Gérer les Justifications
          </Link>
          <Link to="/profile" className="btn btn-info">
            Profil ({user?.username})
          </Link>
          <Link to="/dashboard" className="btn btn-secondary">
            Retour au Tableau de Bord
          </Link>
          <button onClick={logout} className="btn btn-danger">
            Déconnexion
          </button>
        </div>
      </div>

      {successMessage && <p className="success-message">{successMessage}</p>}

      <div className="card">
        <div className="user-management-header">
          <h2>
            {roleFilter === "teacher"
              ? "Liste des Enseignants"
              : "Liste des Enseignants et Parents"}
          </h2>
          <button className="btn btn-primary" onClick={handleAddClick}>
            Ajouter un utilisateur
          </button>
        </div>

        <div className="search-bar-container">
          <input
            type="text"
            placeholder="Rechercher par nom d'utilisateur..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <table className="user-table">
          <thead>
            <tr>
              <th>Nom d'utilisateur</th>
              <th>Rôle</th>
              <th>Statut</th>
              <th>Élèves / Classes Assignées</th>
              <th>Date de création</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td data-label="Nom d'utilisateur">{user.username}</td>
                  <td data-label="Rôle">
                    {user.role === "teacher" ? "Enseignant" : "Parent"}
                  </td>
                  <td data-label="Statut">
                    <select
                      value={user.status}
                      onChange={(e) => handleStatusChange(user, e.target.value)}
                      className={`status-select ${
                        user.status === "active"
                          ? "status-active"
                          : "status-inactive"
                      }`}
                    >
                      <option value="active">Actif</option>
                      <option value="inactive">Inactif</option>
                    </select>
                  </td>
                  <td data-label="Détails" className="details-column">
                    {user.role === "parent"
                      ? user.children
                      : user.assigned_classes}
                  </td>
                  <td data-label="Créé le">
                    {new Date(user.created_at).toLocaleDateString("fr-FR")}
                  </td>
                  <td data-label="Actions" className="user-actions">
                    <button
                      className="btn btn-sm btn-warning"
                      onClick={() => handleEditClick(user)}
                    >
                      Modifier
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(user.id)}
                    >
                      Supprimer
                    </button>
                    <button
                      className="btn btn-sm btn-info"
                      onClick={() => handleResetPasswordClick(user)}
                    >
                      Réinitialiser MDP
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" style={{ textAlign: "center" }}>
                  {searchTerm
                    ? "Aucun utilisateur ne correspond à votre recherche."
                    : "Aucun utilisateur trouvé."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Fenêtre Modale de Modification */}
      {isModalOpen && editingUser && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Modifier l'utilisateur</h2>
            <form onSubmit={handleUpdateSubmit}>
              {error && <p className="error-message">{error}</p>}
              <div className="form-group">
                <label htmlFor="username">Nom d'utilisateur</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={editingUser.username}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="role">Rôle</label>
                <select
                  id="role"
                  name="role"
                  value={editingUser.role}
                  onChange={handleInputChange}
                  required
                >
                  <option value="parent">Parent</option>
                  <option value="teacher">Enseignant</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="status">Statut</label>
                <select
                  id="status"
                  name="status"
                  value={editingUser.status}
                  onChange={handleInputChange}
                  required
                >
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
              </div>
              {editingUser.role === "teacher" && (
                <div className="form-group">
                  <label htmlFor="edit-classIds">Classes Assignées</label>
                  <select
                    id="edit-classIds"
                    name="classIds"
                    multiple
                    value={editingUser.classIds.map(String)} // Ensure values are strings for comparison
                    onChange={handleInputChange}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <small>
                    Maintenez Ctrl (ou Cmd sur Mac) pour sélectionner plusieurs
                    classes.
                  </small>
                </div>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleModalClose}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fenêtre Modale d'Ajout */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Ajouter un nouvel utilisateur</h2>
            <form onSubmit={handleCreateSubmit}>
              {error && <p className="error-message">{error}</p>}
              <div className="form-group">
                <label htmlFor="new-username">Nom d'utilisateur</label>
                <input
                  type="text"
                  id="new-username"
                  name="username"
                  value={newUserData.username}
                  onChange={handleNewUserInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-password">Mot de passe</label>
                <input
                  type="password"
                  id="new-password"
                  name="password"
                  value={newUserData.password}
                  onChange={handleNewUserInputChange}
                  required
                  minLength="8"
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-role">Rôle</label>
                <select
                  id="new-role"
                  name="role"
                  value={newUserData.role}
                  onChange={handleNewUserInputChange}
                  required
                >
                  <option value="parent">Parent</option>
                  <option value="teacher">Enseignant</option>
                </select>
              </div>
              {newUserData.role === "teacher" && (
                <div className="form-group">
                  <label htmlFor="new-classIds">
                    Classes Assignées (optionnel)
                  </label>
                  <select
                    id="new-classIds"
                    name="classIds"
                    multiple
                    value={newUserData.classIds}
                    onChange={handleNewUserInputChange}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <small>
                    Maintenez Ctrl (ou Cmd sur Mac) pour sélectionner plusieurs
                    classes.
                  </small>
                </div>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleAddModalClose}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Créer l'utilisateur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fenêtre Modale de Réinitialisation de Mot de Passe */}
      {isResetPasswordModalOpen && resettingUser && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Réinitialiser le mot de passe pour {resettingUser.username}</h2>
            <form onSubmit={handleResetPasswordSubmit}>
              {error && <p className="error-message">{error}</p>}
              <div className="form-group">
                <label htmlFor="new-password">Nouveau mot de passe</label>
                <input
                  type="password"
                  id="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength="8"
                  autoFocus
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleResetPasswordModalClose}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserManagement;
