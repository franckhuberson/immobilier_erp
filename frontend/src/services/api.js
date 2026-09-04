import axios from 'axios';

const TOKEN_KEY = 'immobilier_erp_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000, // Timeout de 15 secondes pour éviter les attentes infinies
});

// Intercepteur pour les requêtes (ajouter le token)
api.interceptors.request.use(
  (config) => {
    // ✅ Utiliser la même clé que dans authStore
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Log pour déboguer les requêtes
    if (import.meta.env.DEV) {
      console.log('🚀 [API] Requête:', {
        méthode: config.method?.toUpperCase(),
        url: `${config.baseURL}${config.url}`,
        données: config.data || null
      });
    }
    
    return config;
  },
  (error) => {
    console.error('❌ [API] Erreur lors de la préparation de la requête:', error);
    return Promise.reject(error);
  }
);

// Intercepteur pour les réponses
api.interceptors.response.use(
  (response) => {
    // ✅ CORRECTION : Retourner la réponse complète Axios
    // Les composants utiliseront response.data pour accéder aux données
    if (import.meta.env.DEV) {
      console.log('✅ [API] Réponse:', {
        statut: response.status,
        url: response.config.url,
        données: response.data
      });
    }
    
    return response;
  },
  (error) => {
    // Log détaillé pour déboguer
    console.error('❌ [API] Erreur:', {
      url: error.config?.url,
      méthode: error.config?.method?.toUpperCase(),
      statut: error.response?.status,
      message: error.message,
      données: error.response?.data || null
    });
    
    // Gestion des erreurs d'authentification
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      
      // Éviter les redirections en boucle
      if (!window.location.pathname.includes('/login')) {
        console.warn('⚠️ [API] Session expirée, redirection vers login...');
        window.location.href = '/login';
      }
    }
    
    // Gestion des erreurs réseau
    if (error.code === 'ERR_NETWORK') {
      console.error('❌ [API] Erreur réseau : Le serveur backend est-il démarré ?');
      console.error(`❌ [API] Vérifiez que le backend tourne sur http://localhost:4000`);
    }
    
    // Gestion des timeouts
    if (error.code === 'ECONNABORTED') {
      console.error('❌ [API] Timeout : La requête a pris trop de temps');
    }
    
    return Promise.reject(error);
  }
);

// Méthodes utilitaires pour simplifier l'utilisation
export const apiHelpers = {
  // Récupérer les données d'une réponse
  getData: (response) => response?.data,
  
  // Vérifier si une réponse est un succès
  isSuccess: (response) => {
    if (response?.data?.success === true) return true;
    if (response?.status >= 200 && response?.status < 300) return true;
    return false;
  },
  
  // Extraire un message d'erreur
  getErrorMessage: (error) => {
    return error?.response?.data?.message || 
           error?.response?.data?.error || 
           error?.message || 
           'Une erreur est survenue';
  },
  
  // Vérifier si une erreur est une erreur d'authentification
  isAuthError: (error) => {
    return error?.response?.status === 401 || 
           error?.response?.status === 403;
  }
};

export default api;