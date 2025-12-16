const db = require("../config/db");
const bcrypt = require("bcrypt");

// @desc    Obtenir tous les utilisateurs (sauf l'admin actuel)
// @route   GET /api/admin/users
// @access  Privé (Admin)
const getUsers = async (req, res) => {
  try {
    const [users] = await db.query(`
      SELECT
        u.id,
        u.username,
        u.role,
        u.created_at,
        CASE
          WHEN u.role = 'parent' THEN (
            SELECT GROUP_CONCAT(s.first_name ORDER BY s.first_name SEPARATOR ', ')
            FROM students s
            WHERE s.parent_user_id = u.id
          )
          ELSE NULL
        END AS children,
        CASE
          WHEN u.role = 'teacher' THEN (
            SELECT GROUP_CONCAT(c.name ORDER BY c.name SEPARATOR ', ')
            FROM classes c
            JOIN teacher_classes tc ON c.id = tc.class_id
            WHERE tc.teacher_user_id = u.id
          )
          ELSE NULL
        END AS assigned_classes
      FROM users u
      WHERE u.role != 'admin'
      ORDER BY u.created_at DESC
    `);

    res.json(users);
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Supprimer un utilisateur
// @route   DELETE /api/admin/users/:id
// @access  Privé (Admin)
const deleteUser = async (req, res) => {
  // Correction: changer getUser en deleteUser
  try {
    const userIdToDelete = req.params.id;

    // Empêcher un admin de supprimer son propre compte
    if (req.user.id == userIdToDelete) {
      return res
        .status(400)
        .json({ message: "Vous ne pouvez pas supprimer votre propre compte." });
    }

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // Vérifier le rôle de l'utilisateur à supprimer
      const [users] = await connection.query(
        "SELECT role FROM users WHERE id = ?",
        [userIdToDelete]
      );

      if (users.length === 0) {
        await connection.rollback();
        return res.status(404).json({ message: "Utilisateur non trouvé." });
      }

      const userRole = users[0].role;

      // Gérer les dépendances avant de supprimer l'utilisateur
      if (userRole === "parent") {
        // Supprimer les élèves associés pour éviter les erreurs de clé étrangère
        await connection.query(
          "DELETE FROM students WHERE parent_user_id = ?",
          [userIdToDelete]
        );
      } else if (userRole === "teacher") {
        // Si l'utilisateur est un enseignant, supprimer ses assignations de classe
        await connection.query(
          "DELETE FROM teacher_classes WHERE teacher_user_id = ?",
          [userIdToDelete]
        );
      }

      // Supprimer l'utilisateur
      await connection.query("DELETE FROM users WHERE id = ?", [
        userIdToDelete,
      ]);

      await connection.commit();
      res.json({
        message: "Utilisateur et données associées supprimés avec succès.",
      });
    } catch (error) {
      await connection.rollback();
      console.error("Erreur lors de la suppression de l'utilisateur:", error);
      res.status(500).json({ message: "Erreur interne du serveur." });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Erreur lors de la suppression de l'utilisateur:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Modifier un utilisateur
// @route   PUT /api/admin/users/:id
// @access  Privé (Admin)
const updateUser = async (req, res) => {
  const userIdToUpdate = req.params.id;
  const { username, role, classIds } = req.body;

  if (!username || !role) {
    return res
      .status(400)
      .json({ message: "Nom d'utilisateur et rôle sont requis." });
  }

  if (!["parent", "teacher"].includes(role)) {
    return res
      .status(400)
      .json({ message: "Le rôle doit être 'parent' ou 'teacher'." });
  }

  // Valider classIds si fourni pour un enseignant
  if (role === "teacher" && classIds && !Array.isArray(classIds)) {
    return res
      .status(400)
      .json({ message: "Les IDs de classe fournis sont invalides." });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    // Vérifier si le nouveau nom d'utilisateur est déjà pris par un AUTRE utilisateur
    const [existingUser] = await connection.query(
      "SELECT id FROM users WHERE username = ? AND id != ?",
      [username, userIdToUpdate]
    );

    if (existingUser.length > 0) {
      await connection.rollback();
      return res
        .status(409)
        .json({ message: "Ce nom d'utilisateur est déjà pris." });
    }

    // Mettre à jour l'utilisateur
    // On ne met à jour le statut que s'il est fourni
    const fieldsToUpdate = { username, role };

    await connection.query("UPDATE users SET ? WHERE id = ?", [
      fieldsToUpdate,
      userIdToUpdate,
    ]);

    // Gérer les assignations de classe pour les enseignants
    if (role === "teacher") {
      // 1. Supprimer les anciennes assignations
      await connection.query(
        "DELETE FROM teacher_classes WHERE teacher_user_id = ?",
        [userIdToUpdate]
      );

      // 2. Insérer les nouvelles assignations si elles existent
      if (classIds && classIds.length > 0) {
        const assignmentValues = classIds.map((classId) => [
          userIdToUpdate,
          classId,
        ]);
        await connection.query(
          "INSERT INTO teacher_classes (teacher_user_id, class_id) VALUES ?",
          [assignmentValues]
        );
      }
    } else {
      // Si l'utilisateur est changé en parent, on supprime ses anciennes assignations de prof
      await connection.query(
        "DELETE FROM teacher_classes WHERE teacher_user_id = ?",
        [userIdToUpdate]
      );
    }

    await connection.commit();
    res.json({ message: "Utilisateur mis à jour avec succès." });
  } catch (error) {
    await connection.rollback();
    console.error("Erreur lors de la mise à jour de l'utilisateur:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  } finally {
    connection.release();
  }
};

// @desc    Créer un nouvel utilisateur (par un admin)
// @route   POST /api/admin/users
// @access  Privé (Admin)
const createUser = async (req, res) => {
  const { username, password, role, classIds } = req.body; // Ajouter classIds

  if (!username || !password || !role) {
    return res.status(400).json({
      message:
        "Veuillez fournir un nom d'utilisateur, un mot de passe et un rôle.",
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      message: "Le mot de passe doit contenir au moins 8 caractères.",
    });
  }

  if (!["parent", "teacher"].includes(role)) {
    return res
      .status(400)
      .json({ message: "Le rôle doit être 'parent' ou 'teacher'." });
  }

  // Valider classIds si fourni
  if (
    classIds &&
    (!Array.isArray(classIds) || classIds.some((id) => isNaN(parseInt(id, 10))))
  ) {
    return res
      .status(400)
      .json({ message: "Les IDs de classe fournis sont invalides." });
  }

  const connection = await db.getConnection(); // Obtenir une connexion pour la transaction
  try {
    await connection.beginTransaction(); // Démarrer la transaction

    // Vérifier si le nom d'utilisateur existe déjà
    const [existingUser] = await connection.query(
      "SELECT id FROM users WHERE username = ?",
      [username]
    );

    if (existingUser.length > 0) {
      await connection.rollback(); // Annuler avant de retourner
      return res
        .status(409)
        .json({ message: "Ce nom d'utilisateur est déjà pris." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await connection.query(
      "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
      [username, hashedPassword, role]
    );

    const newUserId = result.insertId;

    // Si le nouvel utilisateur est un enseignant et que des classIds sont fournis, les assigner
    if (role === "teacher" && classIds && classIds.length > 0) {
      const assignmentValues = classIds.map((classId) => [newUserId, classId]);
      await connection.query(
        "INSERT INTO teacher_classes (teacher_user_id, class_id) VALUES ?",
        [assignmentValues]
      );
    }

    await connection.commit(); // Valider la transaction

    const [newUserRows] = await db.query(
      // Utiliser db.query ici, c'est juste un select
      "SELECT id, username, role, created_at FROM users WHERE id = ?",
      [newUserId]
    );

    res.status(201).json({
      message: "Utilisateur créé avec succès.",
      newUser: newUserRows[0],
    });
  } catch (error) {
    await connection.rollback(); // Annuler en cas d'erreur
    console.error("Erreur lors de la création de l'utilisateur:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  } finally {
    connection.release(); // Libérer la connexion
  }
};

const getAllStudents = async (req, res) => {
  try {
    const [students] = await db.query(
      `
      SELECT 
        s.id, s.first_name, s.last_name, s.parent_user_id,
        c.name as class_name, 
        s.class_id,
        u.username as parent_username
      FROM students s 
      LEFT JOIN users u ON s.parent_user_id = u.id
      LEFT JOIN classes c ON s.class_id = c.id
      ORDER BY c.name, s.last_name, s.first_name
    `
    );
    res.json(students);
  } catch (error) {
    console.error("Erreur lors de la récupération des élèves:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const getAllParents = async (req, res) => {
  try {
    const [parents] = await db.query(
      "SELECT id, username FROM users WHERE role = 'parent' ORDER BY username"
    );
    res.json(parents);
  } catch (error) {
    console.error("Erreur lors de la récupération des parents:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const createStudent = async (req, res) => {
  const { first_name, last_name, class_id, parent_user_id } = req.body;

  if (!first_name || !last_name) {
    return res.status(400).json({ message: "Prénom et nom sont requis." });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO students (first_name, last_name, class_id, parent_user_id)
       VALUES (?, ?, ?, ?)`,
      [first_name, last_name, class_id || null, parent_user_id || null]
    );

    // Fetch the newly created student to return it with parent's username
    const [newStudentRows] = await db.query(
      `SELECT 
        s.id, s.first_name, s.last_name, s.parent_user_id,
        c.name as class_name,
        s.class_id,
        u.username as parent_username
       FROM students s
       LEFT JOIN users u ON s.parent_user_id = u.id
       LEFT JOIN classes c ON s.class_id = c.id
       WHERE s.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      message: "Élève créé avec succès.",
      newStudent: newStudentRows[0],
    });
  } catch (error) {
    console.error("Erreur lors de la création de l'élève:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const updateStudent = async (req, res) => {
  const studentId = req.params.id;
  const { first_name, last_name, class_id, parent_user_id } = req.body;

  if (!first_name || !last_name) {
    return res.status(400).json({ message: "Prénom et nom sont requis." });
  }

  try {
    const [result] = await db.query(
      `UPDATE students SET first_name = ?, last_name = ?, class_id = ?, parent_user_id = ?
       WHERE id = ?`,
      [
        first_name,
        last_name,
        class_id || null,
        parent_user_id || null,
        studentId,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Élève non trouvé." });
    }

    // Renvoyer l'élève mis à jour, comme pour la création
    const [updatedStudentRows] = await db.query(
      `SELECT 
        s.id, s.first_name, s.last_name, s.parent_user_id,
        c.name as class_name,
        s.class_id,
        u.username as parent_username
       FROM students s
       LEFT JOIN users u ON s.parent_user_id = u.id
       LEFT JOIN classes c ON s.class_id = c.id
       WHERE s.id = ?`,
      [studentId]
    );

    res.json({
      message: "Élève mis à jour avec succès.",
      updatedStudent: updatedStudentRows[0],
    });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de l'élève:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const deleteStudent = async (req, res) => {
  const studentId = req.params.id;

  try {
    // La contrainte de clé étrangère dans la table 'presence' (ON DELETE CASCADE)
    // devrait s'occuper de supprimer les enregistrements de présence associés.
    const [result] = await db.query("DELETE FROM students WHERE id = ?", [
      studentId,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Élève non trouvé." });
    }

    res.json({ message: "Élève supprimé avec succès." });
  } catch (error) {
    console.error("Erreur lors de la suppression de l'élève:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const getStudentsGroupedByClass = async (req, res) => {
  try {
    // 1. Récupérer toutes les classes
    const [classes] = await db.query(
      "SELECT id, name FROM classes ORDER BY name"
    );

    // 2. Récupérer tous les élèves avec les infos du parent
    const [students] = await db.query(`
      SELECT 
        s.id, s.first_name, s.last_name, s.class_id,
        u.username as parent_username
      FROM students s 
      LEFT JOIN users u ON s.parent_user_id = u.id
      ORDER BY s.last_name, s.first_name
    `);

    // 3. Grouper les élèves par class_id
    const studentsByClassId = students.reduce((acc, student) => {
      const classId = student.class_id || "unassigned"; // Grouper les élèves sans classe
      if (!acc[classId]) {
        acc[classId] = [];
      }
      acc[classId].push(student);
      return acc;
    }, {});

    // 4. Combiner les classes et les élèves
    let result = classes.map((classInfo) => ({
      ...classInfo,
      students: studentsByClassId[classInfo.id] || [],
    }));

    // 5. Ajouter une "classe" virtuelle pour les élèves non assignés
    if (
      studentsByClassId["unassigned"] &&
      studentsByClassId["unassigned"].length > 0
    ) {
      result.push({
        id: "unassigned", // Utiliser un ID non numérique pour éviter les conflits
        name: "Élèves non assignés",
        students: studentsByClassId["unassigned"],
      });
    }

    res.json(result);
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des élèves groupés par classe:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const getStudentPresence = async (req, res) => {
  const studentId = req.params.id;

  try {
    // 1. Récupérer les informations de l'élève pour le titre de la modale
    const [studentRows] = await db.query(
      "SELECT id, first_name, last_name FROM students WHERE id = ?",
      [studentId]
    );

    if (studentRows.length === 0) {
      return res.status(404).json({ message: "Élève non trouvé." });
    }

    const student = studentRows[0];

    // 2. Récupérer les enregistrements de présence de l'élève
    // On ne récupère que les absences et retards pour que ce soit pertinent.
    // On ajoute aussi les informations de justification.
    const [presenceRows] = await db.query(
      `SELECT
         p.date,
         p.status,
         j.justification_text,
         j.status as justification_status
       FROM presence p
       LEFT JOIN justifications j ON p.student_id = j.student_id AND p.date = j.date
       WHERE p.student_id = ? AND p.status != 'present'
       ORDER BY p.date DESC
       LIMIT 100`, // Limiter pour ne pas surcharger
      [studentId]
    );

    res.json({ student, presences: presenceRows });
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des présences de l'élève:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// --- Class Management ---

const getAllClasses = async (req, res) => {
  try {
    const [classes] = await db.query(`
      SELECT
        c.id,
        c.name,
        COUNT(DISTINCT s.id) AS student_count,
        GROUP_CONCAT(DISTINCT t.username ORDER BY t.username SEPARATOR ', ') AS assigned_teachers
      FROM classes c
      LEFT JOIN students s ON c.id = s.class_id
      LEFT JOIN teacher_classes tc ON c.id = tc.class_id
      LEFT JOIN users t ON tc.teacher_user_id = t.id AND t.role = 'teacher'
      GROUP BY c.id, c.name
      ORDER BY c.name
    `);
    res.json(classes);
  } catch (error) {
    console.error("Erreur lors de la récupération des classes:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const createClass = async (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ message: "Le nom de la classe est requis." });
  }
  try {
    const [existing] = await db.query("SELECT id FROM classes WHERE name = ?", [
      name,
    ]);
    if (existing.length > 0) {
      return res
        .status(409)
        .json({ message: "Une classe avec ce nom existe déjà." });
    }
    const [result] = await db.query("INSERT INTO classes (name) VALUES (?)", [
      name,
    ]);
    // On retourne un objet complet, cohérent avec `getAllClasses`.
    // Le nombre d'élèves est forcément 0 pour une nouvelle classe.
    res.status(201).json({ id: result.insertId, name, student_count: 0 });
  } catch (error) {
    console.error("Erreur lors de la création de la classe:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const updateClass = async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ message: "Le nom de la classe est requis." });
  }
  try {
    const [existing] = await db.query(
      "SELECT id FROM classes WHERE name = ? AND id != ?",
      [name, id]
    );
    if (existing.length > 0) {
      return res
        .status(409)
        .json({ message: "Une classe avec ce nom existe déjà." });
    }
    let [result] = await db.query("UPDATE classes SET name = ? WHERE id = ?", [
      name,
      id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Classe non trouvée." });
    }

    // Renvoyer l'objet classe mis à jour complet (avec le compte d'élèves)
    [result] = await db.query(
      `SELECT c.id, c.name, COUNT(s.id) as student_count
       FROM classes c
       LEFT JOIN students s ON c.id = s.class_id
       WHERE c.id = ?
       GROUP BY c.id, c.name`,
      [id]
    );
    res.json(result[0]);
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la classe:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const deleteClass = async (req, res) => {
  const { id } = req.params;
  try {
    // La suppression est gérée par les contraintes de la BDD (ON DELETE SET NULL pour les élèves, ON DELETE CASCADE pour teacher_classes)
    const [result] = await db.query("DELETE FROM classes WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Classe non trouvée." });
    }

    res.json({ message: "Classe supprimée avec succès." });
  } catch (error) {
    console.error("Erreur lors de la suppression de la classe:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// --- Teacher-Class Assignment ---

const getAllTeachers = async (req, res) => {
  try {
    const [teachers] = await db.query(
      "SELECT id, username FROM users WHERE role = 'teacher' ORDER BY username"
    );
    res.json(teachers);
  } catch (error) {
    console.error("Erreur lors de la récupération des enseignants:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const getClassAssignments = async (req, res) => {
  const { classId } = req.params;
  try {
    const [assignments] = await db.query(
      "SELECT teacher_user_id FROM teacher_classes WHERE class_id = ?",
      [classId]
    );
    // Renvoyer un simple tableau d'IDs
    res.json(assignments.map((a) => a.teacher_user_id));
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des assignations de la classe:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const getTeacherAssignments = async (req, res) => {
  const { teacherId } = req.params;
  try {
    const [assignments] = await db.query(
      "SELECT class_id FROM teacher_classes WHERE teacher_user_id = ?",
      [teacherId]
    );
    // Renvoyer un simple tableau d'IDs de classe
    res.json(assignments.map((a) => a.class_id));
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des assignations de l'enseignant:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const updateClassAssignments = async (req, res) => {
  const { classId } = req.params;
  const { teacherIds } = req.body; // Doit être un tableau d'IDs

  if (!Array.isArray(teacherIds)) {
    return res
      .status(400)
      .json({ message: "Les IDs des enseignants doivent être un tableau." });
  }

  console.log(
    `[DEBUG] updateClassAssignments: Tentative d'assigner les enseignants avec IDs [${teacherIds.join(
      ", "
    )}] à la classe ID ${classId}`
  );
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    // 1. Supprimer les anciennes assignations pour cette classe
    await connection.query("DELETE FROM teacher_classes WHERE class_id = ?", [
      classId,
    ]);

    // 2. Insérer les nouvelles assignations
    if (teacherIds.length > 0) {
      const values = teacherIds.map((teacherId) => [classId, teacherId]);
      await connection.query(
        "INSERT INTO teacher_classes (class_id, teacher_user_id) VALUES ?",
        [values]
      );
    }

    await connection.commit();
    res.json({ message: "Assignations mises à jour avec succès." });
  } catch (error) {
    await connection.rollback();
    console.error("Erreur lors de la mise à jour des assignations:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  } finally {
    connection.release();
  }
};

// @desc    Réinitialiser le mot de passe d'un utilisateur
// @route   PUT /api/admin/users/:id/reset-password
// @access  Privé (Admin)
const resetUserPassword = async (req, res) => {
  const { id } = req.params;
  const { password } = req.body;

  if (!password || password.length < 8) {
    return res.status(400).json({
      message:
        "Le nouveau mot de passe est requis et doit contenir au moins 8 caractères.",
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "UPDATE users SET password_hash = ? WHERE id = ?",
      [hashedPassword, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Utilisateur non trouvé." });
    }

    res.json({ message: "Mot de passe réinitialisé avec succès." });
  } catch (error) {
    console.error("Erreur lors de la réinitialisation du mot de passe:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    // Optimisation : une seule requête pour toutes les statistiques.
    const [results] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role != 'admin') as usersCount,
        (SELECT COUNT(*) FROM users WHERE role = 'teacher') as teachersCount,
        (SELECT COUNT(*) FROM students) as studentsCount,
        (SELECT COUNT(*) FROM classes) as classesCount
    `);

    res.json(results[0]);
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des statistiques du tableau de bord:",
      error
    );
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// --- Justification Management ---

// @desc    Obtenir toutes les justifications (ou filtrées par statut)
// @route   GET /api/admin/justifications
// @access  Privé (Admin)
const getJustifications = async (req, res) => {
  try {
    // On récupère toutes les justifications avec les infos de l'élève et du parent
    const [justifications] = await db.query(`
      SELECT
        j.id, j.date, j.justification_text, j.status, j.submitted_at,
        s.id as student_id, s.first_name, s.last_name,
        u.username as parent_username
      FROM justifications j
      LEFT JOIN students s ON j.student_id = s.id -- Récupère les infos de l'élève s'il existe
      LEFT JOIN users u ON s.parent_user_id = u.id -- Récupère les infos du parent s'il existe
      ORDER BY j.status = 'pending' DESC, j.submitted_at DESC
    `);
    res.json(justifications);
  } catch (error) {
    console.error("Erreur lors de la récupération des justifications:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Mettre à jour le statut d'une justification
// @route   PUT /api/admin/justifications/:id
// @access  Privé (Admin)
const updateJustificationStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status || !["approved", "rejected"].includes(status)) {
    return res
      .status(400)
      .json({ message: "Le statut doit être 'approved' ou 'rejected'." });
  }

  try {
    const [result] = await db.query(
      "UPDATE justifications SET status = ? WHERE id = ?",
      [status, id]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Justification non trouvée." });
    res.json({
      message: `Justification ${
        status === "approved" ? "approuvée" : "rejetée"
      } avec succès.`,
    });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la justification:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};


// @desc    Générer les reçus mensuels pour les élèves qui n'en ont pas
// @route   POST /api/admin/receipts/generate
// @access  Privé (Admin)
const generateMonthlyReceipts = async (req, res) => {
  const { month, year, amount_due } = req.body;

  if (!month || !year || !amount_due) {
    return res.status(400).json({ message: "Mois, année et montant sont requis." });
  }

  try {
    const [students] = await db.query("SELECT id FROM students");
    if (students.length === 0) {
      return res.status(404).json({ message: "Aucun élève trouvé." });
    }

    const studentIds = students.map(s => s.id);

    // Find which students already have a receipt for the given month/year
    const [existingReceipts] = await db.query(
      `SELECT student_id FROM receipts WHERE month = ? AND year = ? AND student_id IN (?)`,
      [month, year, studentIds]
    );
    const studentsWithReceipts = existingReceipts.map(r => r.student_id);

    const studentsToCreateReceiptsFor = students.filter(
      s => !studentsWithReceipts.includes(s.id)
    );

    if (studentsToCreateReceiptsFor.length === 0) {
      return res.json({ message: `Tous les élèves ont déjà un reçu pour ${month} ${year}.` });
    }

    const newReceiptsData = studentsToCreateReceiptsFor.map(student => [
      student.id,
      month,
      year,
      amount_due
    ]);

    await db.query(
      'INSERT INTO receipts (student_id, month, year, amount_due) VALUES ?',
      [newReceiptsData]
    );

    res.status(201).json({
      message: `${studentsToCreateReceiptsFor.length} reçu(s) créé(s) pour ${month} ${year}.`
    });

  } catch (error) {
    console.error("Erreur lors de la génération des reçus mensuels:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Obtenir tous les élèves avec le statut de leur dernier reçu
// @route   GET /api/admin/students-receipts
// @access  Privé (Admin)
const getStudentsWithReceipts = async (req, res) => {
  try {
    // Alternative query without window functions for broader MySQL compatibility.
    // It uses a correlated subquery to find the ID of the latest receipt for each student.
    const [students] = await db.query(
      `
      SELECT
        s.id, 
        s.first_name, 
        s.last_name, 
        c.name as class_name, 
        u.username as parent_username,
        r.id as receipt_id,
        r.status as payment_status,
        r.month,
        r.year
      FROM students s
      LEFT JOIN users u ON s.parent_user_id = u.id
      LEFT JOIN classes c ON s.class_id = c.id
      LEFT JOIN receipts r ON r.id = (
          SELECT id
          FROM receipts
          WHERE student_id = s.id
          ORDER BY year DESC, FIELD(month, 'December', 'November', 'October', 'September', 'August', 'July', 'June', 'May', 'April', 'March', 'February', 'January')
          LIMIT 1
      )
      ORDER BY c.name, s.last_name, s.first_name
    `
    );
    res.json(students);
  } catch (error) {
    console.error("Erreur lors de la récupération des élèves avec reçus:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Mettre à jour le statut d'un reçu
// @route   PUT /api/admin/receipts/:id/status
// @access  Privé (Admin)
const updateReceiptStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status || !["pending", "partial", "paid"].includes(status)) {
    return res
      .status(400)
      .json({ message: "Le statut doit être 'pending', 'partial' ou 'paid'." });
  }

  try {
    const [result] = await db.query(
      "UPDATE receipts SET status = ? WHERE id = ?",
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Reçu non trouvé." });
    }

    res.json({ message: "Statut du reçu mis à jour avec succès." });
  } catch (error) {
    console.error("Erreur lors de la mise à jour du statut du reçu:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
  };

// @desc    Récupérer les matières d'une classe
// @route   GET /api/admin/classes/:id/subjects
// @access  Privé (Admin)
const getSubjectsForClass = async (req, res) => {
  const { id } = req.params;
  try {
    // Vérifier si la classe existe
    const [classe] = await db.query("SELECT id FROM classes WHERE id = ?", [id]);
    if (classe.length === 0) {
      return res.status(404).json({ message: "Classe non trouvée." });
    }

    // NOTE: La structure actuelle ne lie pas les matières à une classe spécifique.
    // Nous retournons donc toutes les matières, comme dans le teacherController.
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
// @route   GET /api/admin/classes/:id/grades
// @access  Privé (Admin)
const getGradesForClass = async (req, res) => {
  const { id } = req.params;
  try {
    // Récupérer les élèves de la classe
    const [students] = await db.query(
      "SELECT id FROM students WHERE class_id = ?",
      [id]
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

module.exports = {
  getUsers,
  deleteUser, // Correction: ajouter deleteUser qui était manquant
  updateUser,
  createUser,
  getAllStudents,
  getStudentsGroupedByClass,
  getAllParents,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudentPresence,
  getAllClasses,
  createClass,
  updateClass,
  deleteClass,
  resetUserPassword,
  getDashboardStats,
  getAllTeachers,
  getClassAssignments,
  getTeacherAssignments,
  updateClassAssignments,
  getJustifications,
  updateJustificationStatus,
  getStudentsWithReceipts,
  updateReceiptStatus,
  generateMonthlyReceipts,
  getSubjectsForClass,
  getGradesForClass,
};
