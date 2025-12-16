import React from "react";
import "./ReceiptDetailModal.css";

const ReceiptDetailModal = ({ receipt, onClose }) => {
  if (!receipt) {
    return null;
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Détails du Reçu</h2>
          <button onClick={onClose} className="close-button">
            &times;
          </button>
        </div>
        <div className="modal-body">
          <p>
            <strong>ID du Reçu :</strong> {receipt.id}
          </p>
          <p>
            <strong>Nom de l'Élève :</strong> {receipt.studentName}
          </p>
          <p>
            <strong>Montant Payé :</strong>{" "}
            {receipt.amount.toLocaleString("fr-FR")} FCFA
          </p>
          <p>
            <strong>Date de Paiement :</strong>{" "}
            {new Date(receipt.date).toLocaleDateString("fr-FR")}
          </p>
          <p>
            <strong>Statut :</strong>{" "}
            <span className={`status-badge status-${receipt.status}`}>
              {receipt.status}
            </span>
          </p>
          {/* Vous pouvez ajouter d'autres détails ici si nécessaire */}
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn btn-secondary">
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReceiptDetailModal;
