import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./AdminStudentManagement.css"; // Utilisation du fichier CSS existant

const AdminStudentManagement = () => {
  const [studentsByClass, setStudentsByClass] = useState([]);
  const [classes, setClasses] = useState([]);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // États pour les modales
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [newStudentData, setNewStudentData] = useState({
    first_name: "",
    last_name: "",
    class_id: "",
    parent_user_id: "",
  });

  const [isPresenceModalOpen, setIsPresenceModalOpen] = useState(false);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [presenceHistory, setPresenceHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError("");
      const [studentsData, classesData, parentsData] = await Promise.all([
        api.admin.getStudentsGroupedByClass(), // Suppose que ce point d'API existe
        api.admin.getAllClasses(),
        api.admin.getAllParents(), // Suppose que ce point d'API existe (parents avec role='parent')
      ]);
      setStudentsByClass(studentsData);
      setClasses(classesData);
      setParents(parentsData);
    } catch (err) {
      setError(
        "Impossible de charger les données des élèves. " +
          (err.response?.data?.message || err.message)
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Logique de filtrage
  const filteredData = useMemo(() => {
    if (!searchTerm) {
      return studentsByClass;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return studentsByClass
      .map((classGroup) => {
        const filteredStudents = classGroup.students.filter(
          (student) =>
            student.first_name.toLowerCase().includes(lowercasedFilter) ||
            student.last_name.toLowerCase().includes(lowercasedFilter) ||
            (student.parent_username &&
              student.parent_username.toLowerCase().includes(lowercasedFilter))
        );
        return { ...classGroup, students: filteredStudents };
      })
      .filter((classGroup) => classGroup.students.length > 0);
  }, [searchTerm, studentsByClass]);

  // Gestionnaires de modales
  const handleAddClick = () => {
    setError("");
    setSuccessMessage("");
    setNewStudentData({
      first_name: "",
      last_name: "",
      class_id: classes.length > 0 ? classes[0].id : "",
      parent_user_id: parents.length > 0 ? parents[0].id : "",
    });
    setIsAddModalOpen(true);
  };

  const handleEditClick = (student) => {
    setError("");
    setSuccessMessage("");
    setEditingStudent(student);
    setIsEditModalOpen(true);
  };

  const handleModalClose = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setEditingStudent(null);
    setError("");
  };

  const handleInputChange = (e, isNew) => {
    const { name, value } = e.target;
    if (isNew) {
      setNewStudentData((prev) => ({ ...prev, [name]: value }));
    } else {
      setEditingStudent((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Gestionnaires CRUD
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.admin.createStudent(newStudentData);
      setSuccessMessage("Élève ajouté avec succès.");
      handleModalClose();
      fetchAllData(); // Rafraîchir les données
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la création.");
    }
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.admin.updateStudent(editingStudent.id, editingStudent);
      setSuccessMessage("Élève mis à jour avec succès.");
      handleModalClose();
      fetchAllData(); // Rafraîchir les données
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la mise à jour.");
    }
  };

  const handleDelete = async (studentId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet élève ?")) {
      return;
    }
    try {
      await api.admin.deleteStudent(studentId);
      setSuccessMessage("Élève supprimé avec succès.");
      fetchAllData(); // Rafraîchir les données
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la suppression.");
    }
  };

  // Gestionnaires de l'historique des présences
  const handleViewHistoryClick = async (student) => {
    setViewingStudent(student);
    setIsPresenceModalOpen(true);
    setHistoryLoading(true);
    try {
      // L'API renvoie un objet { student, presences }
      const response = await api.admin.getStudentPresence(student.id);
      // On ne stocke que le tableau des présences
      setPresenceHistory(response.presences || []);
    } catch (err) {
      setError("Impossible de charger l'historique des présences.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handlePresenceModalClose = () => {
    setIsPresenceModalOpen(false);
    setViewingStudent(null);
    setPresenceHistory([]);
    setError("");
  };

  const getStatusClass = (status) => {
    const statusMap = {
      approved: "status-approved",
      rejected: "status-rejected",
      pending: "status-pending",
      absent: "status-absent",
      late: "status-late",
    };
    return statusMap[status] || "";
  };

  if (loading)
    return (
      <div className="page-container">
        <h2>Chargement...</h2>
      </div>
    );
  if (error && !isAddModalOpen && !isEditModalOpen && !isPresenceModalOpen) {
    return <div className="bg-red-500 p-5 error-messages">{error}</div>;
  }

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Gestion des Élèves</h1>
        <div className="header-actions">
          <Link to="/dashboard" className="btn btn-secondary">
            Retour au Tableau de Bord
          </Link>
        </div>
      </div>

      {successMessage && <p className="success-message">{successMessage}</p>}

      <div className="card">
        <div className="user-management-header">
          <h2>Liste des Élèves</h2>
          <button className="btn btn-primary" onClick={handleAddClick}>
            Ajouter un élève
          </button>
        </div>

        <div className="search-bar-container">
          <input
            type="text"
            placeholder="Rechercher un élève par nom ou parent..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {filteredData.length > 0 ? (
          filteredData.map((classGroup) => (
            <div key={classGroup.id} className="class-group">
              <h3 className="class-group-title">{classGroup.name}</h3>
              <table className="user-table">
                <thead>
                  <tr>
                    <th>Nom de l'élève</th>
                    <th>Parent Associé</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {classGroup.students.map((student) => (
                    <tr key={student.id}>
                      <td data-label="Nom">
                        <a
                          href="#"
                          className="student-name-link"
                          onClick={(e) => {
                            e.preventDefault();
                            handleViewHistoryClick(student);
                          }}
                        >
                          {student.first_name} {student.last_name}
                        </a>
                      </td>
                      <td data-label="Parent">
                        {student.parent_username || "Non assigné"}
                      </td>
                      <td data-label="Actions" className="user-actions">
                        <button
                          className="btn btn-sm btn-warning"
                          onClick={() => handleEditClick(student)}
                        >
                          Modifier
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(student.id)}
                        >
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        ) : (
          <p style={{ textAlign: "center", marginTop: "2rem" }}>
            {searchTerm
              ? "Aucun élève ne correspond à votre recherche."
              : "Aucun élève à afficher."}
          </p>
        )}
      </div>

      {/* Modale d'ajout/modification */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{isAddModalOpen ? "Ajouter un élève" : "Modifier l'élève"}</h2>
            <form
              onSubmit={
                isAddModalOpen ? handleCreateSubmit : handleUpdateSubmit
              }
            >
              {error && <p className="error-message">{error}</p>}
              <div className="form-group">
                <label>Prénom</label>
                <input
                  type="text"
                  name="first_name"
                  value={
                    isAddModalOpen
                      ? newStudentData.first_name
                      : editingStudent.first_name
                  }
                  onChange={(e) => handleInputChange(e, isAddModalOpen)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Nom</label>
                <input
                  type="text"
                  name="last_name"
                  value={
                    isAddModalOpen
                      ? newStudentData.last_name
                      : editingStudent.last_name
                  }
                  onChange={(e) => handleInputChange(e, isAddModalOpen)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Classe</label>
                <select
                  name="class_id"
                  value={
                    isAddModalOpen
                      ? newStudentData.class_id
                      : editingStudent.class_id
                  }
                  onChange={(e) => handleInputChange(e, isAddModalOpen)}
                  required
                >
                  <option value="">Sélectionner une classe</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Parent</label>
                <select
                  name="parent_user_id"
                  value={
                    isAddModalOpen
                      ? newStudentData.parent_user_id
                      : editingStudent.parent_user_id
                  }
                  onChange={(e) => handleInputChange(e, isAddModalOpen)}
                  required
                >
                  <option value="">Sélectionner un parent</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.username}
                    </option>
                  ))}
                </select>
              </div>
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

      {/* Modale de l'historique des présences */}
      {isPresenceModalOpen && viewingStudent && (
        <div className="modal-overlay">
          <div className="modal-content presence-modal-content">
            <h2>
              Historique des présences pour {viewingStudent.first_name}{" "}
              {viewingStudent.last_name}
            </h2>
            {historyLoading ? (
              <p>Chargement...</p>
            ) : error ? (
              <p className="error-message">{error}</p>
            ) : (
              <table className="presence-history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Statut</th>
                    <th>Justification</th>
                    <th>Statut Justification</th>
                  </tr>
                </thead>
                <tbody>
                  {presenceHistory.length > 0 ? (
                    presenceHistory.map((record, index) => (
                      <tr key={index}>
                        <td>
                          {new Date(record.date).toLocaleDateString("fr-FR", {
                            timeZone: "UTC",
                          })}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${getStatusClass(
                              record.status
                            )}`}
                          >
                            {record.status}
                          </span>
                        </td>
                        <td className="justification-text">
                          {record.justification_text || (
                            <span className="no-justification">Aucune</span>
                          )}
                        </td>
                        <td>
                          {record.justification_status && (
                            <span
                              className={`status-badge ${getStatusClass(
                                record.justification_status
                              )}`}
                            >
                              {record.justification_status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center" }}>
                        Aucune absence ou retard enregistré.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handlePresenceModalClose}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStudentManagement;
