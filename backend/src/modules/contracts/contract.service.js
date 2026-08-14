import { database } from '../../config/database.js';

export async function listContracts() {
	const contracts = await database.contracts.findMany({ include: { properties: true, owners: true, tenants: true, clients: true }, orderBy: { created_at: 'desc' } });
	return contracts.map((contract) => ({ ...contract, title: contract.reference, type: contract.contract_type }));
}

export function createContract(payload) {
	const contractType = { MANAGEMENT_MANDATE: 'mandat_gestion', LEASE: 'bail', SALE: 'vente', CONSTRUCTION: 'construction', INTRODUCER: 'apport_affaires', OTHER: 'autre' }[payload.type] || payload.type;
	return database.contracts.create({
		data: {
			reference: payload.reference || `CTR-${Date.now()}`,
			contract_type: contractType,
			status: payload.status || 'draft',
			document_url: payload.fileUrl,
			start_date: payload.startDate ? new Date(payload.startDate) : new Date(),
			end_date: payload.endDate ? new Date(payload.endDate) : undefined,
			total_amount: payload.totalAmount,
			commission_amount: payload.commissionAmount,
			agent_commission: payload.agentCommission,
			property_id: payload.propertyId,
			owner_id: payload.ownerId,
			tenant_id: payload.tenantId,
			client_id: payload.clientId
		}
	});
}
