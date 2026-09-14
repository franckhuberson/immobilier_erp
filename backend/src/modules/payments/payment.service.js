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

async function validatePaymentReferences(payload) {
  if (payload.contractId) {
    const contract = await prisma.contracts.findUnique({
      where: { id: String(payload.contractId) },
      select: { id: true, tenant_id: true, owner_id: true, property_id: true }
    });
    if (!contract) throw new Error('Contrat introuvable');
    if (payload.tenantId && contract.tenant_id !== String(payload.tenantId)) {
      throw new Error('Le locataire ne correspond pas au contrat');
    }
    if (payload.ownerId && contract.owner_id !== String(payload.ownerId)) {
      throw new Error('Le propriétaire ne correspond pas au contrat');
    }
    if (payload.propertyId && contract.property_id && contract.property_id !== String(payload.propertyId)) {
      throw new Error('Le bien ne correspond pas au contrat');
    }
  }

  const references = [
    ['tenantId', 'tenants', payload.tenantId],
    ['clientId', 'clients', payload.clientId],
    ['ownerId', 'owners', payload.ownerId],
    ['propertyId', 'properties', payload.propertyId]
  ];
  for (const [label, model, id] of references) {
    if (id && !(await prisma[model].findUnique({ where: { id: String(id) }, select: { id: true } }))) {
      throw new Error(`${label} introuvable`);
    }
  }
}

function accountingDataForPayment(payment) {
  const isOwnerReversal = payment.payment_type === RECEIPT_TYPES.OWNER_REVERSAL;
  const common = {
    entry_date: payment.payment_date,
    description: `Paiement ${payment.payment_type || 'manuel'} ${payment.receipt_number || payment.id}`,
    reference: payment.receipt_number || payment.reference || payment.id,
    entry_type: 'paiement',
    source_id: payment.id,
    source_type: 'payment',
    created_by: payment.recorded_by || null
  };

  return [
    {
      ...common,
      account_number: isOwnerReversal ? '467' : '512',
      account_name: isOwnerReversal ? 'Dettes envers les propriétaires' : 'Banque et caisse',
      debit_amount: payment.amount,
      credit_amount: 0
    },
    {
      ...common,
      account_number: isOwnerReversal ? '512' : '706',
      account_name: isOwnerReversal ? 'Banque et caisse' : 'Produits des services immobiliers',
      debit_amount: 0,
      credit_amount: payment.amount
    }
  ];
}

async function createPaymentAccountingEntry(transaction, payment) {
  await transaction.accounting_entries.createMany({ data: accountingDataForPayment(payment) });
}

async function markRentSchedulePaid(transaction, payment) {
  if (payment.payment_type !== RECEIPT_TYPES.RENT || !payment.contract_id || !payment.period_month || !payment.period_year) return;

  const schedule = await transaction.payment_periods.findUnique({
    where: { contract_id_year_month: { contract_id: payment.contract_id, year: payment.period_year, month: payment.period_month } }
  });
  if (!schedule || schedule.is_paid) return;

  await transaction.payment_periods.update({
    where: { id: schedule.id },
    data: { payment_id: payment.id, is_paid: true, status: 'paid', paid_at: new Date() }
  });

  const lateFee = Number(schedule.late_fee || 0);
  if (lateFee > 0 && Number(payment.amount) >= Number(schedule.amount) + lateFee) {
    const common = {
      entry_date: payment.payment_date,
      description: `Pénalité de retard loyer ${payment.receipt_number || payment.id}`,
      reference: payment.receipt_number || payment.id,
      entry_type: 'penalite_retard',
      source_id: payment.id,
      source_type: 'payment',
      created_by: payment.recorded_by || null
    };
    await transaction.accounting_entries.createMany({ data: [
      { ...common, account_number: '512', account_name: 'Banque et caisse', debit_amount: lateFee, credit_amount: 0 },
      { ...common, account_number: '758', account_name: 'Produits divers - pénalités', debit_amount: 0, credit_amount: lateFee }
    ] });
  }
}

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

export async function getPaymentById(id) {
  const payment = await prisma.payments.findUnique({
    where: { id: String(id) },
    include: {
      tenants: { select: { first_name: true, last_name: true, phone: true, email: true, address: true } },
      clients: { select: { first_name: true, last_name: true, phone: true, email: true, address: true } },
      owners: { select: { first_name: true, last_name: true, phone: true, email: true, address: true } },
      contracts: { select: { reference: true, contract_type: true } },
      properties: { select: { reference: true, address: true } }
    }
  });
  if (!payment) throw new Error('Paiement introuvable');
  return payment;
}

// ============================================================
// 4. CREER UN PAIEMENT MANUEL
// ============================================================

export async function createManualPayment(payload) {
  await validatePaymentReferences(payload);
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
    notes: payload.notes || null,
    period_month: paymentType === RECEIPT_TYPES.RENT ? Number(payload.month) : null,
    period_year: paymentType === RECEIPT_TYPES.RENT ? Number(payload.year) : null
  };
  
  console.log('📦 [createManualPayment] Données:', JSON.stringify(data, null, 2));

  const payment = await prisma.$transaction(async (transaction) => {
    const createdPayment = await transaction.payments.create({ data });
    await createPaymentAccountingEntry(transaction, createdPayment);
    await markRentSchedulePaid(transaction, createdPayment);
    return createdPayment;
  });
  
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
  await validatePaymentReferences(payload);

  const existingPayment = await prisma.payments.findFirst({
    where: {
      tenant_id: String(tenantId),
      contract_id: contractId ? String(contractId) : null,
      payment_type: RECEIPT_TYPES.RENT,
      period_month: Number(month),
      period_year: Number(year)
    },
    select: { id: true }
  });
  if (existingPayment) throw new Error('Un loyer existe déjà pour cette période');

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

  const payment = await prisma.$transaction(async (transaction) => {
    const createdPayment = await transaction.payments.create({ data });
    await createPaymentAccountingEntry(transaction, createdPayment);
    await markRentSchedulePaid(transaction, createdPayment);
    return createdPayment;
  });
  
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
  await validatePaymentReferences(payload);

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

  const payment = await prisma.$transaction(async (transaction) => {
    const createdPayment = await transaction.payments.create({ data });
    await createPaymentAccountingEntry(transaction, createdPayment);
    return createdPayment;
  });
  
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
  await validatePaymentReferences(payload);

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

  const payment = await prisma.$transaction(async (transaction) => {
    const createdPayment = await transaction.payments.create({ data });
    await createPaymentAccountingEntry(transaction, createdPayment);
    return createdPayment;
  });
  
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
  getPaymentById,
  createManualPayment,
  createRentPayment,
  createOwnerReversal,
  createVisitPayment,
  getPaymentStats,
  RECEIPT_TYPES,
  RECEIPT_LABELS
};