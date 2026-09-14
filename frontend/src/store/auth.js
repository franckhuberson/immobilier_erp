const TOKEN_KEY = 'immobilier_erp_token';
const USER_KEY = 'immobilier_erp_user';
const SESSION_KEY = 'immobilier_erp_session';

export const authStore = {
  // ✅ Gestion du token
  getToken: () => {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch (error) {
      console.error('❌ [authStore] Erreur lecture token:', error);
      return null;
    }
  },
  
  setToken: (token) => {
    try {
      if (!token) {
        console.warn('⚠️ [authStore] Tentative de stocker un token vide');
        return false;
      }
      sessionStorage.setItem(TOKEN_KEY, token);
      return true;
    } catch (error) {
      console.error('❌ [authStore] Erreur stockage token:', error);
      return false;
    }
  },
  
  // ✅ Gestion de l'utilisateur
  getUser: () => {
    try {
      const userJson = localStorage.getItem(USER_KEY);
      return userJson ? JSON.parse(userJson) : null;
    } catch (error) {
      console.error('❌ [authStore] Erreur lecture utilisateur:', error);
      return null;
    }
  },
  
  setUser: (user) => {
    try {
      if (!user) {
        console.warn('⚠️ [authStore] Tentative de stocker un utilisateur vide');
        return false;
      }
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      return true;
    } catch (error) {
      console.error('❌ [authStore] Erreur stockage utilisateur:', error);
      return false;
    }
  },
  
  // ✅ Gestion de la session complète
  getSession: () => {
    const token = authStore.getToken();
    const user = authStore.getUser();
    
    if (!token) return null;
    
    return {
      token,
      user,
      isAuthenticated: !!token
    };
  },
  
  setSession: (session) => {
    try {
      if (!session) {
        console.warn('⚠️ [authStore] Tentative de stocker une session vide');
        return false;
      }
      
      const { token, user } = session;
      
      if (token) {
        authStore.setToken(token);
      }
      
      if (user) {
        authStore.setUser(user);
      }
      
      // Stocker la session complète pour le débogage
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        timestamp: new Date().toISOString(),
        hasToken: !!token,
        hasUser: !!user
      }));
      
      return true;
    } catch (error) {
      console.error('❌ [authStore] Erreur stockage session:', error);
      return false;
    }
  },
  
  // ✅ Vérification de l'authentification
  isAuthenticated: () => {
    const token = authStore.getToken();
    if (!token) return false;
    
    // Vérifier si le token est expiré (JWT)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const now = Date.now() / 1000;
      
      if (payload.exp && payload.exp < now) {
        console.warn('⚠️ [authStore] Token expiré');
        authStore.clear();
        return false;
      }
      
      return true;
    } catch (error) {
      // Si ce n'est pas un JWT, considérer comme valide si présent
      console.warn('⚠️ [authStore] Token non-JWT ou malformé');
      return true;
    }
  },
  
  // ✅ Décodage du token JWT (si applicable)
  decodeToken: () => {
    try {
      const token = authStore.getToken();
      if (!token) return null;
      
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      
      const payload = JSON.parse(atob(parts[1]));
      return payload;
    } catch (error) {
      console.error('❌ [authStore] Erreur décodage token:', error);
      return null;
    }
  },
  
  // ✅ Nettoyage complet
  clear: () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(SESSION_KEY);
      console.log('[authStore] Session nettoyée');
      return true;
    } catch (error) {
      console.error('❌ [authStore] Erreur nettoyage:', error);
      return false;
    }
  },
  
  // ✅ Nettoyage partiel (garder l'utilisateur)
  clearToken: () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
      console.log('[authStore] Token supprimé');
      return true;
    } catch (error) {
      console.error('❌ [authStore] Erreur suppression token:', error);
      return false;
    }
  },
  
  // ✅ Récupérer les informations du token
  getTokenInfo: () => {
    const payload = authStore.decodeToken();
    
    if (!payload) {
      return {
        hasToken: !!authStore.getToken(),
        isJWT: false,
        expiresAt: null,
        issuedAt: null,
        userId: null,
        role: null
      };
    }
    
    return {
      hasToken: true,
      isJWT: true,
      expiresAt: payload.exp ? new Date(payload.exp * 1000) : null,
      issuedAt: payload.iat ? new Date(payload.iat * 1000) : null,
      userId: payload.sub || payload.userId || payload.id || null,
      role: payload.role || null,
      email: payload.email || null
    };
  }
};

// ✅ Export d'utilitaires pour la compatibilité
export const TOKEN_KEY_CONSTANT = TOKEN_KEY;
export const USER_KEY_CONSTANT = USER_KEY;

export default authStore;