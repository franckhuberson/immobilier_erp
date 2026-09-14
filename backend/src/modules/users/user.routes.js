import { Router } from 'express';
import { getUsers, patchUserPassword, postUser, removeUser } from './user.controller.js';
import { avatarUpload } from '../../middlewares/upload.js';
import { requireRole } from '../../middlewares/auth.js';

const router = Router();

// ✅ Route GET : Liste tous les utilisateurs
// 🔒 Protégée : admin, directeur, direction uniquement
router.get(
  '/',
  requireRole('administrateur', 'directeur', 'direction'),
  getUsers
);

// ✅ Route POST : Crée un nouvel utilisateur avec upload d'avatar optionnel
// 🔒 Protégée : admin, directeur, direction uniquement
router.post(
  '/',
  requireRole('administrateur', 'directeur', 'direction'),
  avatarUpload.single('avatar'),
  postUser
);

// ✅ Route PATCH : Réinitialise le mot de passe d'un utilisateur
// 🔒 Protégée : admin, directeur, direction uniquement
router.patch(
  '/:id/password',
  requireRole('administrateur', 'directeur', 'direction'),
  patchUserPassword
);

// ✅ Route DELETE : Supprime un utilisateur
// 🔒 Protégée : admin, directeur, direction uniquement
router.delete(
  '/:id',
  requireRole('administrateur', 'directeur', 'direction'),
  removeUser
);

export default router;