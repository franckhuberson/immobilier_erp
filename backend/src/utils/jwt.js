import jwt from 'jsonwebtoken';
import { environment } from '../config/environment.js';

const jwtOptions = { algorithm: 'HS256', issuer: 'immobilier-erp', audience: 'immobilier-erp-api' };

export const signToken = (payload) => jwt.sign(payload, environment.jwtSecret, { ...jwtOptions, expiresIn: '1d' });
export const verifyToken = (token) => jwt.verify(token, environment.jwtSecret, jwtOptions);





