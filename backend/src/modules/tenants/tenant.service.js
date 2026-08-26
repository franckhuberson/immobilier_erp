import { database } from '../../config/database.js';

export async function listTenants() {
	const tenants = await database.tenants.findMany({ orderBy: { created_at: 'desc' } });
	const propertyIds = tenants.map((tenant) => tenant.current_property_id).filter(Boolean);
	const tenantIds = tenants.map((tenant) => tenant.id);
	const properties = propertyIds.length ? await database.properties.findMany({ where: { id: { in: propertyIds } }, include: { owners: { select: { first_name: true, last_name: true } }, compositions: true } }) : [];
	const propertyById = new Map(properties.map((property) => [property.id, property]));
	const contracts = await database.contracts.findMany({ where: { tenant_id: { in: tenantIds }, composition_id: { not: null } }, orderBy: { created_at: 'desc' } });
	const contractByTenant = new Map(contracts.map((contract) => [contract.tenant_id, contract]));
	return tenants.map((tenant) => {
		const property = propertyById.get(tenant.current_property_id);
		const contract = contractByTenant.get(tenant.id);
		const selectedComposition = contract ? property?.compositions.find((item) => item.id === contract.composition_id) : null;
		return { ...tenant, fullName: `${tenant.first_name} ${tenant.last_name}`, property: property ? { reference: property.reference, name: property.name, quartier: property.address, city: property.city, status: property.status, objective: property.objective, ownerName: property.owners ? `${property.owners.first_name} ${property.owners.last_name}` : '—', selectedComposition: selectedComposition ? { label: selectedComposition.composition, quantity: contract.composition_quantity, available: selectedComposition.available_quantity } : null } : null };
	});
}

export function createTenant(payload) {
	const [firstName, ...lastNames] = String(payload.fullName || '').trim().split(/\s+/);
	return database.tenants.create({ data: { first_name: firstName, last_name: lastNames.join(' ') || firstName, phone: payload.phone, email: payload.email } });
}
