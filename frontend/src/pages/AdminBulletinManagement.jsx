import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import BulletinModal from '../components/BulletinModal'; // Importer la modale
import './AdminBulletinManagement.css';

const AdminBulletinManagement = () => {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // États pour la gestion de la modale
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        const fetchStudents = async () => {
            try {
                const allStudents = await api.admin.getAllStudents();
                setStudents(allStudents);
            } catch (err) {
                setError('Impossible de charger la liste des élèves.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchStudents();
    }, []);

    const filteredStudents = useMemo(() => {
        if (!searchTerm) {
            return students;
        }
        return students.filter(student =>
            `${student.first_name} ${student.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            student.class_name?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [students, searchTerm]);
    
    const handleShowBulletin = (student) => {
        setSelectedStudent(student);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedStudent(null);
    };

    return (
        <div className="page-container">
            <div className="dashboard-header">
                <h1>Consultation des Bulletins</h1>
            </div>

            <div className="card">
                <div className="form-group">
                    <label htmlFor="search-student">Rechercher un élève :</label>
                    <input
                        type="text"
                        id="search-student"
                        placeholder="Nom de l'élève ou de la classe..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="card">
                {loading && <p>Chargement des élèves...</p>}
                {error && <p className="error-message">{error}</p>}
                {!loading && !error && (
                    <table className="students-table">
                        <thead>
                            <tr>
                                <th>Nom de l'élève</th>
                                <th>Classe</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStudents.length > 0 ? (
                                filteredStudents.map(student => (
                                    <tr key={student.id}>
                                        <td>{student.first_name} {student.last_name}</td>
                                        <td>{student.class_name || 'Non assigné'}</td>
                                        <td>
                                            <button 
                                                className="btn btn-primary btn-sm"
                                                onClick={() => handleShowBulletin(student)}
                                            >
                                                Voir le bulletin
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="3">Aucun élève trouvé.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {isModalOpen && (
                <BulletinModal student={selectedStudent} onClose={handleCloseModal} />
            )}
        </div>
    );
};

export default AdminBulletinManagement;
