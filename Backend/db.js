const mysql = require('mysql2');
require('dotenv').config();

// Créer un pool de connexions à la base de données
// Le pool est plus efficace que de créer une nouvelle connexion pour chaque requête
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_66396816,
  database: process.env.DB_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Exporter une version "promise" du pool pour utiliser async/await
module.exports = pool.promise();