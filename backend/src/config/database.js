import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Export nommé pour les fichiers qui utilisent { database }
export const database = prisma;

// Export default pour les fichiers qui utilisent import prisma
export default prisma;




