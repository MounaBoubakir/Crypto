import { useState, useEffect, useRef } from 'react';  // added
import { useNavigate } from 'react-router-dom';
import { logout, getCurrentUser } from '../services/auth';
import Upload from '../components/Upload';
import FileList from '../components/FileList';
import SharedFilesList from '../components/SharedFilesList';
import ShareModal from '../components/ShareModal';
import QuotaBar from '../components/QuotaBar';
import ChangePasswordModal from '../components/ChangePasswordModal';  // added
import API from '../services/api';

function Dashboard({ setAuth }) {
  const [user, setUser] = useState(null);
  const [quota, setQuota] = useState(null);
  const [refreshFiles, setRefreshFiles] = useState(false);
  const [refreshShared, setRefreshShared] = useState(false);
  const [activeTab, setActiveTab] = useState('files');
  const [shareModal, setShareModal] = useState({ show: false, file: null });
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  // ÉTATS POUR LE MENU UTILISATEUR
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    fetchQuota();
  }, []);

  // Fermer le menu quand on clique ailleurs
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchQuota = async () => {
    try {
      const response = await API.get('/users/quota/');
      setQuota(response.data);
    } catch (error) {
      console.error('Erreur chargement quota:', error);
    }
  };

  const handleLogout = () => {
    logout();
    setAuth(false);
    navigate('/login');
  };

  const handleUploadSuccess = () => {
    setRefreshFiles(!refreshFiles);
    fetchQuota();
    setMessage('Fichier uploadé avec succès');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleDeleteSuccess = () => {
    setRefreshFiles(!refreshFiles);
    fetchQuota();
    setMessage('Fichier supprimé avec succès');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleShareClick = (file) => {
    setShareModal({ show: true, file });
  };

  const handleShareSuccess = (msg) => {
    setMessage(msg);
    setRefreshShared(!refreshShared);
    setTimeout(() => setMessage(''), 3000);
  };

  // Gestionnaire pour le succès du changement de mot de passe
  const handlePasswordChangeSuccess = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const getInitials = (name) => {
    return name ? name.charAt(0).toUpperCase() : 'U';
  };

  return (
    <div className="dashboard-wrapper">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            Crypto_SSI
          </h2>
        </div>
        
        <div className="sidebar-nav">
          <div
            className={`nav-item ${activeTab === 'files' ? 'active' : ''}`}
            onClick={() => setActiveTab('files')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
              <polyline points="13 2 13 9 20 9" />
            </svg>
            <span>Mes fichiers</span>
          </div>
          
          <div
            className={`nav-item ${activeTab === 'shared' ? 'active' : ''}`}
            onClick={() => setActiveTab('shared')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
            <span>Partagés avec moi</span>
          </div>
          
          <div
            className={`nav-item ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3v12m0 0-3-3m3 3 3-3M5 21h14" />
              <path d="M5 15h14" />
            </svg>
            <span>Uploader</span>
          </div>
          
          <div
            className={`nav-item ${activeTab === 'storage' ? 'active' : ''}`}
            onClick={() => setActiveTab('storage')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
            <span>Stockage</span>
          </div>
        </div>
        
        {/* add menu user change pass */}
        <div className="sidebar-footer" ref={userMenuRef}>
          <div className="user-profile" onClick={() => setShowUserMenu(!showUserMenu)} style={{ cursor: 'pointer' }}>
            <div className="user-avatar">
              {getInitials(user?.username)}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.username}</div>
              <div className="user-email">{user?.email || 'utilisateur'}</div>
            </div>
            <button className="logout-btn" onClick={(e) => { e.stopPropagation(); handleLogout(); }} title="Déconnexion">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
          
          {/* menu pour user change pass */}
          {showUserMenu && (
            <div className="user-dropdown-menu">
              <div className="dropdown-item" onClick={() => {
                setShowUserMenu(false);
                setShowPasswordModal(true);
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>Changer le mot de passe</span>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Main Content */}
      <div className="main-content">
        <div className="main-header">
          <h1 className="page-title">
            {activeTab === 'files' && 'Mes fichiers'}
            {activeTab === 'shared' && 'Fichiers partagés avec moi'}
            {activeTab === 'upload' && 'Uploader un fichier'}
            {activeTab === 'storage' && 'Espace de stockage'}
          </h1>
        </div>
        
        <div className="content-area">
          {message && <div className="success-message">{message}</div>}
          
          {activeTab === 'storage' && quota && (
            <QuotaBar quota={quota} 
            onFreeSpace={() => setActiveTab('files')} />
          )}
         
          
          {activeTab === 'upload' && (
            <div className="card">
              <Upload onUploadSuccess={handleUploadSuccess} />
            </div>
          )}
          
          {activeTab === 'files' && (
            <div className="card">
              <FileList 
                refresh={refreshFiles} 
                onDeleteSuccess={handleDeleteSuccess}
                onShareClick={handleShareClick}
              />
            </div>
          )}
          
          {activeTab === 'shared' && (
            <div className="card">
              <SharedFilesList 
                refresh={refreshShared}
                onSuccess={handleShareSuccess}
              />
            </div>
          )}
        </div>
      </div>
      
      {/* Modal de partage */}
      {shareModal.show && (
        <ShareModal
          file={shareModal.file}
          onClose={() => setShareModal({ show: false, file: null })}
          onSuccess={handleShareSuccess}
        />
      )}
      
      {/* ✅ MODAL CHANGEMENT MOT DE PASSE */}
      {showPasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowPasswordModal(false)}
          onSuccess={handlePasswordChangeSuccess}
        />
      )}
    </div>
  );
}

export default Dashboard;