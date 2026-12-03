// frontend/src/components/ChangePasswordModal.jsx
import { useState } from 'react';
import API from '../services/api';

function ChangePasswordModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    old_password: '',
    new_password: '',
    new_password2: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const validateForm = () => {
    if (!formData.old_password) {
      setError('Veuillez entrer votre mot de passe actuel');
      return false;
    }
    if (!formData.new_password) {
      setError('Veuillez entrer un nouveau mot de passe');
      return false;
    }
    if (formData.new_password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères');
      return false;
    }
    if (formData.new_password !== formData.new_password2) {
      setError('Les nouveaux mots de passe ne correspondent pas');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      await API.post('/users/change-password/', {
        old_password: formData.old_password,
        new_password: formData.new_password,
        new_password2: formData.new_password2
      });
      setSuccess(true);
      setTimeout(() => {
        onSuccess?.('Mot de passe changé avec succès');
        onClose();
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du changement de mot de passe');
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = (password) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return Math.min(strength, 4);
  };

  const strengthText = ['Très faible', 'Faible', 'Moyen', 'Fort', 'Très fort'];
  const strengthColor = ['#ff4444', '#ff8844', '#ffcc00', '#88cc44', '#44ff44'];

  if (success) {
    return (
      <div className="modal-overlay-modern" onClick={onClose}>
        <div className="modal-modern" style={{ maxWidth: '400px', textAlign: 'center' }}>
          <div className="modal-body-modern" style={{ padding: '2rem' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>✓</div>
            <h3 style={{ color: '#10b981', marginBottom: '0.5rem' }}>Mot de passe changé !</h3>
            <p style={{ color: '#64748b' }}>Votre mot de passe a été mis à jour.</p>
            <button className="btn-outline-modern" onClick={onClose} style={{ marginTop: '1rem' }}>
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay-modern" onClick={onClose}>
      <div className="modal-modern" style={{ maxWidth: '450px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-modern">
          <div className="modal-icon" style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h3>Changer le mot de passe</h3>
          <button className="modal-close-modern" onClick={onClose}>×</button>
        </div>

        <div className="modal-body-modern">
          {error && <div className="error-message-modern">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group-modern">
              <label>Mot de passe actuel</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  name="old_password"
                  value={formData.old_password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '1.2rem'
                  }}
                >
					<i className={showPassword ? "fa-solid fa-eye-slash" : "fa-solid fa-eye"}></i>                </button>
              </div>
            </div>

            <div className="form-group-modern">
              <label>Nouveau mot de passe</label>
              <input
                type={showPassword ? "text" : "password"}
                name="new_password"
                value={formData.new_password}
                onChange={handleChange}
                placeholder="•••••••• (min. 8 caractères)"
                required
              />
              {formData.new_password && (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ height: '4px', background: '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${(passwordStrength(formData.new_password) + 1) * 20}%`,
                      height: '100%',
                      backgroundColor: strengthColor[passwordStrength(formData.new_password)],
                      transition: 'width 0.3s'
                    }} />
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                    Force : {strengthText[passwordStrength(formData.new_password)]}
                  </span>
                </div>
              )}
            </div>

            <div className="form-group-modern">
              <label>Confirmer le nouveau mot de passe</label>
              <input
                type={showPassword ? "text" : "password"}
                name="new_password2"
                value={formData.new_password2}
                onChange={handleChange}
                placeholder="••••••••"
                required
              />
              {formData.new_password && formData.new_password2 && (
                <span style={{
                  fontSize: '0.7rem',
                  color: formData.new_password === formData.new_password2 ? '#10b981' : '#ef4444',
                  marginTop: '4px',
                  display: 'block'
                }}>
                  {formData.new_password === formData.new_password2 ? '✓ Les mots de passe correspondent' : '✗ Les mots de passe ne correspondent pas'}
                </span>
              )}
            </div>

            <div className="modal-footer-modern" style={{ marginTop: '1.5rem', paddingTop: '1rem' }}>
              <button type="button" className="btn-outline-modern" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" className="btn-share-submit" disabled={loading} style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)' }}>
                {loading ? (
                  <>
                    <div className="loading-spinner-small"></div>
                    Modification...
                  </>
                ) : (
                  'Changer le mot de passe'
                )}
              </button>
            </div>
          </form>

          <div style={{
            marginTop: '1rem',
            padding: '0.75rem',
            background: '#f8fafc',
            borderRadius: '10px',
            fontSize: '0.7rem',
            color: '#64748b'
          }}>
            <strong>💡 Notes :</strong>
            <ul style={{ margin: '0.5rem 0 0 1rem', padding: 0 }}>
              <li>Minimum 8 caractères</li>
              <li>Au moins une majuscule et un chiffre</li>
              <li>Évitez les mots de passe déjà utilisés</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChangePasswordModal;