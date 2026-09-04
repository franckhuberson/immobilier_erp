import { successResponse, errorResponse } from '../../utils/response.js';
import { createClient, listClients } from './client.service.js';
import { linkClientToProperty } from './client-link.service.js';
import { z } from 'zod';
import prisma from '../../config/database.js';

export async function getClients(_req, res, next) {
  try { return successResponse(res, await listClients()); } catch (error) { next(error); }
}

// ✅ AJOUT : Récupérer un client par son ID avec ses relations
export async function getClientById(req, res, next) {
  try {
    const { id } = req.params;
    console.log("🔍 [getClientById] ID reçu:", id);
    
    const client = await prisma.clients.findUnique({
      where: { id },
      include: {
        contracts: {
          include: {
            properties: true,
            tenants: true,
            owners: true
          }
        }
      }
    });
    
    if (!client) {
      return errorResponse(res, 'Client non trouvé', 404);
    }
    
    console.log("✅ [getClientById] Client trouvé:", client.first_name, client.last_name);
    return successResponse(res, client);
  } catch (error) {
    console.error("❌ [getClientById] ERREUR:", error);
    return errorResponse(res, error.message, 500);
  }
}

export async function postClient(req, res, next) {
  try { 
    const files = req.files || {}; 
    return successResponse(res, await createClient({ 
      ...req.body, 
      documentNumber: req.body.documentNumber, 
      photoUrl: files.photo?.[0] ? `/uploads/contacts/${files.photo[0].filename}` : undefined, 
      documentType: req.body.documentType, 
      frontUrl: files.documentFront?.[0] ? `/uploads/contacts/${files.documentFront[0].filename}` : undefined, 
      backUrl: files.documentBack?.[0] ? `/uploads/contacts/${files.documentBack[0].filename}` : undefined 
    }), 201); 
  } catch (error) { 
    next(error); 
  }
}

export async function postClientPropertyLink(req, res, next) {
  try {
    const result = z.object({ 
      clientId: z.string().uuid(), 
      propertyId: z.string().uuid(), 
      compositionId: z.string().uuid(), 
      quantity: z.coerce.number().int().positive(), 
      demandId: z.string().uuid().optional() 
    }).safeParse({ 
      clientId: req.params.clientId, 
      propertyId: req.body.propertyId, 
      compositionId: req.body.compositionId, 
      quantity: req.body.quantity, 
      demandId: req.body.demandId 
    });
    
    if (!result.success) {
      return res.status(400).json({ success: false, error: 'Client ou bien invalide' });
    }
    
    return successResponse(res, await linkClientToProperty(
      result.data.clientId, 
      result.data.propertyId, 
      result.data.compositionId, 
      result.data.quantity, 
      req.user.userId, 
      result.data.demandId
    ), 201);
  } catch (error) { 
    next(error); 
  }
}