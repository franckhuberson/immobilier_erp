import { database } from '../../config/database.js';
import { uppercaseName } from '../../utils/text.js';

export async function listClients() {
	const clients = await database.clients.findMany({ orderBy: { created_at: 'desc' } });
	return clients.map((client) => ({ ...client, fullName: `${client.first_name} ${client.last_name}`, photoUrl: client.photo_url || null, documentNumber: client.id_card_number || null, documentFrontUrl: client.id_card_front_url || null, documentBackUrl: client.id_card_back_url || null }));
}

export function createClient(payload) {
	const [firstName, ...lastNames] = String(payload.fullName || '').trim().split(/\s+/);
	return database.clients.create({ data: { first_name: uppercaseName(firstName), last_name: uppercaseName(lastNames.join(' ') || firstName), phone: payload.phone, email: payload.email, profession: payload.profession, id_card_number: payload.documentNumber, photo_url: payload.photoUrl, id_document_type: payload.documentType, id_card_front_url: payload.frontUrl, id_card_back_url: payload.backUrl } });
}
