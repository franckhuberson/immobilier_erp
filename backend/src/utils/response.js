/**
 * Format de réponse standardisé pour l'API
 * Toutes les réponses suivent le format : { success: boolean, data?: any, error?: string }
 */

/**
 * Envoie une réponse de succès
 * @param {Object} res - Objet response Express
 * @param {*} data - Données à envoyer (objet, tableau, etc.)
 * @param {number} status - Code HTTP (défaut: 200)
 * @param {Object} options - Options supplémentaires (pagination, message, etc.)
 */
export function successResponse(res, data, status = 200, options = {}) {
  const response = {
    success: true,
    data,
    ...options // Permet d'ajouter des métadonnées comme pagination, message, etc.
  };
  
  // Log pour le débogage
  if (process.env.NODE_ENV !== 'production') {
    console.log(`✅ [Response] ${status} - Succès:`, 
      Array.isArray(data) ? `${data.length} élément(s)` : 'Données envoyées'
    );
  }
  
  return res.status(status).json(response);
}

/**
 * Envoie une réponse d'erreur
 * @param {Object} res - Objet response Express
 * @param {string|Object} message - Message d'erreur ou objet d'erreur
 * @param {number} status - Code HTTP (défaut: 500)
 * @param {Object} details - Détails supplémentaires de l'erreur
 */
export function errorResponse(res, message, status = 500, details = null) {
  let errorMessage = message;
  let errorDetails = details;
  
  // Gestion des différents types de messages d'erreur
  if (message instanceof Error) {
    errorMessage = message.message;
    errorDetails = details || {
      name: message.name,
      stack: process.env.NODE_ENV === 'development' ? message.stack : undefined
    };
  } else if (typeof message === 'object' && message !== null) {
    // Si c'est un objet d'erreur (ex: erreur Zod)
    if (message.issues) {
      // Erreur Zod
      errorMessage = 'Données invalides';
      errorDetails = details || {
        issues: message.issues.map(issue => ({
          path: issue.path.join('.'),
          message: issue.message,
          code: issue.code
        }))
      };
    } else if (message.message) {
      errorMessage = message.message;
    }
  }
  
  const response = {
    success: false,
    error: errorMessage,
    ...(errorDetails && { details: errorDetails })
  };
  
  // Log pour le débogage
  if (process.env.NODE_ENV !== 'production') {
    console.error(`❌ [Response] ${status} - Erreur:`, errorMessage);
    if (errorDetails) {
      console.error('📋 [Response] Détails:', errorDetails);
    }
  }
  
  return res.status(status).json(response);
}

/**
 * Envoie une réponse de succès avec pagination
 * @param {Object} res - Objet response Express
 * @param {Array} data - Liste des données
 * @param {Object} pagination - Informations de pagination
 */
export function paginatedResponse(res, data, pagination) {
  return successResponse(res, data, 200, {
    pagination: {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      total: pagination.total || data.length,
      totalPages: pagination.totalPages || Math.ceil((pagination.total || data.length) / (pagination.limit || 10))
    }
  });
}

/**
 * Envoie une réponse de succès avec message personnalisé
 * @param {Object} res - Objet response Express
 * @param {string} message - Message de succès
 * @param {*} data - Données optionnelles
 * @param {number} status - Code HTTP (défaut: 200)
 */
export function messageResponse(res, message, data = null, status = 200) {
  return successResponse(res, data, status, { message });
}

/**
 * Envoie une réponse pour la création réussie
 * @param {Object} res - Objet response Express
 * @param {*} data - Données créées
 * @param {string} message - Message personnalisé
 */
export function createdResponse(res, data, message = 'Ressource créée avec succès') {
  return successResponse(res, data, 201, { message });
}

/**
 * Envoie une réponse pour la suppression réussie
 * @param {Object} res - Objet response Express
 * @param {string} message - Message personnalisé
 */
export function deletedResponse(res, message = 'Ressource supprimée avec succès') {
  return successResponse(res, null, 200, { message });
}

/**
 * Envoie une réponse pour la mise à jour réussie
 * @param {Object} res - Objet response Express
 * @param {*} data - Données mises à jour
 * @param {string} message - Message personnalisé
 */
export function updatedResponse(res, data, message = 'Ressource mise à jour avec succès') {
  return successResponse(res, data, 200, { message });
}

/**
 * Envoie une erreur de validation
 * @param {Object} res - Objet response Express
 * @param {string|Array} errors - Erreurs de validation
 */
export function validationErrorResponse(res, errors) {
  return errorResponse(res, 'Erreur de validation', 422, { errors });
}

/**
 * Envoie une erreur d'authentification
 * @param {Object} res - Objet response Express
 * @param {string} message - Message personnalisé
 */
export function unauthorizedResponse(res, message = 'Non autorisé') {
  return errorResponse(res, message, 401);
}

/**
 * Envoie une erreur d'autorisation
 * @param {Object} res - Objet response Express
 * @param {string} message - Message personnalisé
 */
export function forbiddenResponse(res, message = 'Accès interdit') {
  return errorResponse(res, message, 403);
}

/**
 * Envoie une erreur 404
 * @param {Object} res - Objet response Express
 * @param {string} message - Message personnalisé
 */
export function notFoundResponse(res, message = 'Ressource non trouvée') {
  return errorResponse(res, message, 404);
}

/**
 * Envoie une erreur de conflit (ex: doublon)
 * @param {Object} res - Objet response Express
 * @param {string} message - Message personnalisé
 */
export function conflictResponse(res, message = 'Conflit de données') {
  return errorResponse(res, message, 409);
}

/**
 * Envoie une erreur serveur
 * @param {Object} res - Objet response Express
 * @param {Error} error - Objet erreur
 */
export function serverErrorResponse(res, error) {
  return errorResponse(res, error, 500);
}