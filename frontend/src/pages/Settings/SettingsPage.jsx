import { useState, useEffect } from 'react';
import ProfileAvatar from '../../components/common/ProfileAvatar.jsx';
import api from '../../services/api.js';
import { authStore } from '../../store/auth.js';

const roleOptions = [
  ['administrateur', 'Administrateur'],
  ['directeur', 'Directeur'],
  ['direction', 'Direction'],
  ['gestionnaire', 'Gestionnaire'],
  ['comptable', 'Comptable'],
  ['agent', 'Agent'],
  ['secretaire', 'Secrétaire']
];

// ✅ Indicateur de force du mot de passe
function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: '' };
  
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  
  if (score <= 2) return { score, label: 'Faible', color: '#a44231' };
  if (score <= 3) return { score, label: 'Moyen', color: '#e27459' };
  if (score <= 4) return { score, label: 'Fort', color: '#63a17c' };
  return { score, label: 'Très fort', color: '#28714e' };
}

export default function SettingsPage({ session, assetUrl, onResult, onSessionChange }) {
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmation: '' });
  const [sessionInfo, setSessionInfo] = useState(null);

  const passwordStrength = getPasswordStrength(password.newPassword);

  // ✅ Charger les infos de session
  useEffect(() => {
    async function loadSessionInfo() {
      try {
        const response = await api.get('/auth/me');
        const data = response.data?.data || response.data;
        setSessionInfo(data);
      } catch (error) {
        console.error('Erreur chargement session:', error);
      }
    }
    loadSessionInfo();
  }, []);

  async function updateAvatar(event) { 
    const file = event.target.files?.[0]; 
    if (!file) return; 
    
    if (file.size > 2 * 1024 * 1024) {
      onResult?.('Image trop volumineuse. Maximum 2 Mo.', 'error');
      event.target.value = '';
      return;
    }
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      onResult?.('Format non supporté. Utilisez JPG, PNG ou WebP.', 'error');
      event.target.value = '';
      return;
    }
    
    setAvatarSaving(true); 
    
    try { 
      const payload = new FormData(); 
      payload.append('avatar', file); 
      
      let response;
      try {
        response = await api.post('/auth/me/avatar', payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } catch (error) {
        if (error.response?.status === 400 || error.response?.status === 404) {
          response = await api.post('/users/me/avatar', payload, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        } else {
          throw error;
        }
      }
      
      const updatedSession = response.data?.data || response.data?.user || response.data;
      
      if (onSessionChange && updatedSession) {
        onSessionChange(updatedSession);
      }
      
      onResult?.('Photo de profil mise à jour', 'success'); 
    } catch (error) { 
      onResult?.(error.response?.data?.error || 'Mise à jour de la photo impossible', 'error'); 
    } finally { 
      setAvatarSaving(false); 
      event.target.value = ''; 
    } 
  }
  
  async function updatePassword(event) { 
    event.preventDefault(); 
    
    if (password.newPassword !== password.confirmation) {
      return onResult?.('La confirmation ne correspond pas au nouveau mot de passe', 'error'); 
    }

    if (passwordStrength.score < 3) {
      return onResult?.('Le mot de passe est trop faible. Utilisez au moins 8 caractères avec majuscules et chiffres.', 'error');
    }
    
    setPasswordSaving(true); 
    
    try { 
      await api.patch('/auth/me/password', { 
        currentPassword: password.currentPassword, 
        newPassword: password.newPassword 
      }); 
      
      setPassword({ currentPassword: '', newPassword: '', confirmation: '' }); 
      onResult?.('Mot de passe modifié. Vous allez être déconnecté pour des raisons de sécurité.', 'success'); 
      
      // ✅ Déconnexion automatique après 2 secondes
      setTimeout(() => {
        authStore.clear();
        window.location.reload();
      }, 2000);
      
    } catch (error) { 
      onResult?.(error.response?.data?.error || 'Modification du mot de passe impossible', 'error'); 
    } finally { 
      setPasswordSaving(false); 
    } 
  }

  function handleLogout() {
    if (window.confirm('Voulez-vous vraiment vous déconnecter ?')) {
      authStore.clear();
      window.location.reload();
    }
  }

  const getRoleLabel = (role) => {
    const found = roleOptions.find(([value]) => value === String(role || '').toLowerCase());
    return found ? found[1] : role || '—';
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <section className="settings-page">
      <div className="settings-layout">
        <aside className="settings-profile-card">
          <ProfileAvatar user={session} assetUrl={assetUrl} large />
          <div>
            <p className="settings-profile-label">Compte connecté</p>
            <h3>{session.firstName} {session.lastName}</h3>
            <p className="muted">{session.email}</p>
          </div>
          
          <label className={`avatar-upload ${avatarSaving ? 'is-saving' : ''}`}> 
            {avatarSaving ? 'Mise à jour...' : 'Changer la photo'}
            <input 
              type="file" 
              accept="image/jpeg,image/png,image/webp" 
              onChange={updateAvatar} 
              disabled={avatarSaving} 
            />
          </label>
          
          <small className="avatar-hint">JPG, PNG ou WebP · 2 Mo maximum</small>
          
          <dl>
            <div>
              <dt>Rôle</dt>
              <dd>{getRoleLabel(session.role) || 'Utilisateur'}</dd>
            </div>
            <div>
              <dt>Statut</dt>
              <dd><span className="account-active">● Actif</span></dd>
            </div>
            {sessionInfo?.last_login && (
              <div>
                <dt>Dernière connexion</dt>
                <dd>{formatDate(sessionInfo.last_login)}</dd>
              </div>
            )}
          </dl>

          {/* ✅ Bouton de déconnexion */}
          <button 
            type="button" 
            className="logout-button"
            onClick={handleLogout}
          >
            Se déconnecter
          </button>
        </aside>

        <div className="settings-content">
          {/* ✅ Section : Sécurité du compte */}
          <section className="settings-section settings-password">
            <div className="settings-section-head">
              <div>
                <h3>Sécurité du compte</h3>
                <p>Utilisez un mot de passe personnel d'au moins 8 caractères.</p>
              </div>
              <span className="security-badge">Session sécurisée</span>
            </div>
            <form className="password-change-form" onSubmit={updatePassword}>
              <label>
                Mot de passe actuel
                <input 
                  type="password" 
                  required 
                  autoComplete="current-password" 
                  value={password.currentPassword} 
                  onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} 
                />
              </label>
              <label>
                Nouveau mot de passe
                <input 
                  type="password" 
                  required 
                  minLength="8" 
                  autoComplete="new-password" 
                  value={password.newPassword} 
                  onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} 
                />
                {/* ✅ Indicateur de force */}
                {password.newPassword && (
                  <div className="password-strength">
                    <div className="password-strength-bar">
                      <div 
                        className="password-strength-fill" 
                        style={{ 
                          width: `${(passwordStrength.score / 5) * 100}%`,
                          background: passwordStrength.color
                        }} 
                      />
                    </div>
                    <span style={{ color: passwordStrength.color, fontSize: '11px', fontWeight: 600 }}>
                      {passwordStrength.label}
                    </span>
                  </div>
                )}
              </label>
              <label>
                Confirmer le mot de passe
                <input 
                  type="password" 
                  required 
                  minLength="8" 
                  autoComplete="new-password" 
                  value={password.confirmation} 
                  onChange={(event) => setPassword({ ...password, confirmation: event.target.value })} 
                />
                {password.confirmation && password.newPassword !== password.confirmation && (
                  <small style={{ color: '#a44231', fontSize: '11px' }}>
                    ❌ Les mots de passe ne correspondent pas
                  </small>
                )}
                {password.confirmation && password.newPassword === password.confirmation && (
                  <small style={{ color: '#28714e', fontSize: '11px' }}>
                    ✅ Les mots de passe correspondent
                  </small>
                )}
              </label>
              <button className="secondary" disabled={passwordSaving}>
                {passwordSaving ? 'Modification...' : 'Modifier le mot de passe'}
              </button>
            </form>
          </section>

          {/* ✅ Section : À propos */}
          <section className="settings-section">
            <div className="settings-section-head">
              <div>
                <h3>À propos</h3>
                <p>Informations sur l'application et le support.</p>
              </div>
            </div>
            <div className="about-grid">
              <div className="about-item">
                <span className="about-label">Application</span>
                <strong>Immobilier ERP</strong>
              </div>
              <div className="about-item">
                <span className="about-label">Version</span>
                <strong>1.0.0</strong>
              </div>
              <div className="about-item">
                <span className="about-label">Société</span>
                <strong>SIGB</strong>
              </div>
            </div>
          </section>
        </div>
      </div>

      <style>{`
        .password-strength {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 6px;
        }
        .password-strength-bar {
          flex: 1;
          height: 4px;
          background: #e5e1db;
          border-radius: 2px;
          overflow: hidden;
        }
        .password-strength-fill {
          height: 100%;
          transition: all 0.3s ease;
        }
        .logout-button {
          width: 100%;
          padding: 10px;
          margin-top: 16px;
          background: #fff0ed;
          border: 1px solid #f5c6c0;
          border-radius: 6px;
          color: #a44231;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .logout-button:hover {
          background: #fde8e5;
        }
        .about-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: 12px;
        }
        .about-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding: 12px;
          background: #f8f9fa;
          border-radius: 6px;
          border: 1px solid #e5e1db;
        }
        .about-label {
          font-size: 10px;
          text-transform: uppercase;
          color: #899398;
          font-weight: 700;
          letter-spacing: 0.05em;
        }
        .about-item strong {
          color: #173b56;
          font-size: 13px;
        }
      `}</style>
    </section>
  );
}