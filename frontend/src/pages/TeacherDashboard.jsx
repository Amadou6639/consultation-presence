import React, { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Notifications from "../components/Notifications";
import BulletinDeNote from "../components/BulletinDeNote"; // Importer le composant
import "./TeacherDashboard.css";

const TeacherDashboard = () => {
  const [dashboardData, setDashboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user, logout } = useAuth();

  // États pour la gestion des présences
  const [currentDate, setCurrentDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [presences, setPresences] = useState({});
  const [classStates, setClassStates] = useState({});

  // Nouvel état pour gérer l'onglet actif pour chaque classe
  const [activeTabs, setActiveTabs] = useState({}); // { [classId]: 'presence' | 'bulletin' }

  const handleTabChange = (classId, tab) => {
    setActiveTabs((prev) => ({ ...prev, [classId]: tab }));
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const data = await api.teacher.getDashboard();
        setDashboardData(data);
      } catch (err) {
        setError(
          "Impossible de charger les données. " +
            (err.response?.data?.message || err.message)
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const fetchPresenceForDate = useCallback(
    async (date) => {
      if (dashboardData.length === 0) return;

      const presencePromises = dashboardData.map((classe) =>
        api.teacher
          .getPresence(classe.id, date)
          .then((data) => ({ classId: classe.id, presences: data }))
          .catch((err) => {
            console.error(`Erreur de présence pour la classe ${classe.id}:`, err);
            return { classId: classe.id, presences: {} };
          })
      );

      const results = await Promise.all(presencePromises);
      const newPresences = results.reduce((acc, result) => {
        acc[result.classId] = result.presences;
        return acc;
      }, {});
      setPresences(newPresences);
    },
    [dashboardData]
  );

  useEffect(() => {
    fetchPresenceForDate(currentDate);
  }, [currentDate, fetchPresenceForDate]);

  const handlePresenceChange = (classId, studentId, status) => {
    setPresences((prev) => ({
      ...prev,
      [classId]: {
        ...prev[classId],
        [studentId]: status,
      },
    }));
  };

  const handleSubmitPresence = async (e, classId) => {
    e.preventDefault();
    setClassStates((prev) => ({
      ...prev,
      [classId]: { loading: true, error: "", success: "" },
    }));

    const presenceDataForClass = presences[classId];
    if (!presenceDataForClass) {
      setClassStates((prev) => ({
        ...prev,
        [classId]: {
          loading: false,
          error: "Aucune donnée de présence à soumettre.",
          success: "",
        },
      }));
      return;
    }

    try {
      await api.teacher.submitPresence(
        classId,
        currentDate,
        presenceDataForClass
      );
      setClassStates((prev) => ({
        ...prev,
        [classId]: {
          loading: false,
          error: "",
          success: "Présences enregistrées avec succès !",
        },
      }));
      setTimeout(
        () =>
          setClassStates((prev) => ({
            ...prev,
            [classId]: { ...prev[classId], success: "" },
          })),
        3000
      );
    } catch (err) {
      setClassStates((prev) => ({
        ...prev,
        [classId]: {
          loading: false,
          error: err.response?.data?.message || "Erreur lors de la sauvegarde.",
          success: "",
        },
      }));
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <h2>Chargement...</h2>
      </div>
    );
  }

  if (error) {
    return <div className="page-container error-message">{error}</div>;
  }

  return (
    <div className="page-container teacher-dashboard">
      <div className="dashboard-header">
        <h1>Mon Tableau de Bord</h1>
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

      <div className="card date-selector-card">
        <label htmlFor="presence-date">Date de la feuille d'appel :</label>
        <input
          type="date"
          id="presence-date"
          value={currentDate}
          onChange={(e) => setCurrentDate(e.target.value)}
        />
      </div>

      {dashboardData.length === 0 ? (
        <div className="card">
          <p>Aucune classe ne vous est assignée pour le moment.</p>
        </div>
      ) : (
        dashboardData.map((classe) => {
          const currentTab = activeTabs[classe.id] || 'presence';
          return (
            <div key={classe.id} className="card class-card">
              <h2>Classe: {classe.name}</h2>
              <div className="tab-navigation">
                <button
                  className={`tab-button ${currentTab === 'presence' ? 'active' : ''}`}
                  onClick={() => handleTabChange(classe.id, 'presence')}
                >
                  Feuille d'appel
                </button>
                <button
                  className={`tab-button ${currentTab === 'bulletin' ? 'active' : ''}`}
                  onClick={() => handleTabChange(classe.id, 'bulletin')}
                >
                  Bulletin de Notes
                </button>
              </div>

              {currentTab === 'presence' && (
                <form
                  className="tab-content"
                  onSubmit={(e) => handleSubmitPresence(e, classe.id)}
                >
                  {classe.students && classe.students.length > 0 ? (
                    <table className="presence-table">
                      <thead>
                        <tr>
                          <th>Élève</th>
                          <th>Présent(e)</th>
                          <th>Absent(e)</th>
                          <th>En retard</th>
                        </tr>
                      </thead>
                      <tbody>
                        {classe.students.map((student) => (
                          <tr key={student.id}>
                            <td>
                              {student.first_name} {student.last_name}
                            </td>
                            {["present", "absent", "late"].map((status) => (
                              <td key={status}>
                                <input
                                  type="radio"
                                  name={`presence-${student.id}`}
                                  value={status}
                                  checked={presences[classe.id]?.[student.id] === status}
                                  onChange={() =>
                                    handlePresenceChange(classe.id, student.id, status)
                                  }
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p>Aucun élève dans cette classe.</p>
                  )}
                  <div className="class-card-footer">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={classStates[classe.id]?.loading}
                    >
                      {classStates[classe.id]?.loading
                        ? "Sauvegarde..."
                        : "Sauvegarder les présences"}
                    </button>
                    {classStates[classe.id]?.error && (
                      <p className="error-message">{classStates[classe.id].error}</p>
                    )}
                    {classStates[classe.id]?.success && (
                      <p className="success-message">
                        {classStates[classe.id].success}
                      </p>
                    )}
                  </div>
                </form>
              )}

              {currentTab === 'bulletin' && (
                <div className="tab-content">
                  <BulletinDeNote classId={classe.id} />
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};

export default TeacherDashboard;
