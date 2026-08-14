import { database } from '../../config/database.js';
import { sendEmail } from '../notifications/notification.service.js';

export function listPayments() {
	return database.payments.findMany({ include: { tenants: true, properties: true, contracts: true }, orderBy: { payment_date: 'desc' } }).then((payments) => payments.map((payment) => ({ ...payment, receiptNumber: payment.reference || payment.id, method: payment.payment_method, paymentDate: payment.payment_date })));
}

export async function createManualPayment(payload) {
	const receiptNumber = `REC-${Date.now()}`;
	const paymentType = { RENT: 'loyer', DEPOSIT: 'caution', AGENCY_FEE: 'frais_agence', PENALTY: 'penalite', ADVANCE: 'avance', COMMISSION: 'commission' }[payload.kind] || payload.kind || 'loyer';
	const payment = await database.$transaction(async (transaction) => {
		const payment = await transaction.payments.create({
			data: {
				contract_id: payload.contractId,
				tenant_id: payload.tenantId,
				property_id: payload.propertyId,
				owner_id: payload.ownerId,
				amount: payload.amount,
				payment_date: payload.paymentDate ? new Date(payload.paymentDate) : new Date(),
				payment_method: { CASH: 'especes', BANK_TRANSFER: 'virement', CHECK: 'cheque', MOBILE_MONEY: 'mobile_money' }[payload.method] || payload.method,
				reference: payload.reference || receiptNumber,
				payment_type: paymentType,
				recorded_by: payload.recordedBy
			}
		});

		await transaction.accounting_entries.createMany({
			data: [
				{ entry_date: payment.payment_date, account_number: payload.method === 'CASH' || payload.method === 'especes' ? '571' : '521', description: `Encaissement ${receiptNumber}`, debit_amount: payload.amount, source_id: payment.id, source_type: 'payment' },
				{ entry_date: payment.payment_date, account_number: paymentType === 'loyer' ? '706' : '707', description: `Produit ${receiptNumber}`, credit_amount: payload.amount, source_id: payment.id, source_type: 'payment' }
			]
		});

		return transaction.payments.findUnique({ where: { id: payment.id }, include: { tenants: true } });
	});

	const recipient = payment.tenants?.email;
	if (recipient) {
		try {
			await sendEmail({
				to: recipient,
				subject: `Recu de paiement ${receiptNumber}`,
				text: `Bonjour, votre paiement de ${payment.amount} FCFA a ete enregistre. Recu: ${receiptNumber}.`,
				html: `<p>Bonjour,</p><p>Votre paiement de <strong>${payment.amount} FCFA</strong> a ete enregistre.</p><p>Recu: <strong>${receiptNumber}</strong></p>`
			});
		} catch (error) {
			console.error(`Echec de l'envoi du recu ${receiptNumber}: ${error.message}`);
		}
	}

	return payment;
}
