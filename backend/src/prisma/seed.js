import { database } from '../config/database.js';
import { hashPassword } from '../utils/bcrypt.js';

const email = process.env.ADMIN_EMAIL || 'admin@immobilier.local';

await database.users.upsert({
  where: { email },
  update: {},
  create: {
    email,
    password_hash: await hashPassword(process.env.ADMIN_PASSWORD || 'Admin123!'),
    first_name: 'Administrateur',
    last_name: 'Immobilier',
    role: 'direction'
  }
});

console.log(`Utilisateur de demonstration disponible: ${email}`);
await database.$disconnect();
