import prisma from '../../config/database.js';

// ============================================================
// 1. RÉCUPÉRATION DES DONNÉES D'UN CONTRAT AVEC SES RELATIONS
// ============================================================
export async function getContractWithRelations(contractId) {
  console.log("🔍 [getContractWithRelations] Recherche du contrat ID:", contractId);
  
  try {
    const contract = await prisma.contracts.findUnique({
      where: { id: contractId }
    });

    if (!contract) {
      throw new Error('Contrat non trouvé');
    }

    console.log("✅ [getContractWithRelations] Contrat trouvé:", contract.reference);
    return contract;
  } catch (error) {
    console.error("❌ [getContractWithRelations] ERREUR:", error);
    throw error;
  }
}

// ============================================================
// 2. CONFIGURATION DE L'AGENCE
// ============================================================
const AGENCY = {
  name: 'SIGB - Société Immobilière de Gestions de Biens',
  legalForm: 'Société à Responsabilité Limitée (SARL)',
  rccm: 'CI-AGB-01-2026-B1200003',
  taxId: '1234567890',
  address: 'Agboville, République de Côte d\'Ivoire',
  phone: '05 95 81 33 91 / 01 60 81 78 03',
  director: 'KOUAMÉ Jean-Baptiste',
  directorTitle: 'Directeur Général'
};

