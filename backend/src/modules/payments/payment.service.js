import prisma from '../../config/database.js';
import { Prisma } from '@prisma/client';

// ============================================================
// 1. CONSTANTES ET TYPES DE RECUS
// ============================================================

const RECEIPT_TYPES = {
  VISIT: 'visite',
  RENT: 'loyer',
  OWNER_REVERSAL: 'reversement_proprietaire'
};

const RECEIPT_LABELS = {
  [RECEIPT_TYPES.VISIT]: 'Reçu de droit de visite',
  [RECEIPT_TYPES.RENT]: 'Quittance de loyer',
  [RECEIPT_TYPES.OWNER_REVERSAL]: 'Relevé de reversement'
};

// ============================================================
// 2. GENERER UN NUMERO DE RECU UNIQUE
// ============================================================

function generateReceiptNumber(type) {
  const prefix = {
    [RECEIPT_TYPES.VISIT]: 'VIS',
    [RECEIPT_TYPES.RENT]: 'Q',
    [RECEIPT_TYPES.OWNER_REVERSAL]: 'REV'
  }[type] || 'REC';

  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const timestamp = Date.now().toString().slice(-6);

  return `${prefix}-${year}${month}${day}-${timestamp}`;
}

// ============================================================
// 3. LISTER LES PAIEMENTS - AVEC CONTRATS INCLUS
// ============================================================

export async function listPayments() {
  try {
    const payments = await prisma.payments.findMany({
      include: {
        tenants: { 
          select: { first_name: true, last_name: true, phone: true, email: true } 
        },
        clients: {
          select: { first_name: true, last_name: true, phone: true, email: true } 
        },
        properties: { 
          select: { id: true, reference: true, address: true } 
        },
        owners: { 
          select: { first_name: true, last_name: true, phone: true } 
        },
        contracts: { 
          select: { reference: true, contract_type: true } 
        },
        users: { 
          select: { first_name: true, last_name: true } 
        }
      },
      orderBy: { payment_date: 'desc' }
    });

    return payments.map((payment) => ({
      ...payment,
      receiptNumber: payment.receipt_number || payment.reference || payment.id,
      tenantName: payment.tenants ? `${payment.tenants.first_name} ${payment.tenants.last_name}`.trim() : null,
      clientName: payment.clients ? `${payment.clients.first_name} ${payment.clients.last_name}`.trim() : null,
      ownerName: payment.owners ? `${payment.owners.first_name} ${payment.owners.last_name}`.trim() : null,
      contractRef: payment.contracts?.reference || null,
      propertyAddress: payment.properties?.address || null,
      recordedByName: payment.users ? `${payment.users.first_name} ${payment.users.last_name}` : null
    }));
  } catch (error) {
    console.error("❌ [listPayments] ERREUR:", error);
    throw error;
  }
}

// ============================================================
// 4. CREER UN PAIEMENT MANUEL
// ============================================================

export async function createManualPayment(payload) {
  const receiptNumber = `REC-${Date.now()}`;
  
  const paymentType = {
    loyer: 'loyer',
    caution: 'caution',
    frais_agence: 'frais_agence',
    frais_dossier: 'frais_dossier',
    droit_visite: 'droit_visite',
    penalite: 'penalite',
    avance: 'avance',
    commission: 'commission',
    apport_affaires: 'apport_affaires'
  }[payload.kind] || payload.kind || 'loyer';

  const methodMap = {
    especes: 'especes',
    virement: 'virement',
    cheque: 'cheque',
    mobile_money: 'mobile_money',
    orange_money: 'orange_money',
    mtn_money: 'mtn_money',
    moov_money: 'moov_money',
    wave: 'wave'
  };

  const data = {
    contract_id: payload.contractId ? String(payload.contractId) : null,
    tenant_id: payload.tenantId ? String(payload.tenantId) : null,
    client_id: payload.clientId ? String(payload.clientId) : null,
    property_id: payload.propertyId || null,
    owner_id: payload.ownerId || null,
    amount: new Prisma.Decimal(Number(payload.amount) || 0),
    payment_date: payload.paymentDate ? new Date(payload.paymentDate) : new Date(),
    payment_method: methodMap[payload.method] || payload.method || 'especes',
    reference: payload.reference || receiptNumber,
    payment_type: paymentType,
    receipt_number: receiptNumber,
    recorded_by: payload.recordedBy || null,
    notes: payload.notes || null
  };
  
  console.log('📦 [createManualPayment] Données:', JSON.stringify(data, null, 2));

  const payment = await prisma.payments.create({ data });
  
  // ✅ Récupérer avec le contrat inclus
  const paymentWithContract = await prisma.payments.findUnique({
    where: { id: payment.id },
    include: { contracts: { select: { reference: true } } }
  });
  
  return paymentWithContract;
}

// ============================================================
// 5. CREER UN PAIEMENT DE LOYER - AVEC CONTRACT_ID
// ============================================================

