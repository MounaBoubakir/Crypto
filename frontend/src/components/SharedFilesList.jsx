import { useState, useEffect } from 'react';
import { listSharedFiles, downloadSharedFile, unshareFile, shareFile } from '../services/api';

function SharedFilesList({ refresh, onSuccess }) {
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(null);
  const [reshareModal, setReshareModal] = useState({ 
    show: false, 
    share: null, 
    username: '', 
    expiresDays: '', 
    canShare: false, 
    message: '' 
  });
  const [resharing, setResharing] = useState(false);

  useEffect(() => {
    fetchSharedFiles();
  }, [refresh]);

  const fetchSharedFiles = async () => {
    try {
      setLoading(true);
      const response = await listSharedFiles();
      setShares(response.data.shares || []);
      setError('');
    } catch (err) {
      setError('Erreur lors du chargement des fichiers partagés');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (shareId, filename) => {
    setDownloading(shareId);
    try {
      const response = await downloadSharedFile(shareId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      onSuccess?.('Fichier téléchargé avec succès');
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur lors du téléchargement');
    } finally {
      setDownloading(null);
    }
  };

  const handleUnshare = async (shareId) => {
    if (!confirm('Voulez-vous vraiment révoquer ce partage ?')) return;
    try {
      await unshareFile(shareId);
      fetchSharedFiles();
      onSuccess?.('Partage révoqué avec succès');
    } catch (err) {
      alert('Erreur lors de la révocation');
    }
  };

  const handleReshare = (share) => {
    setReshareModal({
      show: true,
      share: share,
      username: '',
      expiresDays: '',
      canShare: false,
      message: ''
    });
  };

  const submitReshare = async () => {
    const { share, username, expiresDays, canShare, message } = reshareModal;
    if (!username) {
      alert('Nom d\'utilisateur requis');
      return;
    }

    setResharing(true);
    try {
      const data = {
        username,
        can_share: canShare,
        message
      };
      if (expiresDays) {
        data.expires_days = parseInt(expiresDays);
      }

      await shareFile(share.file_id, data);
      onSuccess?.(`Fichier repartagé avec ${username}`);
      setReshareModal({ show: false, share: null, username: '', expiresDays: '', canShare: false, message: '' });
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur lors du repartage');
    } finally {
      setResharing(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Jamais';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getPermissionLabel = (share) => {
    if (share.can_share) {
      return '📤 Peut repartager';
    }
    return '🔒 Téléchargement uniquement';
  };

  if (loading) return (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <div>Chargement des fichiers partagés...</div>
    </div>
  );

  if (error) return <div className="error-message">{error}</div>;

  if (shares.length === 0) return (
    <div className="empty-state-modern">
      <div className="empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      </div>
      <h4>Aucun fichier partagé</h4>
      <p>Les fichiers partagés avec vous apparaîtront ici</p>
    </div>
  );

  return (
    <div className="shared-files-modern">
      <div className="shared-header">
        <h3>Fichiers partagés avec moi</h3>
        <p className="shared-subtitle">Fichiers que d'autres utilisateurs ont partagés avec vous</p>
      </div>
      
      <div className="files-container-modern">
        <table className="files-table-modern">
          <thead>
            <tr>
              <th>Nom du fichier</th>
              <th>Partagé par</th>
              <th>Taille</th>
              <th>Expire le</th>
              <th>Permissions</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shares.map((share) => (
              <tr key={share.id} className="file-row">
                <td className="file-name-modern">
                  <div className="file-icon-small">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                      <polyline points="13 2 13 9 20 9" />
                    </svg>
                  </div>
                  <span>{share.original_name}</span>
                </td>
                <td>
                  <div className="shared-by">
                    <span className="shared-by-avatar">
                      {share.shared_by_name?.charAt(0).toUpperCase()}
                    </span>
                    <span>{share.shared_by_name}</span>
                  </div>
                </td>
                <td>
                  <span className="file-size-badge">{share.file_size_mb} MB</span>
                </td>
                <td>
                  {share.expires_at ? (
                    <span className={`expiry-date ${share.is_expired ? 'expired' : 'active'}`}>
                      {formatDate(share.expires_at)}
                      {share.is_expired && <span className="expired-tag"> Expiré</span>}
                    </span>
                  ) : (
                    <span className="no-expiry">Jamais</span>
                  )}
                </td>
                <td>
                  <span className={`permission-badge-modern ${share.can_share ? 'can-share' : 'read-only'}`}>
                    {share.can_share ? '📤 Peut repartager' : '🔒 Lecture seule'}
                  </span>
                </td>
                <td>
                  <div className="action-buttons-modern">
                    <button
                      className="btn-icon-modern btn-download-modern"
                      onClick={() => handleDownload(share.id, share.original_name)}
                      disabled={downloading === share.id || share.is_expired}
                      title="Télécharger"
                    >
                      {downloading === share.id ? (
                        <div className="loading-spinner-small"></div>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      )}
                    </button>
                    
                    {share.can_share && !share.is_expired && (
                      <button
                        className="btn-icon-modern btn-share-modern"
                        onClick={() => handleReshare(share)}
                        title="Repartager"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                          <polyline points="16 6 12 2 8 6" />
                          <line x1="12" y1="2" x2="12" y2="15" />
                        </svg>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal de repartage modernisée */}
      {reshareModal.show && (
        <div className="modal-overlay-modern" onClick={() => setReshareModal({ ...reshareModal, show: false })}>
          <div className="modal-modern" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-modern">
              <div className="modal-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                  <polyline points="16 6 12 2 8 6" />
                  <line x1="12" y1="2" x2="12" y2="15" />
                </svg>
              </div>
              <h3>Repartager : {reshareModal.share?.original_name}</h3>
              <button className="modal-close-modern" onClick={() => setReshareModal({ ...reshareModal, show: false })}>×</button>
            </div>
            
            <div className="modal-body-modern">
              <div className="form-group-modern">
                <label>Nom d'utilisateur du destinataire *</label>
                <input
                  type="text"
                  value={reshareModal.username}
                  onChange={(e) => setReshareModal({ ...reshareModal, username: e.target.value })}
                  placeholder="ex: charlie"
                  required
                />
              </div>
              
              <div className="form-group-modern">
                <label>Expiration (jours)</label>
                <input
                  type="number"
                  value={reshareModal.expiresDays}
                  onChange={(e) => setReshareModal({ ...reshareModal, expiresDays: e.target.value })}
                  placeholder="Laisser vide = jamais"
                  min="1"
                  max="30"
                />
              </div>
              
              <div className="form-group-modern checkbox-modern">
                <label>
                  <input
                    type="checkbox"
                    checked={reshareModal.canShare}
                    onChange={(e) => setReshareModal({ ...reshareModal, canShare: e.target.checked })}
                  />
                  <span>Le destinataire peut re-partager</span>
                </label>
              </div>
              
              <div className="form-group-modern">
                <label>Message (optionnel)</label>
                <textarea
                  value={reshareModal.message}
                  onChange={(e) => setReshareModal({ ...reshareModal, message: e.target.value })}
                  rows="3"
                  placeholder="Ajoutez un message pour le destinataire..."
                />
              </div>
            </div>
            
            <div className="modal-footer-modern">
              <button type="button" className="btn-outline-modern" onClick={() => setReshareModal({ ...reshareModal, show: false })}>
                Annuler
              </button>
              <button type="button" className="btn-share-submit" onClick={submitReshare} disabled={resharing}>
                {resharing ? (
                  <>
                    <div className="loading-spinner-small"></div>
                    Repartage en cours...
                  </>
                ) : (
                  'Repartager'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SharedFilesList;