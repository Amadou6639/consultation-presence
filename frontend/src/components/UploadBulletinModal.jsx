import React, { useState } from 'react';
import api from '../services/api';
import './UploadBulletinModal.css';

const UploadBulletinModal = ({ student, onClose, onUploadSuccess }) => {
    const [file, setFile] = useState(null);
    const [trimester, setTrimester] = useState('');
    const [year, setYear] = useState(new Date().getFullYear());
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file || !trimester || !year) {
            setError('Veuillez remplir tous les champs et sélectionner un fichier.');
            return;
        }

        const formData = new FormData();
        formData.append('bulletin', file);
        formData.append('student_id', student.id);
        formData.append('trimester', trimester);
        formData.append('year', year);

        setLoading(true);
        setError('');

        try {
            await api.admin.uploadBulletin(formData);
            onUploadSuccess();
            onClose();
        } catch (err) {
            setError('Erreur lors de l\'envoi du bulletin. Veuillez réessayer.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>Téléverser un bulletin pour {student.first_name} {student.last_name}</h3>
                    <button onClick={onClose} className="close-button">&times;</button>
                </div>
                
                <form onSubmit={handleSubmit} className="modal-body">
                    {error && <p className="error-message">{error}</p>}
                    
                    <div className="form-group">
                        <label htmlFor="trimester">Trimestre</label>
                        <select 
                            id="trimester" 
                            value={trimester} 
                            onChange={(e) => setTrimester(e.target.value)}
                            required
                        >
                            <option value="">Sélectionner un trimestre</option>
                            <option value="1">Trimestre 1</option>
                            <option value="2">Trimestre 2</option>
                            <option value="3">Trimestre 3</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="year">Année Scolaire</label>
                        <input 
                            type="number" 
                            id="year" 
                            value={year} 
                            onChange={(e) => setYear(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="bulletin-file">Fichier du bulletin (PDF)</label>
                        <input 
                            type="file" 
                            id="bulletin-file" 
                            accept=".pdf"
                            onChange={handleFileChange} 
                            required 
                        />
                    </div>

                    <div className="modal-footer">
                        <button type="button" onClick={onClose} className="btn btn-secondary" disabled={loading}>
                            Annuler
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Téléversement...' : 'Téléverser'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UploadBulletinModal;
