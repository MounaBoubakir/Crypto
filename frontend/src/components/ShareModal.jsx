import { useState } from 'react';
import { shareFile } from '../services/api';

function ShareModal({ file, onClose, onSuccess }) {
  const [username, setUsername] = useState('');
  const [expiresDays, setExpiresDays] = useState('');
  const [canShare, setCanShare] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = {
        username,
        can_share: canShare,
        message
      };
      if (expiresDays) {
        data.expires_days = parseInt(expiresDays);
      }

      await shareFile(file.id, data);
      onSuccess?.(`Fichier "${file.original_name}" partagé avec ${username}`);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du partage');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay-modern" onClick={onClose}>
      <div className="modal-modern share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-modern">
          <div className="modal-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
          </div>
          <h3>Partager un fichier</h3>
          <button className="modal-close-modern" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body-modern">
          <div className="file-preview">
            <div className="file-preview-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <polyline points="13 2 13 9 20 9" />
              </svg>
            </div>
            <div className="file-preview-info">
              <span className="file-preview-name">{file.original_name}</span>
              <span className="file-preview-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
            </div>
          </div>
          
          {error && <div className="error-message-modern">{error}</div>}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group-modern">
              <label>Nom d'utilisateur du destinataire *</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ex: bob"
                required
              />
            </div>
            
            <div className="form-group-modern">
              <label>Expiration (jours)</label>
              <input
                type="number"
                value={expiresDays}
                onChange={(e) => setExpiresDays(e.target.value)}
                placeholder="Laisser vide = jamais"
                min="1"
                max="30"
              />
            </div>
            
            <div className="form-group-modern checkbox-modern">
              <label>
                <input
                  type="checkbox"
                  checked={canShare}
                  onChange={(e) => setCanShare(e.target.checked)}
                />
                <span>Le destinataire peut re-partager</span>
              </label>
            </div>
            
            <div className="form-group-modern">
              <label>Message (optionnel)</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows="3"
                placeholder="Ajoutez un message pour le destinataire..."
              />
            </div>
            
            <div className="modal-footer-modern">
              <button type="button" className="btn-outline-modern" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" className="btn-share-submit" disabled={loading}>
                {loading ? (
                  <>
                    <div className="loading-spinner-small"></div>
                    Partage en cours...
                  </>
                ) : (
                  'Partager'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ShareModal;