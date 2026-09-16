import { useState } from 'react';
import api from '../../services/api.js';
import { authStore } from '../../store/auth.js';

/**
 * ✅ FONCTION UTILITAIRE : Extrait le token et l'user de la réponse
 * Gère TOUS les formats possibles
 */
function extractAuthData(responseData) {
  if (!responseData) return { token: null, user: null };
  
  let token = null;
  let user = null;
  
  // ✅ Chercher le token dans tous les emplacements possibles
  token = 
    responseData.token || 
    responseData.access_token || 
    responseData.accessToken ||
    responseData.data?.token || 
    responseData.data?.access_token ||
    responseData.data?.accessToken ||
    null;
  
  // ✅ Chercher l'user dans tous les emplacements possibles
  user = 
    responseData.user || 
    responseData.data?.user || 
    (responseData.data && responseData.data.id ? responseData.data : null) ||
    null;
  
  return { token, user };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ✅ Le backend peut mettre un court instant à accepter les connexions au démarrage :
// on retente une fois avant d'afficher une erreur réseau à l'utilisateur.
async function loginWithRetry(email, password) {
  try {
    return await api.post('/auth/login', { email, password });
  } catch (error) {
    if (error.code !== 'ERR_NETWORK') throw error;
    await sleep(1000);
    return api.post('/auth/login', { email, password });
  }
}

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
      console.log('═══════════════════════════════════════');
      console.log('🔐 [Login] DÉBUT DE LA CONNEXION');
      console.log('═══════════════════════════════════════');
      console.log('📧 Email:', form.email);
      
      // ✅ Appel API (avec une retentative automatique en cas d'erreur réseau)
      const response = await loginWithRetry(form.email, form.password);
      
      console.log('📦 [Login] Réponse brute:', response.data);
      console.log('📦 [Login] Type de réponse:', typeof response.data);
      
      // ✅ Extraire token et user avec la fonction robuste
      const { token, user: userFromLogin } = extractAuthData(response.data);
      
      if (!token) {
        throw new Error('Format de réponse invalide : token manquant');
      }
      
      // ✅ Stocker le token
      authStore.setToken(token);
      
      // ✅ Si pas d'user dans la réponse de login, faire /auth/me
      let finalUser = userFromLogin;
      
      if (!finalUser || !finalUser.role) {
        console.log('📡 [Login] User manquant ou sans rôle, appel /auth/me...');
        
        try {
          const meResponse = await api.get('/auth/me');
          console.log('📥 [Login] Réponse /auth/me:', meResponse.data);
          
          // ✅ Extraire correctement les données
          finalUser = 
            meResponse.data?.data || 
            meResponse.data?.user || 
            meResponse.data;
          
          console.log('✅ [Login] User récupéré via /auth/me:', finalUser);
          console.log('🎭 [Login] Rôle:', finalUser?.role);
        } catch (meError) {
          console.error('❌ [Login] Erreur lors de /auth/me:', meError);
          // Fallback minimal
          finalUser = { 
            email: form.email,
            firstName: form.email,
            lastName: '',
            role: 'agent' // Rôle minimal par défaut
          };
        }
      }
      
      // ✅ Vérifier que le rôle est présent
      if (!finalUser?.role) {
        console.warn('⚠️ [Login] Attention : le rôle est vide dans la session !');
      }
      
      console.log('✅ [Login] Utilisateur final:', {
        email: finalUser?.email,
        firstName: finalUser?.firstName,
        lastName: finalUser?.lastName,
        role: finalUser?.role
      });
      
      // ✅ Appeler onLogin avec les données utilisateur
      if (onLogin) {
        onLogin(finalUser);
      }
      
      console.log('═══════════════════════════════════════');
      
    } catch (requestError) {
      console.error('═══════════════════════════════════════');
      console.error('❌ [Login] ERREUR');
      console.error('═══════════════════════════════════════');
      console.error('❌ Message:', requestError.message);
      console.error('❌ Code:', requestError.code);
      console.error('❌ Status:', requestError.response?.status);
      console.error('❌ Données:', requestError.response?.data);
      
      if (requestError.code === 'ERR_NETWORK') {
        setError('Impossible de contacter le serveur. Vérifiez que le backend est démarré sur le port 4000.');
      } else if (requestError.response) {
        const status = requestError.response.status;
        const serverMessage = 
          requestError.response.data?.message || 
          requestError.response.data?.error ||
          requestError.response.data?.msg;
        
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