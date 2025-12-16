import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./AdminJustificationManagement.css"; // Nous allons créer ce fichier CSS

const AdminJustificationManagement = () => {
  const [justifications, setJustifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [filter, setFilter] = useState("all"); // 'all', 'pending', 'approved', 'rejected'

  const fetchJustifications = async () => {
    try {
      setLoading(true);
      const data = await api.admin.getJustifications();
      setJustifications(data);
    } catch (err) {
      setError("Impossible de charger les justifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJustifications();
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const handleStatusUpdate = async (id, status) => {
    try {
      setError("");
      setSuccessMessage("");
      await api.admin.updateJustificationStatus(id, { status });
      setSuccessMessage(
        `Justification ${status === "approved" ? "approuvée" : "rejetée"}.`
      );
      setJustifications(
        justifications.map((j) => (j.id === id ? { ...j, status } : j))
      );
    } catch (err) {
      setError("Erreur lors de la mise à jour du statut.");
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "approved":
        return "status-approved";
      case "rejected":
        return "status-rejected";
      case "pending":
      default:
        return "status-pending";
    }
  };

  const filteredJustifications = justifications.filter((j) => {
    if (filter === "all") return true;
    return j.status === filter;
  });

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Gestion des Justifications</h1>
        <Link to="/dashboard" className="btn btn-secondary">
          Retour au Tableau de Bord
        </Link>
      </div>

      {error && <p className="error-message">{error}</p>}
      {successMessage && <p className="success-message">{successMessage}</p>}

      <div className="card">
        <div className="justification-filters">
          <span>Filtrer par statut :</span>
          <button
            className={`btn-filter ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            Tous
          </button>
          <button
            className={`btn-filter ${filter === "pending" ? "active" : ""}`}
            onClick={() => setFilter("pending")}
          >
            En attente
          </button>
          <button
            className={`btn-filter ${filter === "approved" ? "active" : ""}`}
            onClick={() => setFilter("approved")}
          >
            Approuvées
          </button>
          <button
            className={`btn-filter ${filter === "rejected" ? "active" : ""}`}
            onClick={() => setFilter("rejected")}
          >
            Rejetées
          </button>
        </div>

        {loading ? (
          <p>Chargement...</p>
        ) : (
          <table className="justification-table">
            <thead>
              <tr>
                <th>Date de l'absence</th>
                <th>Élève</th>
                <th>Parent</th>
                <th>Motif</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredJustifications.length > 0 ? (
                filteredJustifications.map((j) => (
                  <tr key={j.id}>
                    <td data-label="Date">
                      {new Date(j.date).toLocaleDateString("fr-FR")}
                    </td>
                    <td data-label="Élève">
                      {j.first_name} {j.last_name}
                    </td>
                    <td data-label="Parent">{j.parent_username}</td>
                    <td data-label="Motif" className="justification-text">
                      {j.justification_text || (
                        <span className="no-justification">Aucune</span>
                      )}
                    </td>
                    <td data-label="Statut">
                      <span
                        className={`status-badge ${getStatusClass(j.status)}`}
                      >
                        {j.status}
                      </span>
                    </td>
                    <td data-label="Actions" className="justification-actions">
                      {j.status === "pending" && (
                        <>
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleStatusUpdate(j.id, "approved")}
                          >
                            Approuver
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleStatusUpdate(j.id, "rejected")}
                          >
                            Rejeter
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center" }}>
                    Aucune justification à afficher pour ce filtre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminJustificationManagement;