// ============================================================
// 3. FONCTIONS UTILITAIRES
// ============================================================
function formatDate(date) {
  if (!date) return '_________________';
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function numberToWords(number) {
  if (!number) return '_________________';
  return `${Number(number).toLocaleString('fr-FR')} (_________________ Francs CFA)`;
}

function getFullName(person) {
  if (!person) return '_________________';
  return `${person.first_name || ''} ${person.last_name || ''}`.trim() || '_________________';
}

function getAddress(person) {
  if (!person) return '_________________';
  return person.address || '_________________';
}

function getIdNumber(person) {
  if (!person) return '_________________';
  return person.id_card_number || '_________________';
}

// ============================================================
// 4. TEMPLATES DES CONTRATS (simplifiés pour l'exemple)
// ============================================================

// Template : MANDAT DE GESTION
export function getMandatGestionTemplate(data) {
  const { owner, property, startDate, endDate, rentAmount, commissionRate = 10 } = data;
  const ownerName = getFullName(owner);
  const ownerAddress = getAddress(owner);
  const ownerIdNumber = getIdNumber(owner);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const propertyRef = property?.reference || '_________________';
  const rentAmountFormatted = numberToWords(rentAmount);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
Société à Responsabilité Limitée (SARL), Siège social : ${AGENCY.address}
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

MANDAT DE GESTION IMMOBILIÈRE
(Gestion locative d'immeuble à usage d'habitation)

ENTRE LES SOUSSIGNÉS

LE MANDANT (le Propriétaire) :
Nom et prénoms : ${ownerName}
Né(e) le / à : _________________
Pièce d'identité N° : ${ownerIdNumber}
Domicile / Adresse : ${ownerAddress}
Téléphone : ${owner?.phone || '_________________'}
Ci-après dénommé « le Mandant » ou « le Propriétaire », d'une part,

ET

LE MANDATAIRE (le Gestionnaire) :
La société ${AGENCY.name}, ${AGENCY.legalForm} de droit ivoirien,
Immatriculée au Registre du Commerce et du Crédit Mobilier sous le N° ${AGENCY.rccm},
Compte Contribuable N° ${AGENCY.taxId},
Ayant son siège social à ${AGENCY.address}, Contacts : ${AGENCY.phone},
Représentée aux fins des présentes par Monsieur ${AGENCY.director}, agissant en qualité de ${AGENCY.directorTitle},
Ci-après dénommée « le Mandataire » ou « SIGB », d'autre part.

ARTICLE 1 : OBJET DU MANDAT
Le Mandant confie à SIGB, qui l'accepte, un mandat de gestion locative portant sur le bien immobilier suivant :
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}
— Référence interne : ${propertyRef}

ARTICLE 2 : DURÉE DU MANDAT
Le présent Mandat est conclu pour une durée d'un (1) an, à compter du ${startDateFormatted}.

ARTICLE 3 : RÉMUNÉRATION
En contrepartie de ses prestations, SIGB perçoit une commission de gestion fixée à ${commissionRate}% du montant du loyer mensuel.

Fait à Agboville, le ${formatDate(new Date())}

LE MANDANT
Signature : _________________

LE MANDATAIRE (SIGB)
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : BAIL DE LOCATION
export function getBailTemplate(data) {
  const { owner, tenant, property, startDate, rentAmount, depositAmount, agencyFee } = data;
  const ownerName = getFullName(owner);
  const tenantName = getFullName(tenant);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const rentAmountFormatted = numberToWords(rentAmount);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT DE BAIL À USAGE D'HABITATION

ENTRE LES SOUSSIGNÉS

LE BAILLEUR (le Propriétaire) :
Nom et prénoms : ${ownerName}

LE LOCATAIRE (le Preneur) :
Nom et prénoms : ${tenantName}

ARTICLE 1 : DÉSIGNATION DU BIEN
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}

ARTICLE 2 : DURÉE
Le présent Bail est conclu pour une durée d'un (1) an, à compter du ${startDateFormatted}.

ARTICLE 3 : LOYER
Le loyer est fixé à ${rentAmountFormatted} par mois.

Fait à Agboville, le ${formatDate(new Date())}

LE BAILLEUR
Signature : _________________

LE LOCATAIRE
Signature : _________________

SIGB
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : VENTE
export function getVenteTemplate(data) {
  const { owner, client, property, startDate, salePrice, agencyFee } = data;
  const ownerName = getFullName(owner);
  const clientName = getFullName(client);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const salePriceFormatted = numberToWords(salePrice);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT DE VENTE IMMOBILIÈRE

ENTRE LES SOUSSIGNÉS

LE VENDEUR :
Nom et prénoms : ${ownerName}

L'ACQUÉREUR :
Nom et prénoms : ${clientName}

ARTICLE 1 : DÉSIGNATION DU BIEN
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}

ARTICLE 2 : PRIX
Le prix de vente est fixé à ${salePriceFormatted}.

Fait à Agboville, le ${startDateFormatted}

LE VENDEUR
Signature : _________________

L'ACQUÉREUR
Signature : _________________

SIGB
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : APPORT D'AFFAIRES
export function getApportAffairesTemplate(data) {
  const { client, owner, property, startDate, commissionAmount } = data;
  const clientName = getFullName(client);
  const ownerName = getFullName(owner);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const commissionFormatted = numberToWords(commissionAmount);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT D'APPORT D'AFFAIRES

ENTRE LES SOUSSIGNÉS

LE CLIENT DEMANDEUR :
Nom et prénoms : ${clientName}

LE PROPRIÉTAIRE / VENDEUR :
Nom et prénoms : ${ownerName}

ET

SIGB :
Représentée par Monsieur ${AGENCY.director}, agissant en qualité de ${AGENCY.directorTitle}.

ARTICLE 1 : OBJET
Le présent contrat constate l'apport d'affaires réalisé par SIGB pour le bien suivant :
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}

ARTICLE 2 : RÉMUNÉRATION
SIGB perçoit une commission de ${commissionFormatted}.

Fait à Agboville, le ${startDateFormatted}

LE CLIENT DEMANDEUR
Signature : _________________

LE PROPRIÉTAIRE
Signature : _________________

SIGB
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : CONSTRUCTION
export function getConstructionTemplate(data) {
  const { client, property, startDate, totalAmount } = data;
  const clientName = getFullName(client);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const totalFormatted = numberToWords(totalAmount);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT DE SUIVI DE CHANTIER ET DE CONSTRUCTION

ENTRE LES SOUSSIGNÉS

LE MAÎTRE D'OUVRAGE :
Nom et prénoms : ${clientName}

ET

SIGB :
Représentée par Monsieur ${AGENCY.director}, agissant en qualité de ${AGENCY.directorTitle}.

ARTICLE 1 : DÉSIGNATION DU PROJET
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}

ARTICLE 2 : RÉMUNÉRATION
SIGB perçoit une rémunération forfaitaire de ${totalFormatted}.

Fait à Agboville, le ${startDateFormatted}

LE MAÎTRE D'OUVRAGE
Signature : _________________

SIGB
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// ============================================================
// 5. MÉTHODES CRUD COMPLÈTES
// ============================================================

// Récupérer tous les contrats avec pagination et filtres optionnels
export async function getAllContracts(filters = {}, page = 1, limit = 50) {
  console.log("🔍 [getAllContracts] Appel avec filtres:", JSON.stringify(filters));
  console.log("🔍 [getAllContracts] page:", page, "limit:", limit);
  
  try {
    const skip = (page - 1) * limit;
    const where = {};
    
    if (filters.status) where.status = filters.status;
    if (filters.contract_type) where.contract_type = filters.contract_type;
    if (filters.owner_id) where.owner_id = filters.owner_id;
    if (filters.tenant_id) where.tenant_id = filters.tenant_id;
    if (filters.client_id) where.client_id = filters.client_id;
    if (filters.property_id) where.property_id = filters.property_id;
    if (filters.agent_id) where.agent_id = filters.agent_id;
    
    if (filters.start_date_from) {
      where.start_date = { gte: new Date(filters.start_date_from) };
    }
    
    if (filters.start_date_to) {
      where.start_date = { ...where.start_date, lte: new Date(filters.start_date_to) };
    }
    
    if (filters.search) {
      where.OR = [
        { reference: { contains: filters.search, mode: 'insensitive' } }
      ];
    }

    console.log("🔍 [getAllContracts] where:", JSON.stringify(where));

    const [contracts, total] = await Promise.all([
      prisma.contracts.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' }
      }),
      prisma.contracts.count({ where })
    ]);

    console.log("✅ [getAllContracts] Trouvé:", contracts.length, "contrats");

    return {
      data: contracts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  } catch (error) {
    console.error("❌ [getAllContracts] ERREUR Prisma:", error);
    console.error("❌ [getAllContracts] STACK:", error.stack);
    throw error;
  }
}

