import { successResponse, errorResponse } from '../../utils/response.js';
import { createClient, listClients, getClientById as getClientByIdService } from './client.service.js';
import { linkClientToProperty } from './client-link.service.js';
import { z } from 'zod';
import prisma from '../../config/database.js';
import { notifyWelcome } from '../notifications/notification.service.js';

/**
 * Récupère la liste de tous les clients
 */
export async function getClients(_req, res, next) {
  try {
    console.log('📋 [getClients] Récupération de la liste des clients...');
    const clients = await listClients();
    console.log(`✅ [getClients] ${clients.length} client(s) trouvé(s)`);
    return successResponse(res, clients);
  } catch (error) {
    console.error('❌ [getClients] Erreur:', error);
    next(error);
  }
}

/**
 * Récupère un client par son ID avec ses relations
 */
export async function getClientById(req, res, next) {
  try {
    const { id } = req.params;
    console.log('🔍 [getClientById] ID reçu:', id);
    
    // Validation de l'ID
    if (!id || !z.string().uuid().safeParse(id).success) {
      console.error('❌ [getClientById] ID invalide:', id);
      return errorResponse(res, 'ID client invalide', 400);
    }
    
    // Utiliser le service pour récupérer le client avec ses relations
    const client = await getClientByIdService(id);
    
    if (!client) {
      console.warn('⚠️ [getClientById] Client non trouvé:', id);
      return errorResponse(res, 'Client non trouvé', 404);
    }
    
    console.log('✅ [getClientById] Client trouvé:', client.first_name, client.last_name);
    return successResponse(res, client);
  } catch (error) {
    console.error('❌ [getClientById] ERREUR:', error);
    next(error);
  }
}

/**
 * Crée un nouveau client
 */
export async function postClient(req, res, next) {
  try {
    console.log('📥 [postClient] Données reçues:', req.body);
    console.log('📁 [postClient] Fichiers reçus:', req.files);
    
    const files = req.files || {};
    
    // Construction du payload avec les fichiers uploadés
    const payload = {
      ...req.body,
      // Informations de base
      fullName: req.body.fullName || `${req.body.firstName || ''} ${req.body.lastName || ''}`.trim(),
      phone: req.body.phone,
      email: req.body.email,
      address: req.body.address,
      profession: req.body.profession,
      
      // Type et statut
      clientType: req.body.clientType,
      status: req.body.status,
      contactMode: req.body.contactMode,
      
      // Pièce d'identité
      documentType: req.body.documentType,
      documentNumber: req.body.documentNumber,
      
      // Informations supplémentaires
      birthDate: req.body.birthDate,
      birthPlace: req.body.birthPlace,
      nationality: req.body.nationality,
      emergencyContact: req.body.emergencyContact,
      
      // URLs des fichiers uploadés
      photoUrl: files.photo?.[0] ? `/uploads/contacts/${files.photo[0].filename}` : null,
      frontUrl: files.documentFront?.[0] ? `/uploads/contacts/${files.documentFront[0].filename}` : null,
      backUrl: files.documentBack?.[0] ? `/uploads/contacts/${files.documentBack[0].filename}` : null,
      
      // Préférences client (si fournies)
      preferredPropertyType: req.body.preferredPropertyType,
      preferredCity: req.body.preferredCity,
      budgetMin: req.body.budgetMin,
      budgetMax: req.body.budgetMax,
      urgency: req.body.urgency,
      notes: req.body.notes,
      source: req.body.source,
      
      // Utilisateur qui enregistre
      registeredBy: req.user?.userId || null,
      assignedTo: req.body.assignedTo || null
    };
    
    console.log('🔧 [postClient] Payload final:', payload);
    
    const client = await createClient(payload);
    const notificationResults = await notifyWelcome(client);
    console.log('✅ [postClient] Client créé avec succès:', client.id);
    
    return successResponse(res, { ...client, notificationResults }, 201);
  } catch (error) {
    console.error('❌ [postClient] Erreur lors de la création:', error);
    next(error);
  }
}

/**
 * Lie un client à un bien immobilier
 */
export async function postClientPropertyLink(req, res, next) {
  try {
    console.log('🔗 [postClientPropertyLink] Liaison client-bien demandée');
    console.log('📥 [postClientPropertyLink] Paramètres:', {
      clientId: req.params.clientId,
      body: req.body
    });
    
    const result = z.object({ 
      clientId: z.string().uuid(), 
      propertyId: z.string().uuid(), 
      compositionId: z.string().uuid().optional(), 
      quantity: z.coerce.number().int().positive().optional(), 
      demandId: z.string().uuid().optional() 
    }).safeParse({ 
      clientId: req.params.clientId, 
      propertyId: req.body.propertyId, 
      compositionId: req.body.compositionId, 
      quantity: req.body.quantity, 
      demandId: req.body.demandId 
    });
    
    if (!result.success) {
      console.error('❌ [postClientPropertyLink] Validation échouée:', result.error);
      return errorResponse(res, 'Client ou bien invalide', 400);
    }
    
    const linkedClient = await linkClientToProperty(
      result.data.clientId, 
      result.data.propertyId, 
      result.data.compositionId, 
      result.data.quantity, 
      req.user?.userId, 
      result.data.demandId
    );
    
    console.log('✅ [postClientPropertyLink] Liaison réussie');
    return successResponse(res, linkedClient, 201);
  } catch (error) { 
    console.error('❌ [postClientPropertyLink] Erreur:', error);
    next(error); 
  }
}

/**
 * Met à jour un client existant
 */
export async function putClient(req, res, next) {
  try {
    const { id } = req.params;
    console.log('🔄 [putClient] Mise à jour du client:', id);
    console.log('📥 [putClient] Données reçues:', req.body);
    
    const files = req.files || {};
    
    const payload = {
      ...req.body,
      photoUrl: files.photo?.[0] ? `/uploads/contacts/${files.photo[0].filename}` : undefined,
      frontUrl: files.documentFront?.[0] ? `/uploads/contacts/${files.documentFront[0].filename}` : undefined,
      backUrl: files.documentBack?.[0] ? `/uploads/contacts/${files.documentBack[0].filename}` : undefined
    };
    
    const { updateClient } = await import('./client.service.js');
    const updatedClient = await updateClient(id, payload);
    
    console.log('✅ [putClient] Client mis à jour avec succès');
    return successResponse(res, updatedClient);
  } catch (error) {
    console.error('❌ [putClient] Erreur:', error);
    next(error);
  }
}

/**
 * Supprime un client
 */
export async function deleteClient(req, res, next) {
  try {
    const { id } = req.params;
    console.log('🗑️ [deleteClient] Suppression du client:', id);
    
    const { deleteClient: deleteClientService } = await import('./client.service.js');
    await deleteClientService(id);
    
    console.log('✅ [deleteClient] Client supprimé avec succès');
    return successResponse(res, { message: 'Client supprimé avec succès' });
  } catch (error) {
    console.error('❌ [deleteClient] Erreur:', error);
    next(error);
  }
}