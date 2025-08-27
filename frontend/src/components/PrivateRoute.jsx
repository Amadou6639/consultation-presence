import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Un composant de type "garde" pour protéger les routes.
 * Il vérifie si un utilisateur est authentifié et s'il a le rôle requis
 * pour accéder à une page.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children - Le composant à afficher si l'utilisateur est autorisé.
 * @param {string[]} [props.roles] - Un tableau de rôles autorisés à accéder à la route.
 */
const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  // 1. Pendant que le contexte d'authentification vérifie l'utilisateur (ex: au rechargement de la page),
  //    on affiche un message de chargement pour éviter une redirection prématurée.
  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "50px" }}>
        <h2>Chargement...</h2>
      </div>
    );
  }

  // 2. Si le chargement est terminé et qu'il n'y a pas d'utilisateur,
  //    on redirige vers la page de connexion.
  //    `state={{ from: location }}` permet de se souvenir de la page où l'utilisateur voulait aller.
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Si la route requiert des rôles spécifiques et que le rôle de l'utilisateur n'est pas inclus,
  //    on le redirige vers une page indiquant un accès non autorisé.
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // 4. Si toutes les vérifications passent, on affiche le composant enfant (la page protégée).
  return children;
};

export default PrivateRoute;
