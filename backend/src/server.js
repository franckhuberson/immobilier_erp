import app from './app.js';
import { environment } from './config/environment.js';

app.listen(environment.port, () => {
  console.log(`API immobiliere disponible sur http://localhost:${environment.port}`);
});