// Créer un contrat
export async function createContract(data) {
  console.log("🔍 [createContract] Appel avec données:", JSON.stringify(data));
  
  try {
    // Générer une référence unique
    const reference = await generateContractReference(data.type || data.contract_type);
    console.log("🔍 [createContract] Référence générée:", reference);
    
    const contractData = {
      reference,
      contract_type: data.type || data.contract_type,
      status: data.status || 'draft',
      start_date: data.start_date || data.startDate ? new Date(data.start_date || data.startDate) : null,
      end_date: data.end_date || data.endDate ? new Date(data.end_date || data.endDate) : null,
      total_amount: parseFloat(data.total_amount || data.totalAmount || 0),
      commission_amount: parseFloat(data.commission_amount || data.commissionAmount || 0),
      agent_commission: parseFloat(data.agent_commission || data.agentCommission || 0),
      property_id: data.property_id || data.propertyId || null,
      owner_id: data.owner_id || data.ownerId || null,
      tenant_id: data.tenant_id || data.tenantId || null,
      client_id: data.client_id || data.clientId || null,
      agent_id: data.agent_id || data.agentId || null,
      created_by: data.created_by || null,
      document_url: data.document_url || null
    };

    const contract = await prisma.contracts.create({
      data: contractData
    });

    console.log("✅ [createContract] Contrat créé:", contract.reference);
    return contract;
  } catch (error) {
    console.error("❌ [createContract] ERREUR:", error);
    throw error;
  }
}

// Mettre à jour un contrat
export async function updateContract(id, data) {
  console.log("🔍 [updateContract] Mise à jour du contrat ID:", id);
  
  try {
    const updateData = {};
    
    if (data.type || data.contract_type) updateData.contract_type = data.type || data.contract_type;
    if (data.status) updateData.status = data.status;
    if (data.start_date || data.startDate) {
      updateData.start_date = new Date(data.start_date || data.startDate);
    }
    if (data.end_date || data.endDate) {
      updateData.end_date = data.end_date || data.endDate ? new Date(data.end_date || data.endDate) : null;
    }
    if (data.total_amount || data.totalAmount) {
      updateData.total_amount = parseFloat(data.total_amount || data.totalAmount);
    }
    if (data.commission_amount || data.commissionAmount) {
      updateData.commission_amount = parseFloat(data.commission_amount || data.commissionAmount);
    }
    if (data.agent_commission || data.agentCommission) {
      updateData.agent_commission = parseFloat(data.agent_commission || data.agentCommission);
    }
    if (data.property_id || data.propertyId) {
      updateData.property_id = data.property_id || data.propertyId;
    }
    if (data.owner_id || data.ownerId) {
      updateData.owner_id = data.owner_id || data.ownerId;
    }
    if (data.tenant_id || data.tenantId) {
      updateData.tenant_id = data.tenant_id || data.tenantId;
    }
    if (data.client_id || data.clientId) {
      updateData.client_id = data.client_id || data.clientId;
    }
    if (data.agent_id || data.agentId) {
      updateData.agent_id = data.agent_id || data.agentId;
    }
    if (data.document_url) updateData.document_url = data.document_url;
    if (data.signed_at) updateData.signed_at = new Date(data.signed_at);

    const contract = await prisma.contracts.update({
      where: { id },
      data: updateData
    });

    console.log("✅ [updateContract] Contrat mis à jour:", contract.reference);
    return contract;
  } catch (error) {
    console.error("❌ [updateContract] ERREUR:", error);
    throw error;
  }
}

