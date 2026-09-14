import prisma from '../../config/database.js';
import { uppercaseName } from '../../utils/text.js';

// Champs obligatoires du profil client avant de pouvoir devenir locataire
const TENANT_REQUIRED_FIELDS = [
  { field: 'first_name', label: 'Prénom' },
  { field: 'last_name', label: 'Nom' },
  { field: 'phone', label: 'Téléphone' },
  { field: 'email', label: 'Email' },
  { field: 'address', label: 'Adresse' },
  { field: 'profession', label: 'Profession' },
  { field: 'id_document_type', label: 'Type de pièce d\'identité' },
  { field: 'id_card_number', label: 'Numéro de pièce d\'identité' },
  { field: 'birth_date', label: 'Date de naissance' },
  { field: 'birth_place', label: 'Lieu de naissance' },
  { field: 'nationality', label: 'Nationalité' }
];

function assertClientProfileComplete(client) {
  const missing = TENANT_REQUIRED_FIELDS
    .filter(({ field }) => client[field] === null || client[field] === undefined || client[field] === '');
  if (missing.length > 0) {
    throw Object.assign(
      new Error(`Le profil du client est incomplet. Champs manquants : ${missing.map((item) => item.label).join(', ')}`),
      {
        statusCode: 400,
        // Permet au frontend de proposer un formulaire pour compléter le profil
        missingFields: missing.map(({ field, label }) => ({ field, label })),
        clientId: client.id
      }
    );
  }
}

export async function linkClientToProperty(clientId, propertyId, compositionId, quantity, createdBy, demandId) {
  return prisma.$transaction(async (transaction) => {
    const [client, property] = await Promise.all([
      transaction.clients.findUnique({ where: { id: clientId } }),
      transaction.properties.findUnique({ 
        where: { id: propertyId }, 
        include: { property_units: true }
      })
    ]);
    
    if (!client) throw Object.assign(new Error('Client introuvable'), { statusCode: 404 });
    if (!property) throw Object.assign(new Error('Bien introuvable'), { statusCode: 404 });
    if (!['loue', 'en_vente'].includes(property.objective)) throw Object.assign(new Error('Le bien doit avoir l’objectif Loué ou En vente'), { statusCode: 400 });
    
    const composition = property.property_units.find((item) => item.id === compositionId);
    if (!composition) throw Object.assign(new Error('Composition non liée à ce bien'), { statusCode: 400 });
    if (composition.available_quantity < quantity) throw Object.assign(new Error(`Seulement ${composition.available_quantity} unité(s) disponible(s)`), { statusCode: 409 });

    const firstName = uppercaseName(client.first_name);
    const lastName = uppercaseName(client.last_name);
    const contractType = property.objective === 'loue' ? 'bail' : 'vente';
    const reference = `CTR-${Date.now()}`;
    let partyId;

    if (property.objective === 'loue') {
      assertClientProfileComplete(client);
      const tenant = await transaction.tenants.create({ 
        data: { 
          first_name: firstName, 
          last_name: lastName, 
          phone: client.phone, 
          email: client.email, 
          current_property_id: property.id, 
          notes: `Créé depuis le client ${client.id}`,
          status: 'actif'
        } 
      });
      partyId = tenant.id;
    } else {
      const owner = await transaction.owners.create({ 
        data: { 
          first_name: firstName, 
          last_name: lastName, 
          phone: client.phone, 
          email: client.email, 
          address: client.profession, 
          notes: `Créé depuis le client ${client.id}` 
        } 
      });
      await transaction.properties.update({ 
        where: { id: property.id }, 
        data: { owner_id: owner.id } 
      });
      partyId = owner.id;
    }

    // ✅ CORRECTION : Utiliser les relations au lieu des champs directs
    const contract = await transaction.contracts.create({
      data: {
        reference,
        contract_type: contractType,
        start_date: new Date(),
        status: 'active',
        composition_quantity: quantity,
        
        // Relations
        properties: { connect: { id: property.id } },
        property_units: { connect: { id: composition.id } },
        clients: { connect: { id: client.id } },
        users_contracts_created_byTousers: { connect: { id: createdBy } },
        
        // Relations conditionnelles
        ...(property.objective === 'loue' 
          ? { tenants: { connect: { id: partyId } } }
          : { owners: { connect: { id: partyId } } }
        )
      }
    });

    await transaction.property_units.update({ 
      where: { id: composition.id }, 
      data: { available_quantity: { decrement: quantity } } 
    });
    
    const remaining = await transaction.property_units.aggregate({ 
      where: { property_id: property.id }, 
      _sum: { available_quantity: true } 
    });
    
    await transaction.properties.update({ 
      where: { id: property.id }, 
      data: { 
        status: Number(remaining._sum.available_quantity || 0) > 0 ? 'disponible' : 'non_disponible' 
      } 
    });
    
    await transaction.clients.update({ 
      where: { id: client.id }, 
      data: { status: 'client' } 
    });
    
    if (demandId) {
      await transaction.demands.update({ 
        where: { id: demandId }, 
        data: { status: 'traite' } 
      });
    }
    
    return { contract, partyId, objective: property.objective, quantityTaken: quantity };
  });
}