import { database } from '../../config/database.js';

export async function listTenants() {
	const tenants = await database.tenants.findMany({ orderBy: { created_at: 'desc' } });
	return tenants.map((tenant) => ({ ...tenant, fullName: `${tenant.first_name} ${tenant.last_name}` }));
}

export function createTenant(payload) {
	const [firstName, ...lastNames] = String(payload.fullName || '').trim().split(/\s+/);
	return database.tenants.create({ data: { first_name: firstName, last_name: lastNames.join(' ') || firstName, phone: payload.phone, email: payload.email } });
}
