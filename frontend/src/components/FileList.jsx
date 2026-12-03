import { useState, useEffect } from 'react';
import API from '../services/api';

function FileList({ refresh, onDeleteSuccess, onShareClick }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(null);

  useEffect(() => {
    fetchFiles();
  }, [refresh]);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const response = await API.get('/files/list/');
      setFiles(response.data);
      setError('');
    } catch (error) {
      setError('Erreur lors du chargement des fichiers');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (fileId, filename) => {
    setDownloading(fileId);
    
    try {
      const response = await API.get(`/files/download/${fileId}/`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Erreur téléchargement:', error);
      alert(error.response?.data?.error || 'Erreur lors du téléchargement');
    } finally {
      setDownloading(null);
    }
  };

  const handleDelete = async (fileId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce fichier ?')) return;
    
    try {
      await API.delete(`/files/delete/${fileId}/`);
      if (onDeleteSuccess) onDeleteSuccess();
      fetchFiles();
    } catch (error) {
      alert('Erreur lors de la suppression');
    }
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (loading) return (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <div style={{ color: '#64748b' }}>Chargement des fichiers...</div>
    </div>
  );
  
  if (error) return <div className="error-message">{error}</div>;

  if (files.length === 0) return (
    <div className="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
        <polyline points="13 2 13 9 20 9" />
      </svg>
      <div>Aucun fichier stocké</div>
      <div style={{ fontSize: '13px', marginTop: '8px' }}>
        Uploader un fichier pour commencer
      </div>
    </div>
  );

  return (
    <div>
      <h3>Mes fichiers</h3>
      
      <div className="files-container">
        <table className="files-table">
          <thead>
            <tr>
              <th>Nom du fichier</th>
              <th>Taille</th>
              <th>Date d'upload</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file) => (
              <tr key={file.id}>
                <td className="file-name">{file.original_name}</td>
                <td>{formatSize(file.size)}</td>
                <td>{formatDate(file.uploaded_at)}</td>
                <td>
                  <div className="action-buttons">
                    <button
                      className="btn-icon btn-download"
                      onClick={() => handleDownload(file.id, file.original_name)}
                      disabled={downloading === file.id}
                      title="Télécharger"
                    >
                      {downloading === file.id ? (
                        <div className="loading-spinner-small"></div>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      )}
                    </button>
                    
                    {/*   Bouton Partager */}
                    <button
                      className="btn-icon btn-share"
                      onClick={() => onShareClick?.(file)}
                      title="Partager"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                        <polyline points="16 6 12 2 8 6" />
                        <line x1="12" y1="2" x2="12" y2="15" />
                      </svg>
                    </button>
                    
                    <button
                      className="btn-icon btn-delete"
                      onClick={() => handleDelete(file.id)}
                      title="Supprimer"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default FileList;