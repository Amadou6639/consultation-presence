import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./Notifications.css";
import { FaBell } from "react-icons/fa";

const Notifications = () => {
  const { notifications, fetchNotifications } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleNotificationClick = async (notification) => {
    setIsOpen(false);
    // Marquer comme lue si elle ne l'est pas déjà
    if (!notification.is_read) {
      try {
        await api.notifications.markAsRead([notification.id]);
        fetchNotifications(); // Re-fetch pour mettre à jour l'état global
      } catch (error) {
        console.error("Impossible de marquer la notification comme lue", error);
      }
    }
    // Naviguer vers le lien s'il existe
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;
    try {
      await api.notifications.markAsRead([]); // Tableau vide pour tout marquer
      fetchNotifications();
    } catch (error) {
      console.error("Impossible de marquer tout comme lu", error);
    }
  };

  return (
    <div className="notifications-container">
      <button onClick={() => setIsOpen(!isOpen)} className="notifications-bell">
        <FaBell />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount}</span>
        )}
      </button>
      {isOpen && (
        <div className="notifications-dropdown">
          <div className="notifications-header">
            <h3>Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllAsRead} className="mark-all-read">
                Tout marquer comme lu
              </button>
            )}
          </div>
          <div className="notifications-list">
            {notifications.length > 0 ? (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${
                    !notification.is_read ? "unread" : ""
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <p>{notification.message}</p>
                  <small>
                    {new Date(notification.created_at).toLocaleString("fr-FR")}
                  </small>
                </div>
              ))
            ) : (
              <div className="no-notifications">
                <p>Aucune notification</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
