import React from 'react';
import PrintableBulletin from './PrintableBulletin';
import './BulletinModal.css';

const BulletinModal = ({ student, onClose }) => {
    if (!student) return null;

    const handlePrint = () => {
        // La CSS @media print dans PrintableBulletin.css se chargera du reste
        window.print();
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header no-print">
                    <h3>Bulletin de {student.first_name} {student.last_name}</h3>
                    <button onClick={onClose} className="close-button">&times;</button>
                </div>
                
                <div className="modal-body printable-area">
                    <PrintableBulletin student={student} />
                </div>

                <div className="modal-footer no-print">
                    <button onClick={onClose} className="btn btn-secondary">Fermer</button>
                    <button onClick={handlePrint} className="btn btn-primary">Imprimer</button>
                </div>
            </div>
        </div>
    );
};

export default BulletinModal;
