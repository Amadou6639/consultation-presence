const db = require("../config/db");

// @desc    Obtenir les enfants associés au parent connecté
// @route   GET /api/parent/children
// @access  Privé (Parent)
const getChildren = async (req, res) => {
  const parentId = req.user.id;
  try {
    const [children] = await db.query(
      `SELECT s.id, s.first_name, s.last_name, c.name as class_name
       FROM students s
       LEFT JOIN classes c ON s.class_id = c.id
       WHERE s.parent_user_id = ?
       ORDER BY s.first_name`,
      [parentId]
    );
    res.json(children);
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des enfants du parent:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Obtenir l'historique de présence d'un enfant spécifique
// @route   GET /api/parent/children/:studentId/presence
// @access  Privé (Parent)
const getChildPresence = async (req, res) => {
  const parentId = req.user.id;
  const { studentId } = req.params;

  try {
    // Sécurité : Vérifier que l'élève appartient bien au parent connecté
    const [studentRows] = await db.query(
      "SELECT id, first_name, last_name FROM students WHERE id = ? AND parent_user_id = ?",
      [studentId, parentId]
    );

    if (studentRows.length === 0) {
      return res
        .status(403)
        .json({ message: "Accès non autorisé à cet élève." });
    }
    const student = studentRows[0];
  console.log("Student found:", student); // Added logging

    // Récupérer l'historique (absences et retards) avec les justifications
    const [presenceRows] = await db.query(
      `SELECT
         p.date, p.status, j.justification_text, j.status as justification_status
       FROM presence p
       LEFT JOIN justifications j ON p.student_id = j.student_id AND p.date = j.date
       WHERE p.student_id = ? AND p.status != 'present'
       ORDER BY p.date DESC
       LIMIT 100`,
      [studentId]
    );

    console.log("Presence rows:", presenceRows); // Added logging
    res.json({ student, presences: presenceRows });
  } catch (error) {
    console.error("Erreur lors de la récupération des présences:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Soumettre une justification pour une absence/retard
// @route   POST /api/parent/justify
// @access  Privé (Parent)
const submitJustification = async (req, res) => {
  const parentId = req.user.id;
  const { studentId, date, justificationText } = req.body;

  console.log("Justification submission attempt:", { // Added logging
    parentId,
    studentId,
    date,
    justificationText,
  });
  if (!studentId || !date || !justificationText) {
    return res
      .status(400)
      .json({ message: "Données de justification incomplètes." });
  }

  try {
    // Sécurité : Vérifier que l'élève appartient bien au parent connecté
    const [studentRows] = await db.query(
      "SELECT id FROM students WHERE id = ? AND parent_user_id = ?",
      [studentId, parentId]
    );

    if (studentRows.length === 0) {
      return res
        .status(403)
        .json({ message: "Accès non autorisé à cet élève." });
    }
    // La vérification de la présence existante a été supprimée pour permettre aux parents de soumettre
    // des justifications de manière proactive (par exemple, pour une absence future).
    // L'administrateur examinera la justification.
    console.log("Student authorized for parent"); // Added logging

    // L'ancienne logique de vérification de la présence a été supprimée.
    // // Sécurité : Vérifier qu'il y a bien une absence ou un retard à justifier pour cette date
    // const [presenceRows] = await db.query(
    //   "SELECT status FROM presence WHERE student_id = ? AND date = ? AND status != 'present'",
    //   [studentId, date]
    // );
    //
    // if (presenceRows.length === 0) {
    //   console.log("No absence or tardiness found for this date."); // Added logging
    //   return res.status(404).json({
    //     message: "Aucune absence ou retard à justifier pour cette date.",
    //   });
    // }

    // Correction du format de la date pour correspondre au type DATE de SQL
    const formattedDate = new Date(date).toISOString().slice(0, 10);

    // Insérer ou mettre à jour la justification
    await db.query(
      `INSERT INTO justifications (student_id, date, justification_text, status, submitted_at)
       VALUES (?, ?, ?, 'pending', NOW())
       ON DUPLICATE KEY UPDATE justification_text = VALUES(justification_text), status = 'pending', submitted_at = NOW()`,
      [studentId, formattedDate, justificationText]
    );
    console.log("Justification submitted to database"); // Added logging

    // --- Début de l'ajout ---
    // Créer une notification pour les administrateurs
    const [[parent]] = await db.query("SELECT username FROM users WHERE id = ?", [parentId]);
    const [[student]] = await db.query("SELECT first_name, last_name FROM students WHERE id = ?", [studentId]);

    const message = `Nouvelle justification de ${parent.username} pour ${student.first_name} ${student.last_name}.`;

    // Récupérer tous les administrateurs pour leur envoyer une notification
    const [admins] = await db.query("SELECT id FROM users WHERE role = 'admin'");

    if (admins.length > 0) {
      const notificationValues = admins.map(admin => [
        admin.id,
        message,
        '/admin/justifications' // Lien direct vers la page de gestion
      ]);
      await db.query("INSERT INTO notifications (user_id, message, link) VALUES ?", [notificationValues]);
    }
    // --- Fin de l'ajout ---

    res.status(200).json({ message: "Justification soumise avec succès." });
  } catch (error) {
    console.error("Erreur lors de la soumission de la justification:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Obtenir tous les reçus pour un enfant spécifique
// @route   GET /api/parent/children/:studentId/receipts
// @access  Privé (Parent)
const getChildReceipts = async (req, res) => {
  const parentId = req.user.id;
  const { studentId } = req.params;

  try {
    // Sécurité : Vérifier que l'élève appartient bien au parent connecté
    const [studentRows] = await db.query(
      "SELECT id FROM students WHERE id = ? AND parent_user_id = ?",
      [studentId, parentId]
    );

    if (studentRows.length === 0) {
      return res.status(403).json({ message: "Accès non autorisé à cet élève." });
    }

    // Récupérer tous les reçus de l'élève
    const [receipts] = await db.query(
      `SELECT id, student_id, month, year, amount_due, amount_paid, status, created_at
       FROM receipts
       WHERE student_id = ?
       ORDER BY year DESC, month DESC`,
      [studentId]
    );

    res.json(receipts);
  } catch (error) {
    console.error("Erreur lors de la récupération des reçus de l'enfant:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

module.exports = {
  getChildren,
  getChildPresence,
  submitJustification,
  getChildReceipts,
};
