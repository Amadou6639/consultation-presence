// Fichier: Backend/src/server.js

// Charger les variables d'environnement à partir du fichier .env situé à la racine du dossier Backend
require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});

const express = require("express");
const cors = require("cors");
const path = require("path");

// --- Importation des modules locaux ---
// Initialisation de la connexion à la base de données (le fichier s'exécute et se connecte)
require("./config/db");

// Importation des routeurs
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/admin");
const parentRoutes = require("./routes/parentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

// --- Initialisation de l'application Express ---
const app = express();
const PORT = process.env.PORT || 3001;

// --- Middlewares ---
// Activer CORS pour autoriser les requêtes depuis le frontend.
// Pour la production, vous devriez configurer des origines spécifiques.
app.use(cors());

// Middleware pour parser le JSON des corps de requête
app.use(express.json());

// Servir les fichiers statiques (pour les avatars)
app.use('/uploads', express.static(path.join(__dirname, '..', 'public/uploads')));

// --- Routes de l'API ---
// Montage des routeurs sur leurs chemins respectifs
app.use("/api/auth", authRoutes);
app.use("/api/parent", parentRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// --- Gestion des erreurs ---
// Middleware pour les routes non trouvées (404)
app.use((req, res, next) => {
  res.status(404).json({ message: "Route non trouvée" });
});

// Middleware global de gestion des erreurs (doit être le dernier `app.use`)
app.use((err, req, res, next) => {
  console.error(err.stack); // Log l'erreur pour le débogage
  res.status(500).json({ message: "Erreur interne du serveur" });
});

// --- Démarrage du serveur ---
app.listen(PORT, () => {
  console.log(`✅ Serveur backend démarré sur http://localhost:${PORT}`);
});
