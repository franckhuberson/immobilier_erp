import app from './app.js';
import { environment } from './config/environment.js';
import { processRentSchedules } from './modules/payments/rentSchedule.service.js';

app.listen(environment.port, () => {
  console.log(`API immobiliere disponible sur http://localhost:${environment.port}`);
  processRentSchedules().catch((error) => console.error('Traitement initial des échéances impossible:', error.message));
  setInterval(() => {
    processRentSchedules().catch((error) => console.error('Traitement automatique des échéances impossible:', error.message));
  }, 24 * 60 * 60 * 1000);
});





