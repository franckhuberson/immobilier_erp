import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  try {
    // Vérifier les utilisateurs existants
    const users = await prisma.users.findMany({
      select: { id: true, email: true, role: true, is_active: true }
    });
    console.log('📋 Utilisateurs existants:', JSON.stringify(users, null, 2));

    // Créer un utilisateur s'il n'existe pas
    const existingUser = await prisma.users.findUnique({
      where: { email: 'admin@immobilier.local' }
    });

    if (!existingUser) {
      const passwordHash = await bcrypt.hash('Admin123!', 10);
      const user = await prisma.users.create({
        data: {
          email: 'admin@immobilier.local',
          password_hash: passwordHash,
          first_name: 'Admin',
          last_name: 'SIGB',
          role: 'direction',
          is_active: true
        }
      });
      console.log('✅ Utilisateur créé:', user.email);
    } else {
      console.log('✅ Utilisateur existe déjà:', existingUser.email);
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
