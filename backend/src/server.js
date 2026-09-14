import app from './app.js';
import { environment } from './config/environment.js';
import { processRentSchedules } from './modules/payments/rentSchedule.service.js';

const server = app.listen(environment.port, () => {
  console.log(`API immobiliere disponible sur http://localhost:${environment.port}`);
  processRentSchedules().catch((error) => console.error('Traitement initial des échéances impossible:', error.message));
  setInterval(() => {
    processRentSchedules().catch((error) => console.error('Traitement automatique des échéances impossible:', error.message));
  }, 24 * 60 * 60 * 1000);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Le port ${environment.port} est déjà utilisé. Arrêtez l'autre instance du backend avant de relancer npm run dev.`);
    process.exitCode = 1;
    return;
  }
  throw error;
});





