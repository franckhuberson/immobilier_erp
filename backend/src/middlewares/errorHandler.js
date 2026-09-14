export function errorHandler(error, _req, res, _next) {
  const status = error.statusCode || 500;
  const isUploadError = error.code === 'LIMIT_FILE_SIZE' || error.code === 'LIMIT_FILE_COUNT' || error.message?.includes('Format');
  const message = isUploadError
    ? 'Fichier invalide ou trop volumineux'
    : process.env.NODE_ENV === 'production' && status >= 500
      ? 'Erreur interne du serveur'
      : error.message || 'Erreur interne du serveur';
  const payload = { success: false, error: message };
  // Transmet les champs manquants au frontend pour permettre leur complétion
  if (error.missingFields) {
    payload.missingFields = error.missingFields;
    payload.clientId = error.clientId;
  }
  res.status(status).json(payload);
}





