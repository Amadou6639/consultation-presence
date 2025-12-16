import React, { useState, useEffect } from 'react';
import api from '../services/api';
import './BulletinDeNote.css';

const BulletinDeNote = ({ classId }) => {
    const [students, setStudents] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [grades, setGrades] = useState({}); // { studentId: { subjectId: grade } }
    const [comments, setComments] = useState({}); // { studentId: comment }
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [studentsData, subjectsData, gradesData] = await Promise.all([
                    api.teacher.getStudentsForClass(classId),
                    api.teacher.getSubjectsForClass(classId),
                    api.teacher.getGradesForClass(classId)
                ]);

                setStudents(studentsData);
                setSubjects(subjectsData);
                
                // Organiser les notes et commentaires
                const initialGrades = {};
                const initialComments = {};
                gradesData.forEach(grade => {
                    if (!initialGrades[grade.student_id]) {
                        initialGrades[grade.student_id] = {};
                    }
                    initialGrades[grade.student_id][grade.subject_id] = grade.grade;
                    initialComments[grade.student_id] = grade.comment || '';
                });
                setGrades(initialGrades);
                setComments(initialComments);

            } catch (err) {
                setError('Impossible de charger les données du bulletin.');
            } finally {
                setLoading(false);
            }
        };

        if (classId) {
            fetchData();
        }
    }, [classId]);

    const handleGradeChange = (studentId, subjectId, value) => {
        const newGrades = { ...grades };
        if (!newGrades[studentId]) {
            newGrades[studentId] = {};
        }
        newGrades[studentId][subjectId] = value;
        setGrades(newGrades);
    };

    const handleCommentChange = (studentId, value) => {
        setComments({ ...comments, [studentId]: value });
    };

    const handleSaveGrades = async (studentId) => {
        try {
            const studentGrades = grades[studentId] || {};
            const studentComment = comments[studentId] || '';
            await api.teacher.saveGradesForStudent(classId, studentId, studentGrades, studentComment);
            alert('Notes enregistrées avec succès !');
        } catch (err) {
            alert('Erreur lors de la sauvegarde des notes.');
        }
    };

    if (loading) return <p>Chargement du bulletin...</p>;
    if (error) return <p className="error-message">{error}</p>;

    return (
        <div className="bulletin-container">
            <h3>Bulletin de notes</h3>
            {students.length === 0 ? (
                <p>Aucun élève dans cette classe.</p>
            ) : (
                students.map(student => (
                    <div key={student.id} className="student-bulletin">
                        <h4>{student.first_name} {student.last_name}</h4>
                        <table className="grades-table">
                            <thead>
                                <tr>
                                    <th>Matière</th>
                                    <th>Note</th>
                                </tr>
                            </thead>
                            <tbody>
                                {subjects.map(subject => (
                                    <tr key={subject.id}>
                                        <td>{subject.name}</td>
                                        <td>
                                            <input
                                                type="number"
                                                min="0"
                                                max="20"
                                                step="0.1"
                                                value={grades[student.id]?.[subject.id] || ''}
                                                onChange={(e) => handleGradeChange(student.id, subject.id, e.target.value)}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="comment-section">
                            <label>Commentaire général :</label>
                            <textarea
                                value={comments[student.id] || ''}
                                onChange={(e) => handleCommentChange(student.id, e.target.value)}
                                placeholder="Appréciation sur le travail de l'élève..."
                            ></textarea>
                        </div>
                        <button onClick={() => handleSaveGrades(student.id)} className="btn btn-primary">
                            Enregistrer pour {student.first_name}
                        </button>
                    </div>
                ))
            )}
        </div>
    );
};

export default BulletinDeNote;
