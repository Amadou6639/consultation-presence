import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
} from "react-image-crop";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./ProfilePage.css";
import "react-image-crop/dist/ReactCrop.css";

const ProfilePage = () => {
  const { user, updateUser } = useAuth(); // Utiliser le contexte pour l'utilisateur et la mise à jour
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  // State pour le recadrage
  const [imgSrc, setImgSrc] = useState("");
  const imgRef = useRef(null);
  const [crop, setCrop] = useState();
  const [completedCrop, setCompletedCrop] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (newPassword !== confirmPassword) {
      setError("Les nouveaux mots de passe ne correspondent pas.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Le nouveau mot de passe doit faire au moins 8 caractères.");
      return;
    }

    setLoading(true);
    try {
      const { message } = await api.auth.updatePassword({
        currentPassword,
        newPassword,
      });
      setSuccessMessage(message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  const onSelectFile = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setCrop(undefined); // Réinitialiser le recadrage
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        setImgSrc(reader.result?.toString() || "");
        setIsCropModalOpen(true);
      });
      reader.readAsDataURL(file);
    }
  };

  function onImageLoad(e) {
    const { width, height } = e.currentTarget;
    const crop = centerCrop(
      makeAspectCrop(
        {
          unit: "%",
          width: 90,
        },
        1, // Aspect ratio 1:1
        width,
        height
      ),
      width,
      height
    );
    setCrop(crop);
    setCompletedCrop(crop);
  }

  async function onUploadCrop() {
    if (!completedCrop || !imgRef.current) {
      setError("La zone de recadrage est invalide.");
      return;
    }

    const image = imgRef.current;
    const canvas = document.createElement("canvas");
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    canvas.width = Math.floor(completedCrop.width * scaleX);
    canvas.height = Math.floor(completedCrop.height * scaleY);

    const ctx = canvas.getContext("2d");
    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg"));
    if (!blob) {
      setError("Impossible de créer l'image recadrée.");
      return;
    }

    if (!selectedFile) {
      setError("Aucun fichier sélectionné.");
      return;
    }
    const formData = new FormData();
    formData.append("avatar", blob, selectedFile.name);

    try {
      setError("");
      setSuccessMessage("");
      const { profile_picture_url } = await api.auth.updateAvatar(formData);
      updateUser({ profile_picture_url }); // Mettre à jour le contexte
      setSuccessMessage("Photo de profil mise à jour !");
      setIsCropModalOpen(false); // Fermer la modale
    } catch (err) {
      setError(
        err.response?.data?.message || "Erreur lors de l'envoi de l'image."
      );
    }
  };

  const triggerFileSelect = () => fileInputRef.current.click();

  const avatarUrl = user?.profile_picture_url || "/default-avatar.png";

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Mon Profil</h1>
        <Link to="/dashboard" className="btn btn-secondary">
          Retour au Tableau de Bord
        </Link>
      </div>

      <div className="profile-container">
        <div className="card profile-card avatar-card">
          <h2>Photo de profil</h2>
          <img src={avatarUrl} alt="Avatar" className="profile-avatar" />
          <input
            type="file"
            ref={fileInputRef}
            onChange={onSelectFile}
            style={{ display: "none" }}
            accept="image/png, image/jpeg"
          />
          <button className="btn btn-secondary" onClick={triggerFileSelect}>
            Changer la photo
          </button>
        </div>

        <div className="card profile-card password-card">
          <h2>Changer le mot de passe</h2>
          <form onSubmit={handleSubmit}>
            {error && <p className="error-message">{error}</p>}
            {successMessage && (
              <p className="success-message">{successMessage}</p>
            )}
            <div className="form-group">
              <label htmlFor="currentPassword">Mot de passe actuel</label>
              <input
                type="password"
                id="currentPassword"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="newPassword">Nouveau mot de passe</label>
              <input
                type="password"
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength="8"
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirmPassword">
                Confirmer le nouveau mot de passe
              </label>
              <input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? "Mise à jour..." : "Mettre à jour le mot de passe"}
            </button>
          </form>
        </div>
      </div>

      {/* Fenêtre modale de recadrage */}
      {isCropModalOpen && (
        <div className="crop-modal-overlay">
          <div className="crop-modal-content">
            <h2>Recadrer l'image</h2>
            {imgSrc && (
              <ReactCrop
                crop={crop}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={1}
                minWidth={100}
                minHeight={100}
              >
                <img
                  ref={imgRef}
                  alt="Recadrage"
                  src={imgSrc}
                  onLoad={onImageLoad}
                />
              </ReactCrop>
            )}
            <div className="crop-modal-actions">
              <button className="btn btn-secondary" onClick={() => setIsCropModalOpen(false)}>Annuler</button>
              <button className="btn btn-primary" onClick={onUploadCrop}>Confirmer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
