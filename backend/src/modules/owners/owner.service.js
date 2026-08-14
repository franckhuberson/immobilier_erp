import { database } from '../../config/database.js';
import { uppercaseName } from '../../utils/text.js';

export async function listOwners() {
	const owners = await database.owners.findMany({ orderBy: { created_at: 'desc' } });
	return owners.map((owner) => ({ ...owner, fullName: `${owner.first_name} ${owner.last_name}`, photoUrl: owner.id_card_photo_url || null, documentFrontUrl: owner.id_card_front_url || null, documentBackUrl: owner.id_card_back_url || null }));
}

export function createOwner(payload) {
	const [firstName, ...lastNames] = String(payload.fullName || '').trim().split(/\s+/);
	return database.owners.create({ data: { first_name: uppercaseName(firstName), last_name: uppercaseName(lastNames.join(' ') || firstName), phone: payload.phone, email: payload.email, address: payload.address, id_card_number: payload.documentNumber, id_card_photo_url: payload.photoUrl, id_document_type: payload.documentType, id_card_front_url: payload.frontUrl, id_card_back_url: payload.backUrl } });
}
