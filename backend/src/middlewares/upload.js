import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

const avatarDirectory = path.resolve('uploads/avatars');
const propertyDirectory = path.resolve('uploads/properties');
const contactDirectory = path.resolve('uploads/contacts');
fs.mkdirSync(avatarDirectory, { recursive: true });
fs.mkdirSync(propertyDirectory, { recursive: true });
fs.mkdirSync(contactDirectory, { recursive: true });

const allowedTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp']
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, avatarDirectory),
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${allowedTypes.get(file.mimetype)}`)
});

export const avatarUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) return callback(new Error('Format photo non autorise. Utilisez JPG, PNG ou WebP.'));
    callback(null, true);
  }
});

const propertyStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, propertyDirectory),
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${allowedTypes.get(file.mimetype)}`)
});

export const propertyPhotosUpload = multer({
  storage: propertyStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) return callback(new Error('Format photo non autorise. Utilisez JPG, PNG ou WebP.'));
    callback(null, true);
  }
});

const contactStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, contactDirectory),
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${allowedTypes.get(file.mimetype)}`)
});

export const contactPhotoUpload = multer({
  storage: contactStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) return callback(new Error('Format photo non autorise. Utilisez JPG, PNG ou WebP.'));
    callback(null, true);
  }
});

export const identityUpload = multer({
  storage: contactStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) return callback(new Error('Format de pièce non autorisé. Utilisez JPG, PNG ou WebP.'));
    callback(null, true);
  }
});





