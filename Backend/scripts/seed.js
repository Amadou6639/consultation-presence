const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") }); // Charger le .env du dossier Backend
const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");

const { DB_HOST, DB_USER, DB_PASSWORD, DB_DATABASE } = process.env;

const seed = async () => {
  let connection;
  try {
    // 1. Connexion à la base de données
    connection = await mysql.createConnection({
      host: DB_HOST || "localhost",
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_DATABASE,
      multipleStatements: true, // Important pour exécuter le fichier de schéma
    });

    console.log("Connexion à la base de données réussie.");

    // 2. (Amélioré) Réinitialiser complètement la base de données en utilisant le schéma
    console.log("Réinitialisation du schéma de la base de données...");
    await connection.execute("SET FOREIGN_KEY_CHECKS = 0;");
    await connection.query(
      "DROP TABLE IF EXISTS `payment_transactions`, `notes`, `receipts`, `justifications`, `presence`, `teacher_classes`, `students`, `subjects`, `classes`, `users`;"
    );
    const schemaSql = fs.readFileSync(
      path.resolve(__dirname, "../db/schema.sql"),
      "utf-8"
    );
    await connection.query(schemaSql);
    await connection.execute("SET FOREIGN_KEY_CHECKS = 1;");
    console.log("Schéma de la base de données réinitialisé avec succès.");

    // 3. Hacher les mots de passe
    const saltRounds = 10;
    const adminPassword = await bcrypt.hash("admin123", saltRounds);
    const teacherPassword = await bcrypt.hash("teacher123", saltRounds);
    const parentPassword = await bcrypt.hash("parent123", saltRounds);

    // 4. Insérer les utilisateurs
    console.log("Insertion des utilisateurs...");
    const [usersResult] = await connection.execute(
      `INSERT INTO users (username, password_hash, role) VALUES
        ('admin', ?, 'admin'),
        ('prof.dupont', ?, 'teacher'),
        ('parent.martin', ?, 'parent');`,
      [adminPassword, teacherPassword, parentPassword]
    );

    // Récupérer l'ID du parent que nous venons de créer
    const [parentRows] = await connection.execute(
      "SELECT id FROM users WHERE username = 'parent.martin'"
    );
    const [teacherRows] = await connection.execute(
      "SELECT id FROM users WHERE username = 'prof.dupont'"
    );
    const teacherId = teacherRows[0].id;
    const parentId = parentRows[0].id;
    console.log(
      `Utilisateurs insérés. ID du parent 'parent.martin' est ${parentId}.`
    );

    // 5. Insérer les classes de test
    console.log("Insertion des classes de test...");
    await connection.execute(
      `INSERT INTO classes (name) VALUES ('CP1'), ('CE1'), ('CE2'), ('CM1'), ('CM2');`
    );
    const [classRows] = await connection.execute(
      "SELECT id, name FROM classes"
    );
    const classMap = classRows.reduce((acc, c) => {
      acc[c.name] = c.id;
      return acc;
    }, {});
    console.log("Classes de test insérées.");

    // 5.5 Assigner les classes aux enseignants
    console.log("Assignation des classes aux enseignants...");
    await connection.execute(
      `INSERT INTO teacher_classes (teacher_user_id, class_id) VALUES (?, ?), (?, ?);`,
      [teacherId, classMap["CP1"], teacherId, classMap["CE1"]]
    );
    console.log("Classes assignées.");

    // 6. Insérer les élèves pour parent.martin
    console.log("Insertion des élèves pour parent.martin...");
    await connection.execute(
      `INSERT INTO students (first_name, last_name, class_id, parent_user_id) VALUES
        ('Léo', 'Martin', ?, ?),
        ('Mia', 'Martin', ?, ?);`,
      [classMap["CP1"], parentId, classMap["CE2"], parentId]
    );
    console.log("Élèves pour parent.martin insérés.");

    // 7. (Nouveau) Insérer des données de présence pour les élèves de test de parent.martin
    console.log(
      "Insertion des données de présence de test pour parent.martin..."
    );
    const [studentRowsForMartin] = await connection.execute(
      "SELECT id FROM students WHERE parent_user_id = ?",
      [parentId]
    );

    if (studentRowsForMartin.length > 0) {
      const today = new Date().toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000)
        .toISOString()
        .slice(0, 10);

      for (const student of studentRowsForMartin) {
        // Ajoute une présence pour aujourd'hui et hier pour chaque enfant
        await connection.execute(
          `INSERT INTO presence (student_id, date, status) VALUES (?, ?, ?), (?, ?, ?)
           ON DUPLICATE KEY UPDATE status=VALUES(status)`,
          [student.id, today, "present", student.id, yesterday, "absent"]
        );
      }
      console.log("Données de présence pour parent.martin insérées.");
    }

    // 8. (Ajout) Insérer 10 parents et élèves supplémentaires
    console.log("\nInsertion de 10 parents et élèves supplémentaires...");
    const moreParents = [
      {
        username: "parent.durand",
        password: "password1",
        student: { firstName: "Jules", lastName: "Durand", class: "CP1" },
      },
      {
        username: "parent.petit",
        password: "password2",
        student: { firstName: "Emma", lastName: "Petit", class: "CE1" },
      },
      {
        username: "parent.moreau",
        password: "password3",
        student: { firstName: "Gabriel", lastName: "Moreau", class: "CE2" },
      },
      {
        username: "parent.laurent",
        password: "password4",
        student: { firstName: "Alice", lastName: "Laurent", class: "CM1" },
      },
      {
        username: "parent.simon",
        password: "password5",
        student: { firstName: "Louis", lastName: "Simon", class: "CM2" },
      },
      {
        username: "parent.michel",
        password: "password6",
        student: { firstName: "Chloé", lastName: "Michel", class: "CP1" },
      },
      {
        username: "parent.garcia",
        password: "password7",
        student: { firstName: "Hugo", lastName: "Garcia", class: "CE1" },
      },
      {
        username: "parent.david",
        password: "password8",
        student: { firstName: "Manon", lastName: "David", class: "CE2" },
      },
      {
        username: "parent.bertrand",
        password: "password9",
        student: { firstName: "Enzo", lastName: "Bertrand", class: "CM1" },
      },
      {
        username: "parent.robert",
        password: "password10",
        student: { firstName: "Lina", lastName: "Robert", class: "CM2" },
      },
    ];

    for (const parentData of moreParents) {
      // Hacher le mot de passe du parent
      const newParentPassword = await bcrypt.hash(
        parentData.password,
        saltRounds
      );

      // Insérer le nouvel utilisateur parent
      const [newUserResult] = await connection.execute(
        `INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'parent')`,
        [parentData.username, newParentPassword]
      );
      const newParentId = newUserResult.insertId;
      console.log(
        `Parent '${parentData.username}' inséré avec l'ID ${newParentId}.`
      );

      // Insérer l'élève associé
      const { student } = parentData;
      try {
        const [newStudentResult] = await connection.execute(
          `INSERT INTO students (first_name, last_name, class_id, parent_user_id) VALUES (?, ?, ?, ?)`,
          [
            student.firstName,
            student.lastName,
            classMap[student.class],
            newParentId,
          ]
        );
        const newStudentId = newStudentResult.insertId;
        console.log(
          `  -> Élève '${student.firstName} ${student.lastName}' inséré avec l'ID ${newStudentId}.`
        );

        // Insérer des données de présence pour ce nouvel élève
        const today = new Date().toISOString().slice(0, 10);
        const yesterday = new Date(Date.now() - 86400000)
          .toISOString()
          .slice(0, 10);
        await connection.execute(
          `INSERT INTO presence (student_id, date, status) VALUES (?, ?, ?), (?, ?, ?)
             ON DUPLICATE KEY UPDATE status=VALUES(status)`,
          [newStudentId, today, "present", newStudentId, yesterday, "absent"]
        );
        console.log(
          `  -> Données de présence pour l'élève ${newStudentId} insérées.`
        );
      } catch (error) {
        console.error(
          `Erreur lors de l'insertion de l'élève pour le parent '${parentData.username}':`,
          error.message
        );
        // On continue avec le parent suivant
        continue;
      }
    }

    // 8.5 (Amélioré) Insérer 5 enseignants supplémentaires et les assigner à des classes
    console.log(
      "\nInsertion de 5 enseignants supplémentaires et assignation aux classes..."
    );
    const moreTeachers = [
      { username: "prof.durand", password: "passwordT1", class: "CE2" },
      { username: "prof.lemoine", password: "passwordT2", class: "CM1" },
      { username: "prof.petit", password: "passwordT3", class: "CM2" },
      { username: "prof.garcia", password: "passwordT4", class: "CP1" }, // Co-enseignant
      { username: "prof.leroy", password: "passwordT5", class: "CE1" }, // Co-enseignant
    ];

    for (const teacherData of moreTeachers) {
      // Hacher le mot de passe
      const newTeacherPassword = await bcrypt.hash(
        teacherData.password,
        saltRounds
      );
      // Insérer l'utilisateur enseignant
      const [result] = await connection.execute(
        `INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'teacher')`,
        [teacherData.username, newTeacherPassword]
      );
      const newTeacherId = result.insertId;
      console.log(
        `Enseignant '${teacherData.username}' inséré avec l'ID ${newTeacherId}.`
      );

      // Assigner l'enseignant à sa classe
      const classIdToAssign = classMap[teacherData.class];
      await connection.execute(
        `INSERT INTO teacher_classes (teacher_user_id, class_id) VALUES (?, ?);`,
        [newTeacherId, classIdToAssign]
      );
      console.log(`  -> Assigné à la classe '${teacherData.class}'.`);
    }

    console.log("\n--- Base de données peuplée avec succès ! ---");
    console.log("Comptes créés :");
    console.log("  - Admin:    username='admin',        password='admin123'");
    console.log("  - Teacher:  username='prof.dupont',  password='teacher123'");
    console.log("  - Parent:   username='parent.martin', password='parent123'");
    moreParents.forEach((p) => {
      const userpad = `'${p.username}'`.padEnd(18, " ");
      const passpad = `'${p.password}'`.padEnd(12, " ");
      console.log(`  - Parent:   username=${userpad}, password=${passpad}`);
    });
    moreTeachers.forEach((t) => {
      const userpad = `'${t.username}'`.padEnd(18, " ");
      const passpad = `'${t.password}'`.padEnd(12, " ");
      console.log(`  - Teacher:  username=${userpad}, password=${passpad}`);
    });
    console.log("-------------------------------------------------");
  } catch (err) {
    console.error("ERREUR lors du peuplement de la base de données:", err);
  } finally {
    // 6. Fermer la connexion
    if (connection) {
      await connection.end();
      console.log("Connexion à la base de données fermée.");
    }
  }
};

seed();
