import { useState, useRef } from 'react';
import API from '../services/api';

function Upload({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (selectedFile) => {
    if (selectedFile) {
      setFile(selectedFile);
      setError('');
      setSuccess('');
    }
  };

  const handleFileChange = (e) => {
    handleFileSelect(e.target.files[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Veuillez sélectionner un fichier');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      await API.post('/files/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setSuccess(`Fichier "${file.name}" uploadé et chiffré avec succès`);
      setFile(null);
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      if (onUploadSuccess) onUploadSuccess();
      
    } catch (error) {
      setError(error.response?.data?.error || 'Erreur lors de l\'upload');
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div>
      <h3>Uploader un fichier</h3>
      
      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}
      
      <div
        className={`upload-area ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="upload-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 3v12m0 0-3-3m3 3 3-3M5 21h14" />
            <path d="M5 15h14" />
          </svg>
        </div>
        <div className="upload-text">
          Cliquez ou glissez-déposez un fichier ici
        </div>
        <div className="upload-hint">
          Tous les fichiers sont chiffrés avant l'upload
        </div>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          disabled={uploading}
          className="file-input"
        />
      </div>
      
      {file && (
        <div className="selected-file">
          <div>
            <strong>{file.name}</strong>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
              {formatFileSize(file.size)}
            </div>
          </div>
          <button 
            className="btn" 
            onClick={handleUpload} 
            disabled={uploading}
          >
            {uploading ? (
              <>
                <div className="loading-spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></div>
                Chiffrement...
              </>
            ) : (
              'Uploader'
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default Upload;