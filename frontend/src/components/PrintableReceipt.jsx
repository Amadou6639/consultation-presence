import React from "react";
import "./PrintableReceipt.css";

const PrintableReceipt = React.forwardRef(({ receipt }, ref) => {
  if (!receipt) return null;

  return (
    <div ref={ref} className="printable-receipt-container">
      <div className="receipt-header">
        <h1>Reçu de Paiement</h1>
        <p>Date: {new Date().toLocaleDateString("fr-FR")}</p>
      </div>
      <div className="school-info">
        <h2>Collège de la Réussite</h2>
        <p>123 Rue de l'Éducation, Dakar, Sénégal</p>
        <p>Téléphone: +221 33 800 00 00</p>
      </div>
      <div className="receipt-body">
        <h3>Détails du Paiement</h3>
        <p>
          <strong>ID du Reçu :</strong> {receipt.id}
        </p>
        <p>
          <strong>Nom de l'Élève :</strong> {receipt.studentName}
        </p>
        <p>
          <strong>Date de Paiement :</strong>{" "}
          {new Date(receipt.date).toLocaleDate-string("fr-FR")}
        </p>
        <p>
          <strong>Montant Payé :</strong>{" "}
          <span className="amount">
            {receipt.amount.toLocaleString("fr-FR")} FCFA
          </span>
        </p>
        <p>
          <strong>Statut :</strong> {receipt.status}
        </p>
      </div>
      <div className="receipt-footer">
        <p>Merci pour votre paiement.</p>
        <div className="signature-area">
          <p>Signature & Cachet de l'école</p>
        </div>
      </div>
    </div>
  );
});

export default PrintableReceipt;
