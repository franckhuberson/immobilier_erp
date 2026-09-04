import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler } from './middlewares/errorHandler.js';
import { requireAuth, requireRole } from './middlewares/auth.js';
import { apiLimiter } from './middlewares/security.js';
import { environment } from './config/environment.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import ownerRoutes from './modules/owners/owner.routes.js';
import tenantRoutes from './modules/tenants/tenant.routes.js';
import clientRoutes from './modules/clients/client.routes.js';
import propertyRoutes from './modules/properties/property.routes.js';
import contractRoutes from './modules/contracts/contract.routes.js';
import appointmentRoutes from './modules/appointments/appointment.routes.js';
import paymentRoutes from './modules/payments/payment.routes.js';
import accountingRoutes from './modules/accounting/accounting.routes.js';
import payrollRoutes from './modules/payroll/payroll.routes.js';
import documentRoutes from './modules/documents/document.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import demandRoutes from './modules/demands/demand.routes.js';
import path from 'node:path';

const app = express();
app.disable('x-powered-by');
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(cors({ origin: environment.frontendUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.resolve('uploads'), { index: false, maxAge: '1d' }));
app.use('/api', apiLimiter);

app.get('/health', (_req, res) => res.json({ success: true, message: 'Immobilier ERP API OK' }));
app.get('/api/health', (_req, res) => res.json({ success: true, message: 'Immobilier ERP API OK' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', requireAuth, requireRole('administrateur', 'directeur', 'direction', 'comptable'), userRoutes);
app.use('/api/owners', requireAuth, requireRole('direction', 'gestionnaire', 'agent'), ownerRoutes);
app.use('/api/tenants', requireAuth, requireRole('direction', 'gestionnaire', 'agent'), tenantRoutes);
app.use('/api/clients', requireAuth, requireRole('direction', 'gestionnaire', 'agent', 'secretaire'), clientRoutes);
app.use('/api/demands', requireAuth, requireRole('direction', 'gestionnaire', 'agent', 'secretaire'), demandRoutes);
app.use('/api/properties', requireAuth, requireRole('direction', 'gestionnaire', 'agent', 'secretaire'), propertyRoutes);

// ⚠️ TEST UNIQUEMENT - Désactiver l'authentification sur /api/contracts
// app.use('/api/contracts', requireAuth, requireRole('direction', 'gestionnaire', 'agent', 'comptable'), contractRoutes);
app.use('/api/contracts', contractRoutes); // ✅ Sans authentification pour les tests

app.use('/api/appointments', requireAuth, requireRole('direction', 'gestionnaire', 'agent', 'secretaire'), appointmentRoutes);
app.use('/api/payments', requireAuth, requireRole('direction', 'comptable'), paymentRoutes);
app.use('/api/accounting', requireAuth, requireRole('direction', 'comptable'), accountingRoutes);
app.use('/api/payroll', requireAuth, requireRole('direction', 'comptable', 'rh'), payrollRoutes);
app.use('/api/documents', requireAuth, requireRole('direction', 'gestionnaire', 'agent', 'comptable'), documentRoutes);
app.use('/api/notifications', requireAuth, requireRole('direction', 'comptable', 'gestionnaire'), notificationRoutes);

app.use(errorHandler);

export default app;