const db = require("../config/db");

// @desc    Récupérer les notifications pour l'utilisateur connecté
// @route   GET /api/notifications/
// @access  Privé
const getNotifications = async (req, res) => {
  const userId = req.user.id;
  try {
    // Récupère les 50 dernières notifications, lues ou non, pour l'historique
    const [notifications] = await db.query(
      "SELECT id, message, link, created_at, is_read FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
      [userId]
    );
    res.json(notifications);
  } catch (error) {
    console.error("Erreur lors de la récupération des notifications:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Marquer une ou plusieurs notifications comme lues
// @route   POST /api/notifications/mark-read
// @access  Privé
const markAsRead = async (req, res) => {
  const userId = req.user.id;
  const { ids } = req.body; // `ids` est un tableau d'IDs de notification

  if (!Array.isArray(ids)) {
    return res.status(400).json({ message: "Le corps de la requête doit contenir un tableau d'IDs." });
  }

  try {
    if (ids.length === 0) {
      // Si le tableau est vide, marquer toutes les notifications non lues comme lues
      await db.query("UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0", [userId]);
    } else {
      // Sinon, marquer les notifications spécifiées comme lues
      await db.query(
        "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND id IN (?)",
        [userId, ids]
      );
    }
    res.status(200).json({ message: "Notifications marquées comme lues." });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la notification:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
};
