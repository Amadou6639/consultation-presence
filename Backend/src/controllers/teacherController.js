const db = require("../config/db");

// @desc    Obtenir les données du tableau de bord pour un enseignant
// @route   GET /api/teacher/dashboard
// @access  Privé (Enseignant)
const getDashboard = async (req, res) => {
  // L'ID de l'enseignant est récupéré depuis le token JWT via le middleware `protect`
  const teacherId = req.user.id;

  console.log(
    `[DEBUG] getDashboard: Recherche des classes pour l'enseignant ID: ${teacherId}`
  );
  try {
    // --- LOG DE DÉBOGAGE ---
    // Affiche le contenu complet de la table d'assignations pour voir ce qu'elle contient réellement.
    const [allAssignments] = await db.query("SELECT * FROM teacher_classes");
    console.log(
      "[DEBUG] Contenu actuel de la table teacher_classes:",
      JSON.stringify(allAssignments, null, 2)
    );

    // Étape 1: Récupérer les classes assignées à l'enseignant.
    const [classes] = await db.query(
      `SELECT c.id, c.name
       FROM classes c
       JOIN teacher_classes tc ON c.id = tc.class_id
       WHERE tc.teacher_user_id = ?
       ORDER BY c.name`,
      [teacherId]
    );

    console.log(
      `[DEBUG] getDashboard: Requête SQL exécutée. Nombre de classes trouvées: ${classes.length}`
    );

    // Si aucune classe n'est assignée, retourner un tableau vide.
    // Le frontend affichera alors le message approprié.
    if (classes.length === 0) {
      return res.json([]);
    }

    // Étape 2: Pour chaque classe, récupérer la liste des élèves.
    // Promise.all permet d'exécuter les requêtes en parallèle pour plus d'efficacité.
    const dashboardData = await Promise.all(
      classes.map(async (classe) => {
        const [students] = await db.query(
          `SELECT id, first_name, last_name
           FROM students
           WHERE class_id = ?
           ORDER BY last_name, first_name`,
          [classe.id]
        );
        // Retourner l'objet classe complet avec sa liste d'élèves,
        // correspondant à la structure attendue par le frontend.
        return { ...classe, students };
      })
    );

    // --- LOG DE DÉBOGAGE ---
    console.log(
      `[DEBUG] getDashboard: Données envoyées pour l'enseignant ID ${teacherId}:`,
      JSON.stringify(dashboardData, null, 2)
    );

    res.json(dashboardData);
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des données du tableau de bord de l'enseignant:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Obtenir la feuille de présence pour une classe à une date donnée
// @route   GET /api/teacher/presence
// @access  Privé (Enseignant)
const getPresence = async (req, res) => {
  const teacherId = req.user.id;
  const { date, classId } = req.query;

  if (!date || !classId) {
    return res
      .status(400)
      .json({ message: "La date et l'ID de la classe sont requis." });
  }

  try {
    // Sécurité : Vérifier que l'enseignant est bien assigné à cette classe
    const [assignment] = await db.query(
      "SELECT * FROM teacher_classes WHERE teacher_user_id = ? AND class_id = ?",
      [teacherId, classId]
    );

    if (assignment.length === 0) {
      return res
        .status(403)
        .json({
          message: "Vous n'êtes pas autorisé à voir les présences de cette classe.",
        });
    }

    // Récupérer les élèves de la classe et leur statut de présence pour la date donnée
    const [studentsWithPresence] = await db.query(
      `SELECT s.id as student_id, p.status
       FROM students s
       LEFT JOIN presence p ON s.id = p.student_id AND p.date = ?
       WHERE s.class_id = ?`,
      [date, classId]
    );

    // Convertir en un objet { studentId: status } pour le frontend
    const presences = studentsWithPresence.reduce((acc, record) => {
      // Par défaut, un élève est considéré comme présent si aucun enregistrement n'existe
      acc[record.student_id] = record.status || "present";
      return acc;
    }, {});

    res.json(presences);
  } catch (error) {
    console.error(
      "Erreur lors de la récupération de la feuille de présence:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Soumettre la feuille de présence
// @route   POST /api/teacher/presence
// @access  Privé (Enseignant)
const submitPresence = async (req, res) => {
  const teacherId = req.user.id;
  const { date, presences, classId } = req.body;

  if (!date || !presences || !classId || Object.keys(presences).length === 0) {
    return res
      .status(400)
      .json({
        message: "Date, ID de classe et données de présence sont requis.",
      });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Sécurité : Vérifier que l'enseignant est bien assigné à cette classe
    const [assignment] = await connection.query(
      "SELECT * FROM teacher_classes WHERE teacher_user_id = ? AND class_id = ?",
      [teacherId, classId]
    );

    if (assignment.length === 0) {
      await connection.rollback();
      return res
        .status(403)
        .json({
          message:
            "Vous n'êtes pas autorisé à soumettre les présences pour cette classe.",
        });
    }

    // Sécurité : Vérifier que tous les élèves soumis appartiennent bien à la classe
    const studentIds = Object.keys(presences);
    const [studentsInClass] = await connection.query(
      "SELECT id FROM students WHERE id IN (?) AND class_id = ?",
      [studentIds, classId]
    );

    if (studentsInClass.length !== studentIds.length) {
      await connection.rollback();
      return res
        .status(403)
        .json({
          message:
            "Tentative de soumission pour un élève qui n'appartient pas à cette classe.",
        });
    }

    const values = Object.entries(presences).map(([studentId, status]) => [
      studentId,
      date,
      status,
    ]);

    // Utilise INSERT ... ON DUPLICATE KEY UPDATE pour insérer ou mettre à jour la présence.
    await connection.query(
      `INSERT INTO presence (student_id, date, status) VALUES ?
       ON DUPLICATE KEY UPDATE status = VALUES(status)`,
      [values]
    );

    await connection.commit();
    res.status(200).json({ message: "Feuille de présence enregistrée." });
  } catch (error) {
    await connection.rollback();
    console.error("Erreur lors de la soumission de la présence:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  } finally {
    connection.release();
  }
};

// @desc    Récupérer les élèves d'une classe
// @route   GET /api/teacher/classes/:classId/students
// @access  Privé (Enseignant)
const getStudentsForClass = async (req, res) => {
  const { classId } = req.params;
  const teacherId = req.user.id;
  try {
    // Sécurité : Vérifier que l'enseignant est bien assigné à cette classe
    const [assignment] = await db.query(
      "SELECT * FROM teacher_classes WHERE teacher_user_id = ? AND class_id = ?",
      [teacherId, classId]
    );

    if (assignment.length === 0) {
      return res
        .status(403)
        .json({
          message: "Vous n'êtes pas autorisé à voir les élèves de cette classe.",
        });
    }

    const [students] = await db.query(
      "SELECT id, first_name, last_name FROM students WHERE class_id = ? ORDER BY last_name, first_name",
      [classId]
    );
    res.json(students);
  } catch (error) {
    console.error("Erreur lors de la récupération des élèves:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

// @desc    Récupérer les matières d'une classe
// @route   GET /api/teacher/classes/:classId/subjects
// @access  Privé (Enseignant)
const getSubjectsForClass = async (req, res) => {
  const { classId } = req.params;
  const teacherId = req.user.id;
  try {
    // Sécurité : Vérifier que l'enseignant est bien assigné à cette classe
    const [assignment] = await db.query(
      "SELECT * FROM teacher_classes WHERE teacher_user_id = ? AND class_id = ?",
      [teacherId, classId]
    );

    if (assignment.length === 0) {
      return res
        .status(403)
        .json({
          message: "Vous n'êtes pas autorisé à voir les matières de cette classe.",
        });
    }

    // AVERTISSEMENT : La table 'subjects' n'a pas de colonne 'class_id'.
    // En guise de solution de contournement, nous retournons toutes les matières.
    // La solution idéale serait d'ajouter un lien entre les matières et les classes.
    const [subjects] = await db.query(
      "SELECT id, name FROM subjects ORDER BY name"
    );
    res.json(subjects);
  } catch (error) {
    console.error("Erreur lors de la récupération des matières:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

// @desc    Récupérer les notes pour une classe
// @route   GET /api/teacher/classes/:classId/grades
// @access  Privé (Enseignant)
const getGradesForClass = async (req, res) => {
  const { classId } = req.params;
  const teacherId = req.user.id;
  try {
    // Sécurité : Vérifier que l'enseignant est bien assigné à cette classe
    const [assignment] = await db.query(
      "SELECT * FROM teacher_classes WHERE teacher_user_id = ? AND class_id = ?",
      [teacherId, classId]
    );

    if (assignment.length === 0) {
      return res
        .status(403)
        .json({
          message: "Vous n'êtes pas autorisé à voir les notes de cette classe.",
        });
    }

    // Récupérer les élèves de la classe
    const [students] = await db.query(
      "SELECT id FROM students WHERE class_id = ?",
      [classId]
    );
    if (students.length === 0) {
      return res.json([]); // Renvoyer un tableau vide si pas d'élèves
    }
    const studentIds = students.map((s) => s.id);

    // Récupérer les notes et commentaires de ces élèves
    const [grades] = await db.query(
      "SELECT student_id, subject_id, grade, comment FROM notes WHERE student_id IN (?)",
      [studentIds]
    );

    // Renvoyer directement le tableau, le frontend s'occupe du formatage
    res.json(grades);
  } catch (error) {
    console.error("Erreur lors de la récupération des notes:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

// @desc    Sauvegarder les notes d'un élève
// @route   POST /api/teacher/classes/:classId/students/:studentId/grades
// @access  Privé (Enseignant)
const saveGradesForStudent = async (req, res) => {
  const { studentId, classId } = req.params;
  const { grades, comment } = req.body; // grades: { subjectId: grade, ... }, comment: "..."
  const teacherId = req.user.id;

  if (!grades || typeof grades !== 'object' || Object.keys(grades).length === 0) {
    return res.status(400).json({ message: "Les notes sont requises et doivent être un objet." });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Sécurité : Vérifier que l'enseignant est bien assigné à cette classe
    const [assignment] = await connection.query(
      "SELECT * FROM teacher_classes WHERE teacher_user_id = ? AND class_id = ?",
      [teacherId, classId]
    );

    if (assignment.length === 0) {
      await connection.rollback();
      return res
        .status(403)
        .json({
          message:
            "Vous n'êtes pas autorisé à enregistrer les notes pour cette classe.",
        });
    }

    // Sécurité : Vérifier que l'élève appartient bien à la classe
    const [studentInClass] = await connection.query(
      "SELECT id FROM students WHERE id = ? AND class_id = ?",
      [studentId, classId]
    );

    if (studentInClass.length === 0) {
      await connection.rollback();
      return res
        .status(403)
        .json({
          message: "L'élève n'appartient pas à la classe spécifiée.",
        });
    }

    // Préparer les données pour l'insertion/mise à jour
    const values = Object.entries(grades).map(([subjectId, grade]) => [
      studentId,
      subjectId,
      grade || 0, // Mettre une valeur par défaut si la note est vide/null
      comment || '', // Mettre une chaîne vide si le commentaire est null
      teacherId, // Utiliser l'ID de l'enseignant connecté
    ]);

    // Si aucune note n'est à insérer, ne rien faire
    if (values.length === 0) {
      await connection.commit();
      return res.status(200).json({ message: "Aucune note à enregistrer." });
    }

    await connection.query(
      `INSERT INTO notes (student_id, subject_id, grade, comment, created_by_admin_id) VALUES ?
       ON DUPLICATE KEY UPDATE grade = VALUES(grade), comment = VALUES(comment)`,
      [values]
    );

    await connection.commit();
    res.status(200).json({ message: "Notes enregistrées avec succès." });
  } catch (error) {
    await connection.rollback();
    console.error("Erreur lors de la sauvegarde des notes:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  } finally {
    connection.release();
  }
};

module.exports = {
  getDashboard,
  submitPresence,
  getPresence,
  getStudentsForClass,
  getSubjectsForClass,
  getGradesForClass,
  saveGradesForStudent,
};
