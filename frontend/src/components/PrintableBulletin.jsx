import React, { useState, useEffect } from 'react';
import api from '../services/api';
import './PrintableBulletin.css';

const PrintableBulletin = ({ student }) => {
    const [subjects, setSubjects] = useState([]);
    const [grades, setGrades] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!student || !student.class_id) {
            setError('Informations sur la classe de l\'élève manquantes.');
            setLoading(false);
            return;
        }

        const fetchData = async () => {
            try {
                const classId = student.class_id;
                // On récupère toutes les données nécessaires en parallèle
                const [subjectsData, gradesData] = await Promise.all([
                    api.teacher.getSubjectsForClass(classId),
                    api.teacher.getGradesForClass(classId) // Récupère toutes les notes/commentaires de la classe
                ]);

                setSubjects(subjectsData);

                // Filtrer les notes et commentaires pour ne garder que ceux de l\'élève sélectionné
                const studentGrades = gradesData.filter(g => g.student_id === student.id);
                setGrades(studentGrades);

            } catch (err) {
                console.error("Erreur de chargement des données du bulletin:", err);
                setError('Impossible de charger les données du bulletin.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [student]);

    // Extraire le commentaire général (il est le même pour toutes les notes de l\'élève)
    const generalComment = grades.length > 0 ? grades[0].comment : '';

    const gradesBySubject = grades.reduce((acc, grade) => {
        acc[grade.subject_id] = grade.grade;
        return acc;
    }, {});


    if (loading) return <p>Chargement du bulletin...</p>;
    if (error) return <p className="error-message">{error}</p>;

    return (
        <div className="bulletin-printable-content">
            <header className="bulletin-header">
                <h2>Bulletin de Notes</h2>
                <div className="student-info">
                    <p><strong>Élève :</strong> {student.first_name} {student.last_name}</p>
                    <p><strong>Classe :</strong> {student.class_name}</p>
                </div>
            </header>

            <table className="grades-table-printable">
                <thead>
                    <tr>
                        <th>Matière</th>
                        <th>Note</th>
                    </tr>
                </thead>
                <tbody>
                    {subjects.length > 0 ? subjects.map(subject => (
                        <tr key={subject.id}>
                            <td>{subject.name}</td>
                            <td>{gradesBySubject[subject.id] || 'N/A'}</td>
                        </tr>
                    )) : (
                        <tr>
                            <td colSpan="2">Aucune matière trouvée pour cette classe.</td>
                        </tr>
                    )}
                </tbody>
            </table>

            {generalComment && (
                <div className="comment-section-printable">
                    <h4>Commentaire général</h4>
                    <p>{generalComment}</p>
                </div>
            )}

            <footer className="bulletin-footer">
                <p>Date d\'émission : {new Date().toLocaleDateString()}</p>
            </footer>
        </div>
    );
};

export default PrintableBulletin;
