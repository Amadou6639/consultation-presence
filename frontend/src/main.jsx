import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx"; // Mise à jour après renommage
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
/* Nous remplaçons le CSS de base par notre fichier de style plus complet */
import "./assets/styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
