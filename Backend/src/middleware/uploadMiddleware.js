const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Définir le chemin de destination pour les avatars
const avatarUploadPath = path.join(
  __dirname,
  "..",
  "..",
  "public",
  "uploads",
  "avatars"
);

// S'assurer que le dossier de destination existe
fs.mkdirSync(avatarUploadPath, { recursive: true });

// Configuration du stockage pour Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, avatarUploadPath);
  },
  filename: function (req, file, cb) {
    // Générer un nom de fichier unique pour éviter les conflits
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      `avatar-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname)}`
    );
  },
});

// Filtre pour n'accepter que les images
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Seuls les fichiers image sont autorisés !"), false);
  }
};

// Créer l'instance de Multer avec la configuration de stockage
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 1024 * 1024 * 5, // Limite de 5MB
  },
});

module.exports = upload;
