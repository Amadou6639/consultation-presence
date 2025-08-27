import React, { useState, useEffect } from "react";
import api from "../services/api";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Notifications from "../components/Notifications";
import "./ParentDashboard.css";

const ParentDashboard = () => {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const { user, logout } = useAuth();

  // Modal states
  const [isPresenceModalOpen, setIsPresenceModalOpen] = useState(false);
  const [viewingStudentPresence, setViewingStudentPresence] = useState(null);
  const [presenceLoading, setPresenceLoading] = useState(false);

  // Justification Modal states
  const [isJustifyModalOpen, setIsJustifyModalOpen] = useState(false);
  const [justifyingAbsence, setJustifyingAbsence] = useState(null); // { studentId, date }
  const [justificationText, setJustificationText] = useState("");

  const statusTranslations = {
    present: "Présent(e)",
    absent: "Absent(e)",
    late: "En retard",
    pending: "En attente",
    approved: "Approuvée",
    rejected: "Rejetée",
  };

  useEffect(() => {
    const fetchChildren = async () => {
      try {
        const data = await api.parent.getChildren();
        setChildren(data);
      } catch (err) {
        setError(
          "Impossible de charger les informations de vos enfants. " +
            (err.response?.data?.message || err.message)
        );
      } finally {
        setLoading(false);
      }
    };
    fetchChildren();
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const handleViewPresenceClick = async (studentId) => {
    setError("");
    setIsPresenceModalOpen(true);
    setPresenceLoading(true);
    try {
      const data = await api.parent.getChildPresence(studentId);
      setViewingStudentPresence(data);
    } catch (err) {
      setError(
        "Impossible de charger l'historique. " +
          (err.response?.data?.message || err.message)
      );
      setViewingStudentPresence(null);
    } finally {
      setPresenceLoading(false);
    }
  };

  const handlePresenceModalClose = () => {
    setIsPresenceModalOpen(false);
    setViewingStudentPresence(null);
    setError("");
  };

  const handleJustifyClick = (studentId, date) => {
    setJustifyingAbsence({ studentId, date });
    setJustificationText("");
    setError("");
    setIsJustifyModalOpen(true);
  };

  const handleJustifyModalClose = () => {
    setIsJustifyModalOpen(false);
    setJustifyingAbsence(null);
    setJustificationText("");
  };

  const handleJustificationSubmit = async (e) => {
    e.preventDefault();
    if (!justificationText.trim()) {
      setError("Le motif de la justification ne peut pas être vide.");
      return;
    }
    try {
      await api.parent.submitJustification({
        ...justifyingAbsence,
        justificationText,
      });
      setSuccessMessage("Justification soumise avec succès !");
      handleJustifyModalClose();
      // Rafraîchir la liste des présences pour voir le nouveau statut "pending"
      await handleViewPresenceClick(justifyingAbsence.studentId);
    } catch (err) {
      setError(
        "Erreur lors de la soumission. " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <h2>Chargement...</h2>
      </div>
    );
  }

  if (error && !isPresenceModalOpen && !isJustifyModalOpen) {
    return <div className="page-container error-message">{error}</div>;
  }

  return (
    <div className="page-container parent-dashboard">
      <div className="dashboard-header">
        <h1>Tableau de Bord Parent</h1>
        <div className="header-actions">
          <Notifications />
          <Link to="/profile" className="btn btn-info">
            Profil ({user?.username})
          </Link>
          <button onClick={logout} className="btn btn-danger">
            Déconnexion
          </button>
        </div>
      </div>

      {successMessage && <p className="success-message">{successMessage}</p>}

      <h2>Mes Enfants</h2>
      {children.length === 0 ? (
        <div className="card">
          <p>Aucun enfant n'est actuellement associé à votre compte.</p>
        </div>
      ) : (
        <div className="children-grid">
          {children.map((child) => (
            <div key={child.id} className="card child-card">
              <h3>
                {child.first_name} {child.last_name}
              </h3>
              <p>Classe : {child.class_name || "Non assignée"}</p>
              <button
                className="btn btn-primary"
                onClick={() => handleViewPresenceClick(child.id)}
              >
                Voir l'historique des présences
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Presence History Modal */}
      {isPresenceModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content presence-modal-content">
            {presenceLoading ? (
              <h2>Chargement de l'historique...</h2>
            ) : viewingStudentPresence ? (
              <>
                <h2>
                  Historique de {viewingStudentPresence.student.first_name}{" "}
                  {viewingStudentPresence.student.last_name}
                </h2>
                {viewingStudentPresence.presences.length > 0 ? (
                  <table className="presence-history-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Statut</th>
                        <th>Justification</th>
                        <th>Statut Justification</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewingStudentPresence.presences.map((p, index) => (
                        <tr key={index}>
                          <td>
                            {new Date(p.date).toLocaleDateString("fr-FR")}
                          </td>
                          <td>
                            <span className={`status-badge status-${p.status}`}>
                              {statusTranslations[p.status] || p.status}
                            </span>
                          </td>
                          <td>
                            {p.justification_text || (
                              <span className="no-justification">Aucune</span>
                            )}
                          </td>
                          <td>
                            {p.justification_status ? (
                              <span
                                className={`status-badge status-${p.justification_status}`}
                              >
                                {statusTranslations[p.justification_status] ||
                                  p.justification_status}
                              </span>
                            ) : (
                              <span className="no-justification">N/A</span>
                            )}
                          </td>
                          <td className="justification-actions">
                            {(p.status === "absent" ||
                              p.status === "late") &&
                              !p.justification_status && (
                                <button
                                  className="btn btn-sm btn-info"
                                  onClick={() =>
                                    handleJustifyClick(
                                      viewingStudentPresence.student.id,
                                      p.date
                                    )
                                  }
                                >Justifier</button>
                              )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p>Aucun historique d'absence ou de retard pour cet élève.</p>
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
              </>
            ) : null}
            {error && <p className="error-message">{error}</p>}
          </div>
        </div>
      )}

      {/* Justification Submission Modal */}
      {isJustifyModalOpen && justifyingAbsence && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>
              Justifier l'absence du{" "}
              {new Date(justifyingAbsence.date).toLocaleDateString("fr-FR")}
            </h2>
            <form onSubmit={handleJustificationSubmit}>
              {error && <p className="error-message">{error}</p>}
              <div className="form-group">
                <label htmlFor="justificationText">Motif :</label>
                <textarea
                  id="justificationText"
                  value={justificationText}
                  onChange={(e) => setJustificationText(e.target.value)}
                  rows="4"
                  required
                  placeholder="Veuillez entrer le motif de l'absence ou du retard..."
                ></textarea>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleJustifyModalClose}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Soumettre
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParentDashboard;