export async function createRentPayment(payload) {
  const { tenantId, contractId, propertyId, propertyUnitId, amount, month, year, paymentDate, paymentMethod, recordedBy, notes } = payload;

  if (!tenantId) throw new Error('tenantId est obligatoire');
  if (!amount || Number(amount) <= 0) throw new Error('Montant invalide');

  const receiptNumber = generateReceiptNumber(RECEIPT_TYPES.RENT);

  const data = {
    tenant_id: String(tenantId),
    contract_id: contractId ? String(contractId) : null,  // ✅ AJOUTÉ
    property_id: propertyId || null,
    property_unit_id: propertyUnitId || null,
    amount: new Prisma.Decimal(Number(amount) || 0),
    payment_date: paymentDate ? new Date(paymentDate) : new Date(),
    payment_method: paymentMethod || 'mobile_money',
    payment_type: 'loyer',
    period_month: Number(month) || new Date().getMonth() + 1,
    period_year: Number(year) || new Date().getFullYear(),
    receipt_number: receiptNumber,
    receipt_type: RECEIPT_TYPES.RENT,
    recorded_by: recordedBy || null,
    notes: notes || null,
    reference: receiptNumber
  };
  
  console.log('📦 [createRentPayment] Données:', JSON.stringify(data, null, 2));

  const payment = await prisma.payments.create({ data });
  
  // ✅ Récupérer avec le contrat inclus
  const paymentWithContract = await prisma.payments.findUnique({
    where: { id: payment.id },
    include: { 
      contracts: { select: { reference: true } },
      tenants: { select: { first_name: true, last_name: true } }
    }
  });
  
  return { payment: paymentWithContract, receiptUrl: null };
}

// ============================================================
// 6. CREER UN REVERSEMENT AU PROPRIETAIRE
// ============================================================

export async function createOwnerReversal(payload) {
  const { ownerId, contractId, propertyId, amount, month, year, paymentDate, recordedBy, notes } = payload;

  if (!ownerId) throw new Error('ownerId est obligatoire');
  if (!amount || Number(amount) <= 0) throw new Error('Montant invalide');

  const receiptNumber = generateReceiptNumber(RECEIPT_TYPES.OWNER_REVERSAL);

  const data = {
    owner_id: String(ownerId),
    contract_id: contractId ? String(contractId) : null,  // ✅ AJOUTÉ
    property_id: propertyId || null,
    amount: new Prisma.Decimal(Number(amount) || 0),
    payment_date: paymentDate ? new Date(paymentDate) : new Date(),
    payment_method: 'virement',
    payment_type: 'reversement_proprietaire',
    period_month: Number(month) || new Date().getMonth() + 1,
    period_year: Number(year) || new Date().getFullYear(),
    receipt_number: receiptNumber,
    receipt_type: RECEIPT_TYPES.OWNER_REVERSAL,
    recorded_by: recordedBy || null,
    notes: notes || null,
    reference: receiptNumber
  };
  
  console.log('📦 [createOwnerReversal] Données:', JSON.stringify(data, null, 2));

  const payment = await prisma.payments.create({ data });
  
  // ✅ Récupérer avec le contrat inclus
  const paymentWithContract = await prisma.payments.findUnique({
    where: { id: payment.id },
    include: { 
      contracts: { select: { reference: true } },
      owners: { select: { first_name: true, last_name: true } }
    }
  });
  
  return { payment: paymentWithContract, receiptUrl: null };
}

// ============================================================
// 7. CREER UN PAIEMENT DE VISITE
// ============================================================

export async function createVisitPayment(payload) {
  const { clientId, propertyId, amount, paymentDate, paymentMethod, recordedBy, notes } = payload;

  if (!clientId) throw new Error('clientId est obligatoire');
  if (!amount || Number(amount) <= 0) throw new Error('Montant invalide');

  const receiptNumber = generateReceiptNumber(RECEIPT_TYPES.VISIT);

  const data = {
    client_id: String(clientId),
    property_id: propertyId || null,
    amount: new Prisma.Decimal(Number(amount) || 0),
    payment_date: paymentDate ? new Date(paymentDate) : new Date(),
    payment_method: paymentMethod || 'especes',
    payment_type: 'droit_visite',
    receipt_number: receiptNumber,
    receipt_type: RECEIPT_TYPES.VISIT,
    recorded_by: recordedBy || null,
    notes: notes || 'Droit de visite',
    reference: receiptNumber
  };
  
  console.log('📦 [createVisitPayment] Données:', JSON.stringify(data, null, 2));

  const payment = await prisma.payments.create({ data });
  
  // ✅ Récupérer avec le client inclus
  const paymentWithClient = await prisma.payments.findUnique({
    where: { id: payment.id },
    include: { clients: { select: { first_name: true, last_name: true } } }
  });
  
  return { payment: paymentWithClient, receiptUrl: null };
}

// ============================================================
// 8. STATISTIQUES DES PAIEMENTS
// ============================================================

export async function getPaymentStats() {
  try {
    const [total, totalAmount] = await Promise.all([
      prisma.payments.count(),
      prisma.payments.aggregate({ _sum: { amount: true } })
    ]);

    return {
      total,
      totalAmount: Number(totalAmount._sum.amount) || 0
    };
  } catch (error) {
    console.error("❌ [getPaymentStats] ERREUR:", error);
    throw error;
  }
}

// ============================================================
// 9. EXPORTS
// ============================================================

export default {
  listPayments,
  createManualPayment,
  createRentPayment,
  createOwnerReversal,
  createVisitPayment,
  getPaymentStats,
  RECEIPT_TYPES,
  RECEIPT_LABELS
};