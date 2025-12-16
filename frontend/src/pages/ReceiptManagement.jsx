import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./ReceiptManagement.css";

const ReceiptManagement = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generationData, setGenerationData] = useState({
    month: "",
    year: new Date().getFullYear(),
    amount_due: "",
  });

  const loadStudentsWithReceipts = async () => {
    try {
      setLoading(true);
      const data = await api.admin.getStudentsWithReceipts();
      setStudents(data);
    } catch (err) {
      setError("Impossible de charger la liste des élèves et de leurs reçus.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudentsWithReceipts();
  }, []);

  const handleStatusChange = async (studentId, receiptId, newStatus) => {
    if (!receiptId) {
      alert("Aucun reçu n'existe pour cet élève. Créez-en un d'abord.");
      return;
    }

    try {
      await api.admin.updateReceiptStatus(receiptId, newStatus);
      // Mettre à jour l'état local pour refléter le changement
      setStudents((prevStudents) =>
        prevStudents.map((student) => {
          if (student.id === studentId) {
            return { ...student, payment_status: newStatus };
          }
          return student;
        })
      );
      alert("Statut du paiement mis à jour avec succès !");
    } catch (err) {
      console.error("Erreur lors de la mise à jour du statut:", err);
      alert("Une erreur est survenue lors de la mise à jour.");
    }
  };

  const handleGenerateReceipts = async (e) => {
    e.preventDefault();
    const { month, year, amount_due } = generationData;
    if (!month || !year || !amount_due) {
      alert("Veuillez remplir tous les champs pour générer les reçus.");
      return;
    }

    try {
      const response = await api.admin.generateMonthlyReceipts(generationData);
      alert(response.message);
      setShowGenerateModal(false);
      loadStudentsWithReceipts(); // Recharger les données
    } catch (err) {
      console.error("Erreur lors de la génération des reçus:", err);
      alert(err.response?.data?.message || "Une erreur est survenue.");
    }
  };

  const getStatusClassName = (status) => {
    switch (status) {
      case "paid":
        return "status-paid";
      case "partial":
        return "status-partial";
      case "pending":
        return "status-pending";
      default:
        return "status-unknown";
    }
  };

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Gestion des Reçus de Paiement</h1>
        <div>
          <button
            className="btn btn-primary"
            onClick={() => setShowGenerateModal(true)}
          >
            Générer les Reçus du Mois
          </button>
          <Link to="/dashboard" className="btn btn-secondary" style={{ marginLeft: '10px' }}>
            Retour au Tableau de Bord
          </Link>
        </div>
      </div>

      {showGenerateModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <h2>Générer les Reçus Mensuels</h2>
            <form onSubmit={handleGenerateReceipts}>
              <div className="form-group">
                <label>Mois</label>
                <select
                  className="form-control"
                  value={generationData.month}
                  onChange={(e) =>
                    setGenerationData({ ...generationData, month: e.target.value })
                  }
                  required
                >
                  <option value="" disabled>Sélectionner un mois</option>
                  {[
                    "January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"
                  ].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Année</label>
                <input
                  type="number"
                  className="form-control"
                  value={generationData.year}
                  onChange={(e) =>
                    setGenerationData({ ...generationData, year: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Montant à Payer (FCFA)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={generationData.amount_due}
                  onChange={(e) =>
                    setGenerationData({ ...generationData, amount_due: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  Générer
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowGenerateModal(false)}
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && <p className="error-message">{error}</p>}

      <div className="card">
        {loading ? (
          <p>Chargement des élèves...</p>
        ) : (
          <table className="receipt-table">
            <thead>
              <tr>
                <th>Prénom</th>
                <th>Nom</th>
                <th>Classe</th>
                <th>Mois du Reçu</th>
                <th>Statut Paiement</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td data-label="Prénom">{student.first_name}</td>
                  <td data-label="Nom">{student.last_name}</td>
                  <td data-label="Classe">{student.class_name || "N/A"}</td>
                  <td data-label="Mois du Reçu">
                    {student.month && student.year
                      ? `${student.month} ${student.year}`
                      : "N/A"}
                  </td>
                  <td data-label="Statut Paiement">
                    <span
                      className={`status-badge ${getStatusClassName(
                        student.payment_status
                      )}`}
                    >
                      {student.payment_status || "N/A"}
                    </span>
                  </td>
                  <td data-label="Actions" className="receipt-actions">
                    <select
                      value={student.payment_status || ""}
                      onChange={(e) =>
                        handleStatusChange(
                          student.id,
                          student.receipt_id,
                          e.target.value
                        )
                      }
                      disabled={!student.receipt_id}
                      className="form-control form-control-sm"
                    >
                      <option value="" disabled>
                        Changer statut
                      </option>
                      <option value="pending">En attente</option>
                      <option value="partial">Partiel</option>
                      <option value="paid">Payé</option>
                    </select>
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

export default ReceiptManagement;