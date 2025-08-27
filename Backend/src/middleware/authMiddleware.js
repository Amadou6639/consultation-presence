const jwt = require("jsonwebtoken");
const db = require("../config/db");

/**
 * Middleware pour protéger les routes en vérifiant le JWT.
 * Il recherche un token 'Bearer' dans l'en-tête d'autorisation,
 * le vérifie et attache l'objet utilisateur à la requête.
 */
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(" ")[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Récupérer l'utilisateur depuis le token et l'attacher à la requête
      const [users] = await db.query(
        "SELECT id, username, role FROM users WHERE id = ?",
        [decoded.id]
      );

      if (users.length === 0) {
        return res
          .status(401)
          .json({ message: "Non autorisé, utilisateur non trouvé" });
      }

      req.user = users[0];
      next();
    } catch (error) {
      console.error("La vérification du token a échoué:", error);
      res.status(401).json({ message: "Non autorisé, token invalide" });
    }
  }

  if (!token) {
    res.status(401).json({ message: "Non autorisé, pas de token" });
  }
};

// Middleware générique pour vérifier les rôles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Accès refusé. Rôle non autorisé." });
    }
    next();
  };
};

module.exports = { protect, authorize };
