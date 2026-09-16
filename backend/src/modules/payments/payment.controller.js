import { successResponse, errorResponse } from '../../utils/response.js';
import paymentService from './payment.service.js';
import {
  listRentSchedules,
  processRentSchedules,
  getRentDashboard,
  sendManualOverdueReminder,
  getAdvanceEndingTenants,
  sendAdvanceEndingReminder
} from './rentSchedule.service.js';
import { generatePDF } from '../../utils/pdfGenerator.js';

// ✅ Récupérer tous les paiements
export async function getPayments(req, res, next) {
  try {
    const payments = await paymentService.listPayments();
    return successResponse(res, payments);
  } catch (error) {
    console.error('❌ getPayments:', error);
    return errorResponse(res, error.message, 500);
  }
}

// ✅ Créer un paiement manuel
export async function createManualPayment(req, res, next) {
  try {
    const payload = req.body;
    
    console.log('🔍 Body complet pour manual:', JSON.stringify(payload, null, 2));
    
    const normalizedPayload = {
      contractId: payload.contractId || payload.contract_id || null,
      tenantId: payload.tenantId || payload.tenant_id || null,
      clientId: payload.clientId || payload.client_id || null,  // ✅ AJOUTÉ
      propertyId: payload.propertyId || payload.property_id || null,
      ownerId: payload.ownerId || payload.owner_id || null,
      amount: payload.amount,
      paymentDate: payload.paymentDate || payload.payment_date || new Date(),
      method: payload.method || payload.payment_method || 'especes',
      kind: payload.kind || payload.payment_type || payload.paymentType || 'loyer',
      reference: payload.reference || null,
      notes: payload.notes || null,
      month: Number(payload.month || new Date().getMonth() + 1),
      year: Number(payload.year || new Date().getFullYear()),
      recordedBy: req.user?.userId || null
    };
    
    console.log('✅ Payload normalisé pour manual:', JSON.stringify(normalizedPayload, null, 2));
    
    const payment = await paymentService.createManualPayment(normalizedPayload);
    return successResponse(res, payment, 201);
  } catch (error) {
    console.error('❌ createManualPayment:', error.message);
    return errorResponse(res, error.message, 400);
  }
}

// ✅ Paiement de loyer
export async function createRentPayment(req, res, next) {
  try {
    const body = req.body;
    
    console.log('🔍 Body reçu pour rent:', JSON.stringify(body));
    
    const tenantId = body.tenantId || body.tenant_id;
    
    if (!tenantId) {
      return errorResponse(res, 'tenantId est obligatoire', 400);
    }
    
    const normalizedPayload = {
      tenantId: String(tenantId),
      contractId: body.contractId || body.contract_id || null,  // ✅ AJOUTÉ
      propertyId: body.propertyId || body.property_id || null,
      propertyUnitId: body.propertyUnitId || body.property_unit_id || null,
      amount: body.amount,
      month: Number(body.month || new Date().getMonth() + 1),
      year: Number(body.year || new Date().getFullYear()),
      paymentDate: body.paymentDate || body.payment_date || new Date(),
      paymentMethod: body.paymentMethod || body.payment_method || 'mobile_money',
      notes: body.notes || null,
      recordedBy: req.user?.userId || null
    };
    
    console.log('✅ Payload normalisé pour rent:', JSON.stringify(normalizedPayload));
    
    const result = await paymentService.createRentPayment(normalizedPayload);
    return successResponse(res, result, 201);
  } catch (error) {
    console.error('❌ createRentPayment:', error.message);
    return errorResponse(res, error.message, 400);
  }
}

// ✅ Reversement au propriétaire
export async function createOwnerReversal(req, res, next) {
  try {
    const body = req.body;
    
    console.log('🔍 Body reçu pour owner-reversal:', JSON.stringify(body));
    
    const ownerId = body.ownerId || body.owner_id;
    
    if (!ownerId) {
      return errorResponse(res, 'ownerId est obligatoire', 400);
    }
    
    const normalizedPayload = {
      ownerId: String(ownerId),
      contractId: body.contractId || body.contract_id || null,  // ✅ AJOUTÉ
      propertyId: body.propertyId || body.property_id || null,
      amount: body.amount,
      month: Number(body.month || new Date().getMonth() + 1),
      year: Number(body.year || new Date().getFullYear()),
      paymentDate: body.paymentDate || body.payment_date || new Date(),
      notes: body.notes || null,
      recordedBy: req.user?.userId || null
    };
    
    console.log('✅ Payload normalisé pour owner-reversal:', JSON.stringify(normalizedPayload));
    
    const result = await paymentService.createOwnerReversal(normalizedPayload);
    return successResponse(res, result, 201);
  } catch (error) {
    console.error('❌ createOwnerReversal:', error.message);
    return errorResponse(res, error.message, 400);
  }
}

// ✅ Paiement de visite
export async function createVisitPayment(req, res, next) {
  try {
    const body = req.body;
    
    console.log('🔍 Body reçu pour visit:', JSON.stringify(body));
    
    const clientId = body.clientId || body.client_id;
    
    if (!clientId) {
      return errorResponse(res, 'clientId est obligatoire', 400);
    }
    
    const normalizedPayload = {
      clientId: String(clientId),
      propertyId: body.propertyId || body.property_id || null,
      amount: body.amount,
      paymentDate: body.paymentDate || body.payment_date || new Date(),
      paymentMethod: body.paymentMethod || body.payment_method || 'especes',
      notes: body.notes || null,
      recordedBy: req.user?.userId || null
    };
    
    console.log('✅ Payload normalisé pour visit:', JSON.stringify(normalizedPayload));
    
    const result = await paymentService.createVisitPayment(normalizedPayload);
    return successResponse(res, result, 201);
  } catch (error) {
    console.error('❌ createVisitPayment:', error.message);
    return errorResponse(res, error.message, 400);
  }
}

// ✅ Statistiques
export async function getPaymentStats(req, res, next) {
  try {
    const stats = await paymentService.getPaymentStats();
    return successResponse(res, stats);
  } catch (error) {
    console.error('❌ getPaymentStats:', error);
    return errorResponse(res, error.message, 500);
  }
}

export async function getRentSchedules(req, res, next) {
  try {
    return successResponse(res, await listRentSchedules({ contractId: req.query.contractId, status: req.query.status }));
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
}

export async function runRentScheduleProcessing(_req, res, next) {
  try {
    return successResponse(res, await processRentSchedules());
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
}

export async function getRentDashboardData(req, res, next) {
  try {
    return successResponse(res, await getRentDashboard({ contractId: req.query.contractId, status: req.query.status }));
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
}

// ✅ Locataires en retard de paiement
export async function getOverdueTenants(req, res, next) {
  try {
    const schedules = await listRentSchedules({ status: 'overdue' });
    return successResponse(res, schedules);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
}

// ✅ Envoi manuel d'une relance (email + WhatsApp) avec rappel de la pénalité de 10 %
export async function remindOverdueTenant(req, res, next) {
  try {
    const result = await sendManualOverdueReminder(req.params.id);
    return successResponse(res, result);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
}

// ✅ Locataires dont l'avance sur loyer se termine ce mois-ci
export async function getAdvanceEndings(req, res, next) {
  try {
    const tenants = await getAdvanceEndingTenants();
    return successResponse(res, tenants);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
}

// ✅ Envoi manuel du rappel de fin d'avance sur loyer
export async function remindAdvanceEnding(req, res, next) {
  try {
    const result = await sendAdvanceEndingReminder(req.params.id);
    return successResponse(res, result);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
}

export async function downloadPaymentReceipt(req, res, next) {
  try {
    const payment = await paymentService.getPaymentById(req.params.id);
    const person = payment.tenants || payment.clients || payment.owners;
    const personName = `${person?.first_name || ''} ${person?.last_name || ''}`.trim() || 'Non renseigné';
    const period = payment.period_month && payment.period_year ? `${String(payment.period_month).padStart(2, '0')}/${payment.period_year}` : '—';
    const text = `REÇU D'ENCAISSEMENT SIGB-CI\n\nNuméro : ${payment.receipt_number || payment.reference || payment.id}\nDate : ${new Date(payment.payment_date).toLocaleDateString('fr-FR')}\n\nClient / locataire : ${personName}\nTéléphone : ${person?.phone || '—'}\nAdresse : ${person?.address || '—'}\n\nNature : ${payment.payment_type || 'Paiement'}\nPériode : ${period}\nContrat : ${payment.contracts?.reference || '—'}\nBien : ${payment.properties?.reference || payment.properties?.address || '—'}\nMode de paiement : ${payment.payment_method || '—'}\nMontant encaissé : ${Number(payment.amount).toLocaleString('fr-FR')} F CFA\n\nNous vous remercions pour votre confiance.\nSIGB-CI`;
    const fileName = `recu_${payment.receipt_number || payment.id}.pdf`;
    const buffer = await generatePDF(text, fileName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(buffer);
  } catch (error) {
    return errorResponse(res, error.message, 404);
  }
}