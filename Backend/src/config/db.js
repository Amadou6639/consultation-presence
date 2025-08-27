const mysql = require("mysql2/promise");

// Créer un "pool" de connexions à la base de données.
// Un pool est plus efficace qu'une nouvelle connexion pour chaque requête.
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_DATABASE || "presence_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Tester la connexion au démarrage
pool
  .getConnection()
  .then((connection) => {
    console.log("✅ Connexion à la base de données MySQL réussie.");
    connection.release(); // Important: toujours libérer la connexion
  })
  .catch((err) => {
    console.error("❌ Erreur de connexion à la base de données:", err.message);
    process.exit(1); // Quitter l'application si la connexion échoue
  });

module.exports = pool;
