export function errorHandler(error, _req, res, _next) {
  const status = error.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && status >= 500 ? 'Erreur interne du serveur' : error.message || 'Erreur interne du serveur';
  res.status(status).json({ success: false, error: message });
}





