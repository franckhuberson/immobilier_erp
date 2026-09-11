import prisma from '../../config/database.js';
import crypto from 'node:crypto';
import { uppercaseName } from '../../utils/text.js';

// ✅ Labels des compositions
const compositionLabels = {
  studio: 'Studio',
  une_chambre_salon: '1 chambre-salon',
  deux_chambres_salon: '2 chambres-salon',
  trois_chambres_salon: '3 chambres-salon',
  quatre_chambres_salon: '4 chambres-salon',
  villa: 'Villa',
  terrain_nu: 'Terrain nu',
  maison_entiere: 'Maison entière',
  magasin: 'Magasin',
  bureau: 'Bureau'
};

export async function listProperties() {
  try {
    const properties = await prisma.properties.findMany({
      include: {
        users: { select: { first_name: true, last_name: true, email: true } },
        owners: { select: { first_name: true, last_name: true, phone: true } },
        property_units: true
      },
      orderBy: { created_at: 'desc' }
    });

    return properties.map((property) => ({
      ...property,
      title: property.name,
      type: property.property_type,
      ownerName: property.owners ? `${property.owners.first_name} ${property.owners.last_name}` : 'Propriétaire non renseigné',
      compositionSummary: (property.property_units || []).map((unit) =>
        `${compositionLabels[unit.composition] || unit.composition} (${unit.quantity} × ${Number(unit.unit_amount || 0).toLocaleString('fr-FR')} F CFA)`
      ).join(', '),
      compositionAvailability: (property.property_units || []).map((unit) => ({
        id: unit.id,
        type: unit.composition,
        label: compositionLabels[unit.composition] || unit.composition,
        quantity: unit.quantity,
        availableQuantity: unit.available_quantity,
        unitAmount: unit.unit_amount
      })),
      management: property.management_status,
      monthlyRent: property.monthly_rent,
      salePrice: property.sale_price,
      mapsUrl: property.maps_url,
      createdByName: property.users ? `${property.users.first_name} ${property.users.last_name}` : 'Utilisateur inconnu',
      createdByEmail: property.users?.email || null,
      parentReference: null,
      unitCount: (property.property_units || []).reduce((total, unit) => total + unit.quantity, 0) || property.unit_count || 1
    }));
  } catch (error) {
    console.error("❌ [listProperties] ERREUR:", error);
    throw error;
  }
}

async function generateReference() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = `BIEN-${new Date().getFullYear()}-${crypto.randomInt(100000, 1000000)}`;
    const existing = await prisma.properties.findUnique({ where: { reference }, select: { id: true } });
    if (!existing) return reference;
  }
  throw new Error('Impossible de générer une référence unique');
}

export async function createProperty(payload) {
  console.log("🔍 [createProperty] Payload reçu:", JSON.stringify(payload, null, 2));

  try {
    const reference = await generateReference();
    console.log("🔍 [createProperty] Référence générée:", reference);

    // ✅ Déterminer le type de bien selon les compositions
    const compositionTypes = (payload.compositions || []).map((item) => item.type);
    
    let propertyType = 'appartement'; // Défaut
    
    if (compositionTypes.includes('terrain_nu')) {
      propertyType = 'terrain';
    } else if (compositionTypes.includes('villa') || compositionTypes.includes('maison_entiere')) {
      propertyType = 'villa';
    } else if (compositionTypes.includes('magasin')) {
      propertyType = 'magasin';
    } else if (compositionTypes.includes('bureau')) {
      propertyType = 'bureau';
    } else if (compositionTypes.includes('immeuble') || compositionTypes.length > 3) {
      propertyType = 'immeuble';
    }

    // ✅ Utiliser le type fourni par le frontend s'il existe
    if (payload.propertyType) {
      propertyType = payload.propertyType;
    }

    return prisma.$transaction(async (transaction) => {
      const owner = await transaction.owners.findUnique({
        where: { id: payload.ownerId },
        select: { first_name: true, last_name: true }
      });

      if (!owner) {
        const error = new Error('Propriétaire introuvable');
        error.statusCode = 400;
        throw error;
      }

      // ✅ Calculer le nombre total d'unités
      const unitCount = (payload.compositions || []).reduce((total, item) => total + (parseInt(item.quantity) || 1), 0);

      // ✅ Calculer le loyer mensuel total si objectif = loue
      const totalMonthlyRent = (payload.compositions || []).reduce((total, item) => {
        return total + (parseFloat(item.unitAmount) || 0) * (parseInt(item.quantity) || 1);
      }, 0);

      const property = await transaction.properties.create({
        data: {
          reference,
          name: payload.name || `Bien de ${uppercaseName(owner.first_name)} ${uppercaseName(owner.last_name)}`,
          address: payload.address,
          maps_url: payload.mapsUrl || null,
          city: payload.city || null,
          property_type: propertyType,
          owner_id: payload.ownerId,
          status: payload.status || 'disponible',
          objective: payload.objective || null,
          surface: payload.surface ? parseFloat(payload.surface) : null,
          monthly_rent: payload.objective === 'loue' ? totalMonthlyRent : null,
          sale_price: payload.objective === 'en_vente' ? payload.salePrice : null,
          ilot: payload.ilot || null,
          lot: payload.lot || null,
          unit_count: unitCount,
          management_status: payload.management || 'full_management',
          photos: payload.photos || [],
          description: payload.description || null,
          created_by: payload.createdBy || null
        },
        include: {
          users: { select: { first_name: true, last_name: true, email: true } },
          owners: { select: { first_name: true, last_name: true, phone: true } }
        }
      });

      console.log("✅ [createProperty] Bien créé:", property.id);

      // ✅ Créer les unités de composition
      if (payload.compositions && payload.compositions.length > 0) {
        await transaction.property_units.createMany({
          data: payload.compositions.map((item) => ({
            property_id: property.id,
            composition: item.type,
            quantity: parseInt(item.quantity) || 1,
            available_quantity: parseInt(item.quantity) || 1,
            unit_amount: parseFloat(item.unitAmount) || 0,
            unit_number: item.unitNumber || null
          }))
        });
        console.log("✅ [createProperty] Unités créées:", payload.compositions.length);
      }

      // ✅ Retourner le bien avec ses unités
      const fullProperty = await transaction.properties.findUnique({
        where: { id: property.id },
        include: {
          owners: { select: { first_name: true, last_name: true, phone: true } },
          property_units: true,
          users: { select: { first_name: true, last_name: true, email: true } }
        }
      });

      return fullProperty;
    });
  } catch (error) {
    console.error("❌ [createProperty] ERREUR:", error);
    throw error;
  }
}

export function updateCompositionAvailability(id, availableQuantity) {
  return prisma.property_units.update({
    where: { id },
    data: { available_quantity: availableQuantity }
  });
}

export function updatePropertyState(id, state) {
  return prisma.properties.update({
    where: { id },
    data: {
      status: state.status,
      objective: state.objective
    },
    include: {
      users: { select: { first_name: true, last_name: true } }
    }
  });
}

export function getPropertyById(id) {
  return prisma.properties.findUnique({
    where: { id },
    include: {
      owners: true,
      property_units: true,
      users: true,
      contracts: {
        include: {
          tenants: true,
          clients: true
        }
      }
    }
  });
}

export function deleteProperty(id) {
  return prisma.properties.delete({
    where: { id }
  });
}