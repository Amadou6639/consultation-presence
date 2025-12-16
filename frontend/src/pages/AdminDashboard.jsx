import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./AdminDashboard.css";
import {
  FaUsers,
  FaChalkboardTeacher,
  FaUserGraduate,
  FaSchool,
  FaFileMedicalAlt,
  FaUserCog,
  FaRegFileAlt,
  FaReceipt,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await api.admin.getStats();
        setStats(data);
      } catch (error) {
        console.error("Impossible de charger les statistiques", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const StatCard = ({ title, value, link, linkText, icon }) => (
    <div className="stat-card">
      <div className="stat-card-icon">{icon}</div>
      <div className="stat-card-info">
        <h3>{title}</h3>
        {loading ? <p>...</p> : <p className="stat-value">{value ?? "0"}</p>}
        {link && (
          <Link to={link} className="stat-link">
            {linkText}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Tableau de Bord Administrateur</h1>
        <div className="header-actions">
          <Link to="/profile" className="profile-link">
            <img
              src={user?.profile_picture_url || "/default-avatar.png"}
              alt="Avatar"
              className="header-avatar"
            />
            <span>{user?.username}</span>
          </Link>
          <button onClick={logout} className="btn btn-danger">
            Déconnexion
          </button>
        </div>
      </div>
      <div className="stats-grid">
        <StatCard
          title="Utilisateurs"
          value={stats?.usersCount}
          link="/admin/users"
          linkText="Gérer les utilisateurs"
          icon={<FaUsers />}
        />
        <StatCard
          title="Enseignants"
          value={stats?.teachersCount}
          link="/admin/users?role=teacher"
          linkText="Gérer les enseignants"
          icon={<FaChalkboardTeacher />}
        />
        <StatCard
          title="Élèves"
          value={stats?.studentsCount}
          link="/admin/students"
          linkText="Gérer les élèves"
          icon={<FaUserGraduate />}
        />
        <StatCard
          title="Classes"
          value={stats?.classesCount}
          link="/admin/classes"
          linkText="Gérer les classes"
          icon={<FaSchool />}
        />
      </div>

      <h2>Actions Rapides</h2>
      <div className="actions-grid">
        <Link to="/admin/justifications" className="action-card">
          <FaFileMedicalAlt className="action-card-icon" />
          <div className="action-card-content">
            <h4>Gérer les Justifications</h4>
            <p>
              Approuver ou rejeter les justifications soumises par les parents.
            </p>
          </div>
        </Link>
        <Link to="/admin/users" className="action-card">
          <FaUserCog className="action-card-icon" />
          <div className="action-card-content">
            <h4>Gestion des Utilisateurs</h4>
            <p>
              Ajouter, modifier ou supprimer des comptes enseignants et parents.
            </p>
          </div>
        </Link>
        <Link to="/admin/bulletins" className="action-card">
          <FaRegFileAlt className="action-card-icon" />
          <div className="action-card-content">
            <h4>Gérer les Bulletins</h4>
            <p>Consulter et gérer les bulletins des élèves.</p>
          </div>
        </Link>
        <Link to="/admin/receipts" className="action-card">
          <FaReceipt className="action-card-icon" />
          <div className="action-card-content">
            <h4>Gérer les Reçus</h4>
            <p>Gérer les reçus de paiement des frais de scolarité.</p>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;
