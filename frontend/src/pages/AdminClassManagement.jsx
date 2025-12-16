import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./AdminClassManagement.css";

const AdminClassManagement = () => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [editingClass, setEditingClass] = useState(null); // Pour la modale d'édition

  // States pour la modale d'assignation
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assigningClass, setAssigningClass] = useState(null); // Classe en cours d'assignation
  const [allTeachers, setAllTeachers] = useState([]);
  const [assignedTeacherIds, setAssignedTeacherIds] = useState(new Set());

  const fetchClasses = async () => {
    try {
      const data = await api.admin.getAllClasses();
      setClasses(data);
    } catch (err) {
      setError("Impossible de charger les classes.");
    }
  };

  useEffect(() => {
    const initialFetch = async () => {
      setLoading(true);
      await fetchClasses();
      setLoading(false);
    };
    initialFetch();
  }, []);

  // Efface les messages de succès après quelques secondes pour une meilleure UX
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const handleAddClick = () => {
    setError("");
    setSuccessMessage("");
    setNewClassName("");
    setIsAddModalOpen(true);
  };

  const handleEditClick = (classe) => {
    setError("");
    setSuccessMessage("");
    setEditingClass({ ...classe });
    setIsEditModalOpen(true);
  };

  const handleAssignClick = async (classe) => {
    setError("");
    setSuccessMessage("");
    setAssigningClass(classe);
    try {
      // Charger en parallèle les profs et les assignations actuelles
      const [teachers, assignedIds] = await Promise.all([
        api.admin.getAllTeachers(),
        api.admin.getClassAssignments(classe.id),
      ]);
      setAllTeachers(teachers);
      setAssignedTeacherIds(new Set(assignedIds));
      setIsAssignModalOpen(true);
    } catch (err) {
      setError(
        "Impossible de charger les données d'assignation. " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleModalClose = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsAssignModalOpen(false);
    setAssigningClass(null);
    setError("");
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const newClass = await api.admin.createClass({ name: newClassName });
      setClasses((prev) =>
        [...prev, newClass].sort((a, b) => a.name.localeCompare(b.name))
      );
      setError(""); // Clear any previous error
      setSuccessMessage("Classe ajoutée avec succès.");
      handleModalClose();
    } catch (err) {
      setSuccessMessage("");
      setError(err.response?.data?.message || "Erreur lors de la création.");
    }
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    try {
      // L'API retourne maintenant l'objet classe mis à jour
      const updatedClass = await api.admin.updateClass(editingClass.id, {
        name: editingClass.name,
      });
      setClasses(
        classes.map((c) => (c.id === editingClass.id ? updatedClass : c))
      );
      setError(""); // Clear any previous error
      setSuccessMessage("Classe mise à jour avec succès.");
      handleModalClose();
    } catch (err) {
      setSuccessMessage("");
      setError(err.response?.data?.message || "Erreur lors de la mise à jour.");
    }
  };

  const handleDelete = async (classId) => {
    const classToDelete = classes.find((c) => c.id === classId);
    if (!classToDelete) return; // Ne devrait pas arriver

    let confirmationMessage =
      "Êtes-vous sûr de vouloir supprimer cette classe ?";
    if (classToDelete.student_count > 0) {
      confirmationMessage = `Cette classe contient ${classToDelete.student_count} élève(s). Si vous la supprimez, ces élèves n'auront plus de classe. Êtes-vous sûr de vouloir continuer ?`;
    }

    if (!window.confirm(confirmationMessage)) {
      return;
    }

    try {
      await api.admin.deleteClass(classId);
      setClasses(classes.filter((c) => c.id !== classId));
      setSuccessMessage("Classe supprimée avec succès.");
      setError("");
    } catch (err) {
      setSuccessMessage("");
      setError(err.response?.data?.message || "Erreur lors de la suppression.");
    }
  };

  const handleTeacherSelectionChange = (teacherId) => {
    setAssignedTeacherIds((prevIds) => {
      const newIds = new Set(prevIds);
      if (newIds.has(teacherId)) {
        newIds.delete(teacherId);
      } else {
        newIds.add(teacherId);
      }
      return newIds;
    });
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.admin.updateClassAssignments(
        assigningClass.id,
        Array.from(assignedTeacherIds)
      );
      setSuccessMessage("Assignations mises à jour avec succès.");
      handleModalClose();
      // Rafraîchir la liste des classes pour afficher les nouvelles assignations
      await fetchClasses();
    } catch (err) {
      setSuccessMessage("");
      setError(err.response?.data?.message || "Erreur lors de la sauvegarde.");
    }
  };

  if (loading)
    return (
      <div className="page-container">
        <h2>Chargement...</h2>
      </div>
    );

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Gestion des Classes</h1>
        <Link to="/dashboard" className="btn btn-secondary">
          Retour
        </Link>
      </div>

      {error && !isAddModalOpen && !isEditModalOpen && !isAssignModalOpen && (
        <p className="error-message">{error}</p>
      )}
      {successMessage && <p className="success-message">{successMessage}</p>}

      <div className="card">
        <div className="class-management-header">
          <h2>Liste des Classes</h2>
          <button className="btn btn-primary" onClick={handleAddClick}>
            Ajouter une classe
          </button>
        </div>
        <table className="class-table">
          <thead>
            <tr>
              <th>Nom de la classe</th>
              <th className="student-count-header">Élèves</th>
              <th>Enseignants Assignés</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {classes.map((classe) => (
              <tr key={classe.id}>
                <td data-label="Nom de la classe">{classe.name}</td>
                <td data-label="Élèves" className="student-count">
                  {classe.student_count}
                </td>
                <td data-label="Enseignants">
                  {classe.assigned_teachers ? (
                    <div className="teacher-tags-container">
                      {classe.assigned_teachers
                        .split(", ")
                        .map((teacherName) => (
                          <span key={teacherName} className="teacher-tag">
                            {teacherName}
                          </span>
                        ))}
                    </div>
                  ) : (
                    <span className="no-assignment">Aucun</span>
                  )}
                </td>
                <td data-label="Actions" className="class-actions">
                  <button
                    className="btn btn-sm btn-warning"
                    onClick={() => handleEditClick(classe)}
                  >
                    Modifier
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(classe.id)}
                  >
                    Supprimer
                  </button>
                  <button
                    className="btn btn-sm btn-info"
                    onClick={() => handleAssignClick(classe)}
                  >
                    Assigner
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modals */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>
              {isAddModalOpen ? "Ajouter une classe" : "Modifier la classe"}
            </h2>
            <form
              onSubmit={
                isAddModalOpen ? handleCreateSubmit : handleUpdateSubmit
              }
            >
              {error && <p className="error-message">{error}</p>}
              <div className="form-group">
                <label htmlFor="className">Nom de la classe</label>
                <input
                  type="text"
                  id="className"
                  value={isAddModalOpen ? newClassName : editingClass.name}
                  onChange={(e) =>
                    isAddModalOpen
                      ? setNewClassName(e.target.value)
                      : setEditingClass({
                          ...editingClass,
                          name: e.target.value,
                        })
                  }
                  required
                />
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

      {/* Assign Teachers Modal */}
      {isAssignModalOpen && assigningClass && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Assigner des enseignants à "{assigningClass.name}"</h2>
            <form onSubmit={handleAssignSubmit}>
              {error && <p className="error-message">{error}</p>}
              <div className="form-group teacher-list">
                {allTeachers.length > 0 ? (
                  allTeachers.map((teacher) => (
                    <div key={teacher.id} className="checkbox-item">
                      <input
                        type="checkbox"
                        id={`teacher-${teacher.id}`}
                        checked={assignedTeacherIds.has(teacher.id)}
                        onChange={() =>
                          handleTeacherSelectionChange(teacher.id)
                        }
                      />
                      <label htmlFor={`teacher-${teacher.id}`}>
                        {teacher.username}
                      </label>
                    </div>
                  ))
                ) : (
                  <p>Aucun enseignant à assigner.</p>
                )}
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleModalClose}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={allTeachers.length === 0}
                >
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

export default AdminClassManagement;
