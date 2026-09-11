import prisma from '../../config/database.js';
import { uppercaseName } from '../../utils/text.js';

/**
 * Récupère la liste complète des clients avec les champs normalisés
 * pour le frontend (camelCase au lieu de snake_case)
 */
export async function listClients() {
  const clients = await prisma.clients.findMany({ 
    orderBy: { created_at: 'desc' } 
  });
  
  return clients.map((client) => ({
    // Champs originaux de la base (snake_case)
    ...client,
    
    // Champs normalisés pour le frontend (camelCase)
    fullName: `${client.first_name || ''} ${client.last_name || ''}`.trim() || '—',
    firstName: client.first_name,
    lastName: client.last_name,
    
    // Alias des champs
    photoUrl: client.photo_url || null,
    documentNumber: client.id_card_number || null,
    documentType: client.id_document_type || null,
    documentFrontUrl: client.id_card_front_url || null,
    documentBackUrl: client.id_card_back_url || null,
    clientType: client.client_type || 'particulier',
    contactMode: client.contact_mode || 'physique',
    birthDate: client.birth_date,
    birthPlace: client.birth_place,
    emergencyContact: client.emergency_contact,
    
    // Formatage de la date pour le frontend
    createdAt: client.created_at,
    updatedAt: client.updated_at
  }));
}

/**
 * Crée un nouveau client avec tous les champs nécessaires
 * @param {Object} payload - Données du formulaire frontend
 */
export function createClient(payload) {
  // Extraction du prénom et nom depuis fullName
  const fullName = String(payload.fullName || '').trim();
  const [firstName, ...lastNames] = fullName.split(/\s+/);
  const lastName = lastNames.join(' ') || firstName;
  
  // Préparation des données pour Prisma
  const data = {
    // Identité
    first_name: uppercaseName(firstName || ''),
    last_name: uppercaseName(lastName || ''),
    
    // Contact
    phone: payload.phone || '',
    email: payload.email || null,
    address: payload.address || null,
    profession: payload.profession || null,
    
    // Type et statut
    client_type: payload.clientType || 'particulier',
    status: payload.status || 'prospect',
    contact_mode: payload.contactMode || 'physique',
    source: payload.source || null,
    
    // Pièce d'identité
    id_card_number: payload.documentNumber || null,
    id_document_type: payload.documentType || null,
    id_card_front_url: payload.frontUrl || payload.documentFrontUrl || null,
    id_card_back_url: payload.backUrl || payload.documentBackUrl || null,
    
    // Photo
    photo_url: payload.photoUrl || null,
    
    // Informations supplémentaires
    birth_date: payload.birthDate ? new Date(payload.birthDate) : null,
    birth_place: payload.birthPlace || null,
    nationality: payload.nationality || null,
    emergency_contact: payload.emergencyContact || null,
    
    // Préférences (si fournies)
    preferred_property_type: payload.preferredPropertyType || null,
    preferred_city: payload.preferredCity || null,
    budget_min: payload.budgetMin ? parseFloat(payload.budgetMin) : null,
    budget_max: payload.budgetMax ? parseFloat(payload.budgetMax) : null,
    urgency: payload.urgency || null,
    notes: payload.notes || null
  };
  
  // Log pour le débogage
  console.log('📝 [createClient] Données à enregistrer:', data);
  
  return prisma.clients.create({ data });
}

/**
 * Récupère un client par son ID avec toutes ses relations
 * @param {string} id - ID du client
 */
export async function getClientById(id) {
  const client = await prisma.clients.findUnique({
    where: { id },
    include: {
      contracts: {
        include: {
          properties: true,
          tenants: true,
          owners: true
        }
      },
      appointments: true,
      payments: true,
      demands: true
    }
  });
  
  if (!client) {
    return null;
  }
  
  // Normaliser les données pour le frontend
  return {
    ...client,
    fullName: `${client.first_name || ''} ${client.last_name || ''}`.trim(),
    firstName: client.first_name,
    lastName: client.last_name,
    photoUrl: client.photo_url || null,
    documentNumber: client.id_card_number || null,
    documentType: client.id_document_type || null,
    documentFrontUrl: client.id_card_front_url || null,
    documentBackUrl: client.id_card_back_url || null,
    clientType: client.client_type || 'particulier',
    contactMode: client.contact_mode || 'physique',
    birthDate: client.birth_date,
    birthPlace: client.birth_place,
    emergencyContact: client.emergency_contact
  };
}

/**
 * Met à jour un client existant
 * @param {string} id - ID du client à modifier
 * @param {Object} payload - Nouvelles données
 */
export async function updateClient(id, payload) {
  const data = {};
  
  // Ne mettre à jour que les champs fournis
  if (payload.fullName) {
    const [firstName, ...lastNames] = String(payload.fullName).trim().split(/\s+/);
    data.first_name = uppercaseName(firstName);
    data.last_name = uppercaseName(lastNames.join(' ') || firstName);
  }
  
  if (payload.phone) data.phone = payload.phone;
  if (payload.email !== undefined) data.email = payload.email;
  if (payload.address !== undefined) data.address = payload.address;
  if (payload.profession !== undefined) data.profession = payload.profession;
  if (payload.clientType) data.client_type = payload.clientType;
  if (payload.status) data.status = payload.status;
  if (payload.contactMode) data.contact_mode = payload.contactMode;
  if (payload.documentNumber !== undefined) data.id_card_number = payload.documentNumber;
  if (payload.documentType !== undefined) data.id_document_type = payload.documentType;
  if (payload.documentFrontUrl) data.id_card_front_url = payload.documentFrontUrl;
  if (payload.documentBackUrl) data.id_card_back_url = payload.documentBackUrl;
  if (payload.birthDate !== undefined) data.birth_date = payload.birthDate ? new Date(payload.birthDate) : null;
  if (payload.birthPlace !== undefined) data.birth_place = payload.birthPlace;
  if (payload.nationality !== undefined) data.nationality = payload.nationality;
  if (payload.emergencyContact !== undefined) data.emergency_contact = payload.emergencyContact;
  
  data.updated_at = new Date();
  
  return prisma.clients.update({
    where: { id },
    data
  });
}

/**
 * Supprime un client par son ID
 * @param {string} id - ID du client à supprimer
 */
export async function deleteClient(id) {
  return prisma.clients.delete({
    where: { id }
  });
}