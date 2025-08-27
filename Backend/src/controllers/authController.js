const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

// @desc    Inscrire un nouvel utilisateur
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({
      message:
        "Veuillez fournir un nom d'utilisateur, un mot de passe et un rôle.",
    });
  }

  // Ajout d'une validation pour la longueur du mot de passe
  if (password.length < 8) {
    return res.status(400).json({
      message: "Le mot de passe doit contenir au moins 8 caractères.",
    });
  }

  // Seuls les parents et les enseignants peuvent s'inscrire via ce formulaire.
  if (!["teacher", "parent"].includes(role)) {
    return res.status(400).json({
      message: "Le rôle spécifié n'est pas valide pour l'inscription.",
    });
  }

  try {
    const [existingUsers] = await db.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );
    if (existingUsers.length > 0) {
      return res
        .status(409)
        .json({ message: "Ce nom d'utilisateur est déjà pris." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
      [username, hashedPassword, role]
    );

    res.status(201).json({
      message: "Utilisateur créé avec succès.",
      userId: result.insertId,
    });
  } catch (error) {
    console.error("Erreur lors de l'inscription:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Authentifier un utilisateur & obtenir un token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ message: "Nom d'utilisateur et mot de passe requis." });
  }

  try {
    const [users] = await db.query("SELECT * FROM users WHERE username = ?", [
      username,
    ]);

    if (users.length === 0) {
      console.log(`[Auth] Login failed: User '${username}' not found.`);
      return res.status(401).json({ message: "Identifiants invalides." });
    }

    const user = users[0];

    // --- AJOUT POUR LE DÉBOGAGE ---
    // Affiche l'objet utilisateur récupéré de la base de données dans la console du backend.
    // Cela vous aidera à vérifier si la colonne du mot de passe s'appelle bien `password_hash`.
    console.log("[Auth] User object from DB:", user);
    // --- FIN DE L'AJOUT POUR LE DÉBOGAGE ---

    // Vérification de sécurité : s'assurer que l'utilisateur a un mot de passe
    // dans la base de données. Si ce n'est pas le cas, bcrypt plantera.
    if (!user.password_hash) {
      console.error(
        `Tentative de connexion pour l'utilisateur '${username}' qui n'a pas de mot de passe enregistré.`
      );
      // On renvoie le même message d'erreur pour ne pas donner d'indices à un attaquant.
      return res.status(401).json({ message: "Identifiants invalides." });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      console.log(
        `[Auth] Login failed: Invalid password for user '${username}'.`
      );
      return res.status(401).json({ message: "Identifiants invalides." });
    }

    if (!process.env.JWT_SECRET) {
      console.error(
        "FATAL ERROR: La variable d'environnement JWT_SECRET n'est pas définie."
      );
      return res
        .status(500)
        .json({ message: "Erreur de configuration du serveur." });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Retirer le mot de passe haché de l'objet utilisateur renvoyé
    const { password_hash: _, ...userWithoutPassword } = user;

    res.json({ token, user: userWithoutPassword });
  } catch (error) {
    console.error("Erreur lors de la connexion:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Obtenir le profil de l'utilisateur connecté
// @route   GET /api/auth/profile
// @access  Privé
const getProfile = async (req, res) => {
  // req.user est défini par le middleware `protect` qui a déjà récupéré l'utilisateur
  const { password_hash: _, ...userWithoutPassword } = req.user;
  res.json(userWithoutPassword);
};

// @desc    Mettre à jour le mot de passe de l'utilisateur connecté
// @route   PUT /api/auth/update-password
// @access  Privé
const updatePassword = async (req, res) => {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Veuillez fournir le mot de passe actuel et le nouveau mot de passe." });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ message: "Le nouveau mot de passe doit contenir au moins 8 caractères." });
  }

  try {
    // 1. Récupérer l'utilisateur et son hash de mot de passe
    const [users] = await db.query("SELECT * FROM users WHERE id = ?", [userId]);
    if (users.length === 0) {
      return res.status(404).json({ message: "Utilisateur non trouvé." });
    }
    const user = users[0];

    // 2. Vérifier le mot de passe actuel
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Le mot de passe actuel est incorrect." });
    }

    // 3. Hasher et mettre à jour le nouveau mot de passe
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [hashedNewPassword, userId]);

    res.json({ message: "Mot de passe mis à jour avec succès." });
  } catch (error) {
    console.error("Erreur lors de la mise à jour du mot de passe:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

// @desc    Mettre à jour l'avatar de l'utilisateur connecté
// @route   POST /api/auth/profile/avatar
// @access  Privé
const updateAvatar = async (req, res) => {
  const userId = req.user.id;

  if (!req.file) {
    return res.status(400).json({ message: "Aucun fichier n'a été envoyé." });
  }

  // Construire l'URL accessible publiquement
  const avatarUrl = `/uploads/avatars/${req.file.filename}`;

  try {
    // Mettre à jour l'URL de l'avatar dans la base de données
    await db.query("UPDATE users SET profile_picture_url = ? WHERE id = ?", [avatarUrl, userId]);

    res.json({ message: "Avatar mis à jour avec succès.", profile_picture_url: avatarUrl });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de l'avatar:", error);
    res.status(500).json({ message: "Erreur interne du serveur." });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updatePassword,
  updateAvatar,
};
