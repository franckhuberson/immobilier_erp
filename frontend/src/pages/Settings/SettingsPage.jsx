import { useState } from 'react';
import ProfileAvatar from '../../components/common/ProfileAvatar.jsx';
import api from '../../services/api.js';

const defaultPreferences = { 
  emailAlerts: true, 
  paymentAlerts: true, 
  weeklyReport: false, 
  compactTables: false, 
  currency: 'XOF', 
  language: 'fr' 
};

function getPreferences() {
  try { 
    return { ...defaultPreferences, ...JSON.parse(localStorage.getItem('immobilier-erp-preferences') || '{}') }; 
  } catch { 
    return defaultPreferences; 
  }
}

export default function SettingsPage({ session, assetUrl, onResult, onSessionChange }) {
  const [preferences, setPreferences] = useState(getPreferences);
  const [saved, setSaved] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmation: '' });
  
  const updatePreference = (key, value) => { 
    setPreferences((current) => ({ ...current, [key]: value })); 
    setSaved(false); 
  };
  
  function savePreferences() { 
    localStorage.setItem('immobilier-erp-preferences', JSON.stringify(preferences)); 
    setSaved(true); 
    onResult?.('Préférences enregistrées sur cet appareil', 'success'); 
  }
  
  async function updateAvatar(event) { 
    const file = event.target.files?.[0]; 
    if (!file) return; 
    
    // ✅ Vérifier la taille du fichier (2 Mo max)
    if (file.size > 2 * 1024 * 1024) {
      onResult?.('Image trop volumineuse. Maximum 2 Mo.', 'error');
      event.target.value = '';
      return;
    }
    
    // ✅ Vérifier le type de fichier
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
      
      console.log('📤 [Settings] Upload avatar:', file.name, file.type, file.size);
      
      // ✅ CORRECTION : Essayer différentes routes possibles
      let response;
      try {
        // Essai 1 : /auth/me/avatar
        response = await api.post('/auth/me/avatar', payload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } catch (error) {
        if (error.response?.status === 400 || error.response?.status === 404) {
          console.warn('⚠️ [Settings] Route /auth/me/avatar échouée, essai /users/me/avatar');
          // Essai 2 : /users/me/avatar
          response = await api.post('/users/me/avatar', payload, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        } else {
          throw error;
        }
      }
      
      console.log('✅ [Settings] Réponse avatar:', response);
      
      // ✅ CORRECTION : Extraire les données de session mises à jour
      const updatedSession = response.data?.user || response.data?.data || response.data;
      
      if (onSessionChange && updatedSession) {
        onSessionChange(updatedSession);
      }
      
      onResult?.('Photo de profil mise à jour', 'success'); 
      
    } catch (error) { 
      console.error('❌ [Settings] Erreur upload avatar:', error);
      console.error('❌ [Settings] Détails:', error.response?.data);
      
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.message || 
                          'Mise à jour de la photo impossible';
      
      onResult?.(errorMessage, 'error'); 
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
    
    setPasswordSaving(true); 
    
    try { 
      await api.patch('/auth/me/password', { 
        currentPassword: password.currentPassword, 
        newPassword: password.newPassword 
      }); 
      
      setPassword({ currentPassword: '', newPassword: '', confirmation: '' }); 
      onResult?.('Mot de passe modifié', 'success'); 
    } catch (error) { 
      console.error('❌ [Settings] Erreur mot de passe:', error);
      onResult?.(error.response?.data?.error || 'Modification du mot de passe impossible', 'error'); 
    } finally { 
      setPasswordSaving(false); 
    } 
  }

  return (
    <section className="settings-page">
      <div className="settings-intro">
        <div>
          <p className="eyebrow">ESPACE PERSONNEL</p>
          <h2>Paramètres</h2>
          <p className="muted">Personnalisez votre espace de travail et vos notifications.</p>
        </div>
        {saved && <span className="settings-saved">✓ Enregistré</span>}
      </div>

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
              <dd>{session.role || 'Utilisateur'}</dd>
            </div>
            <div>
              <dt>Statut</dt>
              <dd><span className="account-active">● Actif</span></dd>
            </div>
          </dl>
        </aside>

        <div className="settings-content">
          <section className="settings-section">
            <div className="settings-section-head">
              <div>
                <span className="settings-icon">01</span>
                <div>
                  <h3>Notifications</h3>
                  <p>Choisissez les alertes que vous souhaitez recevoir.</p>
                </div>
              </div>
            </div>
            <div className="settings-options">
              <PreferenceToggle 
                label="Alertes par e-mail" 
                description="Être informé des nouvelles activités importantes." 
                checked={preferences.emailAlerts} 
                onChange={(value) => updatePreference('emailAlerts', value)} 
              />
              <PreferenceToggle 
                label="Encaissements et échéances" 
                description="Recevoir un rappel pour les paiements et retards à suivre." 
                checked={preferences.paymentAlerts} 
                onChange={(value) => updatePreference('paymentAlerts', value)} 
              />
              <PreferenceToggle 
                label="Rapport hebdomadaire" 
                description="Recevoir le résumé de l'activité chaque lundi matin." 
                checked={preferences.weeklyReport} 
                onChange={(value) => updatePreference('weeklyReport', value)} 
              />
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-head">
              <div>
                <span className="settings-icon">02</span>
                <div>
                  <h3>Préférences d'affichage</h3>
                  <p>Définissez la présentation de votre espace de travail.</p>
                </div>
              </div>
            </div>
            <div className="settings-selects">
              <label>
                Devise principale
                <select 
                  value={preferences.currency} 
                  onChange={(event) => updatePreference('currency', event.target.value)}
                >
                  <option value="XOF">Franc CFA (XOF)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="USD">Dollar américain (USD)</option>
                </select>
              </label>
              <label>
                Langue
                <select 
                  value={preferences.language} 
                  onChange={(event) => updatePreference('language', event.target.value)}
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>
            <div className="settings-options single-option">
              <PreferenceToggle 
                label="Tableaux compacts" 
                description="Afficher davantage de lignes dans les listes." 
                checked={preferences.compactTables} 
                onChange={(value) => updatePreference('compactTables', value)} 
              />
            </div>
          </section>

          <section className="settings-section settings-password">
            <div className="settings-section-head">
              <div>
                <span className="settings-icon">03</span>
                <div>
                  <h3>Sécurité du compte</h3>
                  <p>Utilisez un mot de passe personnel d'au moins 8 caractères.</p>
                </div>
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
              </label>
              <button className="secondary" disabled={passwordSaving}>
                {passwordSaving ? 'Modification...' : 'Modifier le mot de passe'}
              </button>
            </form>
          </section>
          
          <div className="settings-actions">
            <p>Les préférences sont enregistrées uniquement dans ce navigateur.</p>
            <button className="primary" type="button" onClick={savePreferences}>
              Enregistrer les préférences
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function PreferenceToggle({ label, description, checked, onChange }) {
  return (
    <div className="preference-row">
      <div>
        <strong>{label}</strong>
        <small>{description}</small>
      </div>
      <button 
        type="button" 
        className={`toggle ${checked ? 'on' : ''}`} 
        onClick={() => onChange(!checked)} 
        aria-pressed={checked} 
        aria-label={label}
      >
        <span />
      </button>
    </div>
  );
}