// Supprimer un contrat
export async function deleteContract(id) {
  console.log("🔍 [deleteContract] Suppression du contrat ID:", id);
  
  try {
    const contract = await prisma.contracts.findUnique({ where: { id } });
    if (!contract) throw new Error('Contrat non trouvé');

    // Supprimer les documents liés
    await prisma.documents.deleteMany({ where: { contract_id: id } });
    
    // Supprimer le contrat
    await prisma.contracts.delete({ where: { id } });

    console.log("✅ [deleteContract] Contrat supprimé:", contract.reference);
    return { success: true, message: 'Contrat supprimé avec succès' };
  } catch (error) {
    console.error("❌ [deleteContract] ERREUR:", error);
    throw error;
  }
}

// ============================================================
// 6. STATISTIQUES
// ============================================================

export async function getContractStats() {
  console.log("🔍 [getContractStats] Appel reçu");
  
  try {
    const [total, byStatus, byType, activeContracts, totalAmount] = await Promise.all([
      prisma.contracts.count(),
      prisma.contracts.groupBy({ by: ['status'], _count: true }),
      prisma.contracts.groupBy({ by: ['contract_type'], _count: true }),
      prisma.contracts.count({
        where: { status: { in: ['active', 'signed'] } }
      }),
      prisma.contracts.aggregate({
        _sum: { total_amount: true },
        where: { status: { in: ['active', 'signed'] } }
      })
    ]);

    console.log("✅ [getContractStats] Stats récupérées");

    return {
      total,
      active: activeContracts,
      byStatus: byStatus.map(item => ({ status: item.status, count: item._count })),
      byType: byType.map(item => ({ type: item.contract_type, count: item._count })),
      totalAmountEngaged: totalAmount._sum.total_amount || 0
    };
  } catch (error) {
    console.error("❌ [getContractStats] ERREUR:", error);
    throw error;
  }
}

// ============================================================
// 7. FONCTION PRINCIPALE : GÉNÉRATION DU CONTRAT
// ============================================================

export async function generateContract(contractId) {
  console.log("🔍 [generateContract] Génération du contrat ID:", contractId);
  
  try {
    // Récupérer le contrat
    const contract = await getContractWithRelations(contractId);

    // Préparer les données communes
    const data = {
      contract,
      owner: contract.owner || null,
      tenant: contract.tenant || null,
      client: contract.client || null,
      property: contract.property || null,
      startDate: contract.start_date,
      endDate: contract.end_date,
      rentAmount: contract.property?.monthly_rent || 0,
      salePrice: contract.total_amount || 0,
      commissionAmount: contract.commission_amount || 0,
      depositAmount: (contract.property?.monthly_rent || 0) * 2,
      agencyFee: contract.commission_amount || 0,
      totalAmount: contract.total_amount || 0
    };

    // Sélectionner le bon template
    let contractText;
    switch (contract.contract_type) {
      case 'mandat_gestion':
        contractText = getMandatGestionTemplate(data);
        break;
      case 'bail':
        contractText = getBailTemplate(data);
        break;
      case 'vente':
        contractText = getVenteTemplate(data);
        break;
      case 'apport_affaires':
        contractText = getApportAffairesTemplate(data);
        break;
      case 'construction':
        contractText = getConstructionTemplate(data);
        break;
      default:
        throw new Error(`Type de contrat non supporté : ${contract.contract_type}`);
    }

    console.log("✅ [generateContract] Contrat généré:", contract.reference);
    
    return {
      contract,
      contractText,
      fileName: `contrat_${contract.reference}_${contract.contract_type}.pdf`
    };
  } catch (error) {
    console.error("❌ [generateContract] ERREUR:", error);
    throw error;
  }
}

// ============================================================
// 8. FONCTIONS UTILITAIRES
// ============================================================

async function generateContractReference(contractType) {
  const prefix = {
    mandat_gestion: 'MG',
    bail: 'BAIL',
    vente: 'VENTE',
    construction: 'CONST',
    apport_affaires: 'APPORT'
  }[contractType] || 'CTR';

  const year = new Date().getFullYear();
  const count = await prisma.contracts.count({
    where: {
      contract_type: contractType,
      created_at: {
        gte: new Date(year, 0, 1),
        lt: new Date(year + 1, 0, 1)
      }
    }
  });

  const number = String(count + 1).padStart(4, '0');
  return `${prefix}-${year}-${number}`;
}

async function triggerContractActions(contract) {
  console.log(`📌 Actions déclenchées pour le contrat ${contract.reference} (${contract.contract_type})`);
}

// ============================================================
// 9. EXPORTS
// ============================================================

export default {
  getContractWithRelations,
  getAllContracts,
  createContract,
  updateContract,
  deleteContract,
  getContractStats,
  generateContract,
  getMandatGestionTemplate,
  getBailTemplate,
  getVenteTemplate,
  getApportAffairesTemplate,
  getConstructionTemplate,
  generateContractReference,
  triggerContractActions
};