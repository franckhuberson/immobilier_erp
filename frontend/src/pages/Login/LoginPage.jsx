import { useState } from 'react';
import api from '../../services/api.js';
import { authStore } from '../../store/auth.js';

export default function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ 
    email: 'admin@immobilier.local', 
    password: 'Admin123!' 
  });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      console.log('🔐 [Login] Tentative de connexion:', { email: form.email });
      
      // ✅ Appel API - l'intercepteur gère déjà le token
      const response = await api.post('/auth/login', {
        email: form.email,
        password: form.password
      });
      
      console.log('📦 [Login] Réponse complète:', response);
      console.log('📦 [Login] Données:', response.data);
      
      // ✅ CORRECTION : Extraire les données de manière robuste
      // L'intercepteur retourne maintenant la réponse Axios complète
      const responseData = response.data;
      
      let token = null;
      let user = null;
      
      // Structure 1 : { token, user }
      if (responseData.token) {
        token = responseData.token;
        user = responseData.user || null;
      }
      // Structure 2 : { success: true, token, user }
      else if (responseData.success === true && responseData.token) {
        token = responseData.token;
        user = responseData.user || null;
      }
      // Structure 3 : { success: true, data: { token, user } }
      else if (responseData.success === true && responseData.data) {
        token = responseData.data.token;
        user = responseData.data.user || null;
      }
      // Structure 4 : { data: { token, user } }
      else if (responseData.data && responseData.data.token) {
        token = responseData.data.token;
        user = responseData.data.user || null;
      }
      // Structure 5 : { access_token, user }
      else if (responseData.access_token) {
        token = responseData.access_token;
        user = responseData.user || null;
      }
      
      if (!token) {
        console.error('❌ [Login] Token introuvable dans la réponse:', responseData);
        throw new Error('Format de réponse invalide : token manquant');
      }
      
      console.log('✅ [Login] Token reçu avec succès');
      
      // ✅ CORRECTION : Utiliser authStore de manière cohérente
      // Stocker le token avec la MÊME clé que dans api.js
      authStore.setToken(token);
      localStorage.setItem('immobilier_erp_token', token);
      
      // ✅ CORRECTION : Ne PAS définir manuellement le header
      // L'intercepteur dans api.js le fera automatiquement
      
      // ✅ CORRECTION : Si user est null, créer un objet minimal
      const userData = user || { 
        email: form.email,
        role: 'administrateur' // Valeur par défaut si non fournie
      };
      
      console.log('✅ [Login] Connexion réussie pour:', userData);
      
      // ✅ Appeler onLogin avec les données utilisateur
      if (onLogin) {
        onLogin(userData);
      }
      
    } catch (requestError) {
      // ✅ CORRECTION : Gestion détaillée des erreurs
      console.error('❌ [Login] Erreur complète:', requestError);
      
      // Différencier les types d'erreurs
      if (requestError.code === 'ERR_NETWORK') {
        setError('Impossible de contacter le serveur. Vérifiez que le backend est démarré sur le port 4000.');
        console.error('❌ [Login] Erreur réseau - Backend inaccessible');
      } else if (requestError.response) {
        // Le serveur a répondu avec une erreur
        const status = requestError.response.status;
        const serverMessage = requestError.response.data?.message || 
                             requestError.response.data?.error ||
                             requestError.response.data?.msg;
        
        console.error(`❌ [Login] Erreur serveur (${status}):`, serverMessage);
        
        switch (status) {
          case 400:
            setError('Email ou mot de passe invalide.');
            break;
          case 401:
            setError('Email ou mot de passe incorrect.');
            break;
          case 403:
            setError('Compte désactivé ou non autorisé.');
            break;
          case 404:
            setError('Service de connexion introuvable.');
            break;
          case 429:
            setError('Trop de tentatives. Réessayez dans quelques minutes.');
            break;
          case 500:
            setError('Erreur serveur. Veuillez réessayer.');
            break;
          default:
            setError(serverMessage || `Erreur ${status} lors de la connexion.`);
        }
      } else if (requestError.code === 'ECONNABORTED') {
        setError('La requête a pris trop de temps. Vérifiez votre connexion.');
      } else {
        setError(requestError.message || 'Erreur inattendue lors de la connexion.');
      }
      
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-intro">
        <div className="brand-lockup light">
          <span className="brand-mark">IE</span>
          <div>
            <strong>Immobilier</strong>
            <small>ERP GESTION</small>
          </div>
        </div>
        <div className="intro-copy">
          <p className="eyebrow">PLATEFORME DE GESTION</p>
          <h1>Vos opérations immobilières, enfin au même endroit.</h1>
        </div>
      </section>
      <section className="login-panel">
        <form className="login-form" onSubmit={submit}>
          <p className="eyebrow">ESPACE SÉCURISÉ</p>
          <h2>Bon retour.</h2>
          
          <label>
            <span className="label-text">Adresse e-mail <b>*</b></span>
            <input 
              type="email" 
              required 
              value={form.email} 
              onChange={(event) => setForm({ ...form, email: event.target.value })} 
              placeholder="votre@email.com"
              autoComplete="email"
              disabled={loading}
            />
          </label>
          
          <label>
            <span className="label-text">Mot de passe <b>*</b></span>
            <span className="password-field">
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                value={form.password} 
                onChange={(event) => setForm({ ...form, password: event.target.value })} 
                placeholder="Votre mot de passe"
                autoComplete="current-password"
                disabled={loading}
              />
              <button 
                type="button" 
                className="password-toggle" 
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? '◉' : '◌'}
              </button>
            </span>
          </label>
          
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          
          <button 
            className="primary full" 
            disabled={loading}
            type="submit"
          >
            {loading ? (
              <>
                <span className="spinner" /> Connexion...
              </>
            ) : (
              'Ouvrir mon espace'
            )}
          </button>
        </form>
      </section>
    </main>
  );
}