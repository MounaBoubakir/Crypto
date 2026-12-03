import { useState } from 'react';
import API from '../services/api';

function QuotaBar({ quota, onFreeSpace }) {
    const [showExtendModal, setShowExtendModal] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const usedMB = (quota.used / 1024 / 1024).toFixed(1);
    const maxMB = (quota.max / 1024 / 1024).toFixed(0);
    const percentage = quota.percentage || 0;

    const plans = [
        { mb: 500, label: 'Standard', size: '500 MB', color: '#3b82f6' },
        { mb: 1024, label: 'Premium ⭐', size: '1 GB', color: '#f97316' },
        { mb: 5120, label: 'Pro', size: '5 GB', color: '#8b5cf6' },
    ];

    const getColor = () => {
        if (percentage < 50) return '#10b981';
        if (percentage < 80) return '#f97316';
        return '#ef4444';
    };

    const getAlertStyle = () => {
        if (quota.level === 'BLOCKED' || quota.level === 'CRITICAL') {
            return { background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px' };
        }
        if (quota.level === 'HIGH' || quota.level === 'WARNING') {
            return { background: '#fff8e1', border: '1px solid #fde68a', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px' };
        }
        return null;
    };

    const handleClose = () => {
        setShowExtendModal(false);
        setError('');
        setMessage('');
        setSelectedPlan(null);
        setReason('');
        setSuccess(false);
    };

    const handleRequestExtension = async () => {
        if (!selectedPlan) {
            setError('Veuillez choisir un plan');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await API.post('/users/quota-extension/', {
                requested_quota_mb: selectedPlan,
                reason: reason
            });
            setSuccess(true);
            setTimeout(() => {
                handleClose();
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la demande');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {/* Alerte quota */}
            {getAlertStyle() && (
                <div style={getAlertStyle()}>
                    <span style={{ fontSize: '14px', fontWeight: '600' }}>
                        {quota.message}
                    </span>
                </div>
            )}

            {/* Carte quota principale */}
            <div className="quota-card">
                <div className="quota-header">
                    <span>Espace de stockage</span>
                    <span>{usedMB} MB / {maxMB} MB</span>
                </div>

                <div className="quota-bar">
                    <div
                        className="quota-fill"
                        style={{
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor: getColor()
                        }}
                    />
                </div>

                <div className="quota-stats" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                    <span>
                        {quota.level === 'BLOCKED' ? (
                            <span style={{ color: '#ef4444' }}>🚫 Quota épuisé</span>
                        ) : quota.level === 'CRITICAL' || quota.level === 'HIGH' ? (
                            <span style={{ color: '#ef4444' }}>⚠️ Espace critique</span>
                        ) : quota.level === 'WARNING' ? (
                            <span style={{ color: '#f97316' }}>⚠️ Espace limité</span>
                        ) : (
                            <span style={{ color: '#10b981' }}>✓ Espace disponible</span>
                        )}
                    </span>

                    <div style={{ display: 'flex', gap: '8px' }}>
                        {/*  Bouton Libérer — icône corbeille de FileList */}
                        <button
                            className="btn btn-secondary"
                            style={{ fontSize: '13px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                            onClick={onFreeSpace}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                            Libérer espace
                        </button>

                        {/*  Bouton Étendre — icône plus dans cercle */}
                        <button
                            className="btn"
                            style={{ fontSize: '13px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                            onClick={() => setShowExtendModal(true)}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="16" />
                                <line x1="8" y1="12" x2="16" y2="12" />
                            </svg>
                            Étendre l'espace
                        </button>
                    </div>
                </div>

                {/* Stats détaillées */}
                <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: '#0b2b4f' }}>{usedMB} MB</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>Utilisé</div>
                    </div>
                    <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: '#10b981' }}>
                            {(quota.remaining / 1024 / 1024).toFixed(1)} MB
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>Disponible</div>
                    </div>
                    <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: '#f97316' }}>{quota.files_count || 0}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>Fichiers</div>
                    </div>
                </div>
            </div>

            {/* MODAL EXTENSION */}
            {showExtendModal && (
                <div className="modal-overlay-modern" onClick={handleClose}>
                    <div className="modal-modern" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>

                        {/* Succès */}
                        {success ? (
                            <div className="modal-body-modern" style={{ padding: '1.5rem', textAlign: 'center' }}>
                                <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>✓</div>
                                <h3 style={{ color: '#10b981', marginBottom: '0.5rem' }}>Demande envoyée !</h3>
                                <p style={{ color: '#64748b', fontSize: '0.875rem' }}>Un administrateur va examiner votre demande.</p>
                                <button className="btn-outline-modern" onClick={handleClose} style={{ marginTop: '1rem' }}>
                                    Fermer
                                </button>
                            </div>
                        ) : (
                            <>
                                {/* Header */}
                                <div className="modal-header-modern" style={{ padding: '14px 18px 0' }}>
                                    <div className="modal-icon" style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)' }}>
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
                                            <path d="M12 2v20M2 12h20" />
                                        </svg>
                                    </div>
                                    <h3>Étendre mon espace</h3>
                                    <button className="modal-close-modern" onClick={handleClose}>×</button>
                                </div>

                                {/* Body */}
                                <div className="modal-body-modern" style={{ padding: '14px 18px' }}>
                                    {error && <div className="error-message-modern">{error}</div>}

                                    <p style={{ color: '#64748b', marginBottom: '12px', fontSize: '13px' }}>
                                        Choisissez un plan pour augmenter votre espace de stockage.
                                        Votre demande sera examinée par un administrateur.
                                    </p>

                                    {/* Plans */}
                                    <div className="form-group-modern" style={{ marginBottom: '10px' }}>
                                        <label>Choisir un plan</label>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                            {plans.map(plan => (
                                                <div
                                                    key={plan.mb}
                                                    onClick={() => setSelectedPlan(plan.mb)}
                                                    style={{
                                                        padding: '10px 14px',
                                                        border: selectedPlan === plan.mb
                                                            ? `2px solid ${plan.color}`
                                                            : '1.5px solid #e2e8f0',
                                                        borderRadius: '10px',
                                                        cursor: 'pointer',
                                                        background: selectedPlan === plan.mb
                                                            ? `${plan.color}10`
                                                            : 'white',
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                        transition: 'all 0.2s'
                                                    }}
                                                >
                                                    <div>
                                                        <div style={{ fontWeight: '600', color: '#0b2b4f', fontSize: '0.85rem' }}>
                                                            {plan.label}
                                                        </div>
                                                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                                            {plan.size} de stockage
                                                        </div>
                                                    </div>
                                                    {selectedPlan === plan.mb && (
                                                        <span style={{ color: plan.color, fontSize: '16px' }}>✓</span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Raison */}
                                    <div className="form-group-modern" style={{ marginBottom: '10px' }}>
                                        <label>Raison (optionnel)</label>
                                        <textarea
                                            placeholder="Pourquoi avez-vous besoin de plus d'espace ?"
                                            value={reason}
                                            onChange={(e) => setReason(e.target.value)}
                                            style={{ height: '60px', resize: 'none' }}
                                        />
                                    </div>

                                    {/* Note */}
                                    <div style={{
                                        padding: '8px 10px',
                                        background: '#f8fafc',
                                        borderRadius: '8px',
                                        fontSize: '0.7rem',
                                        color: '#64748b'
                                    }}>
                                        <strong>💡 Note :</strong> Votre demande sera traitée par un administrateur dans les plus brefs délais.
                                    </div>

                                    {/* Footer */}
                                    <div className="modal-footer-modern" style={{ marginTop: '1rem', paddingTop: '0.75rem' }}>
                                        <button className="btn-outline-modern" onClick={handleClose}>
                                            Annuler
                                        </button>

                                        {/* ✅ Bouton demander extension — icône plus dans cercle */}
                                        <button
                                            className="btn-share-submit"
                                            onClick={handleRequestExtension}
                                            disabled={loading || !selectedPlan}
                                            style={{
                                                background: 'linear-gradient(135deg, #f97316, #ea580c)',
                                                opacity: loading || !selectedPlan ? 0.7 : 1,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            {loading ? (
                                                <>
                                                    <div className="loading-spinner-small"></div>
                                                    Envoi...
                                                </>
                                            ) : (
                                                <>
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                        <circle cx="12" cy="12" r="10" />
                                                        <line x1="12" y1="8" x2="12" y2="16" />
                                                        <line x1="8" y1="12" x2="16" y2="12" />
                                                    </svg>
                                                    Demander l'extension
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

export default QuotaBar;