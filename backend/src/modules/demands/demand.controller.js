import { z } from 'zod';
import { successResponse } from '../../utils/response.js';
import prisma from '../../config/database.js';
import { createDemand, listDemands } from './demand.service.js';
import { notifyDemandCreated } from '../notifications/notification.service.js';

const demandTypeLabels = {
  versement_loyer: 'Versement de loyer',
  location_studio: 'Location d’un studio',
  location_chambre_salon: 'Location chambre-salon',
  achat_terrain: 'Achat d’un terrain',
  achat_villa: 'Achat d’une villa',
  autre: 'Autre demande'
};

const demandSchema = z.object({
  clientId: z.string().uuid().optional(),
  demandType: z.enum(['versement_loyer', 'location_studio', 'location_chambre_salon', 'achat_terrain', 'achat_villa', 'autre']),
  description: z.string().trim().min(3).max(1000),
  amount: z.coerce.number().nonnegative().optional()
});

export async function getDemands(_req, res, next) {
  try { return successResponse(res, await listDemands()); } catch (error) { next(error); }
}

export async function postDemand(req, res, next) {
  try {
    const result = demandSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, error: 'Données de demande invalides', details: result.error.flatten().fieldErrors });
    const demand = await createDemand({ ...result.data, createdBy: req.user.userId });
    if (result.data.clientId) {
      const client = await prisma.clients.findUnique({ where: { id: result.data.clientId }, select: { id: true, first_name: true, last_name: true, email: true, phone: true } });
      if (client) {
        const notificationResults = await notifyDemandCreated({
          person: client,
          demandType: demandTypeLabels[result.data.demandType] || result.data.demandType,
          description: result.data.description,
          createdAt: demand.created_at,
          status: demand.status
        });
        return successResponse(res, { ...demand, notificationResults }, 201);
      }
    }
    return successResponse(res, demand, 201);
  } catch (error) { next(error); }
}

export async function patchDemandStatus(req, res, next) {
  try {
    const result = z.object({ status: z.enum(['traite', 'non_traite', 'annulee']) }).safeParse(req.body);
    if (!result.success) return res.status(400).json({ success: false, error: 'Statut de demande invalide' });
    return successResponse(res, await prisma.demands.update({ where: { id: req.params.id }, data: { status: result.data.status } }));
  } catch (error) { next(error); }
}







