import prisma from '../../config/database.js';
import { uppercaseName } from '../../utils/text.js';

export async function listOwners() {
	const owners = await prisma.owners.findMany({ 
		orderBy: { created_at: 'desc' } 
	});
	return owners.map((owner) => ({ 
		...owner, 
		fullName: `${owner.first_name} ${owner.last_name}`, 
		photoUrl: owner.id_card_photo_url || null, 
		documentFrontUrl: owner.id_card_front_url || null, 
		documentBackUrl: owner.id_card_back_url || null 
	}));
}

export function createOwner(payload) {
	const [firstName, ...lastNames] = String(payload.fullName || '').trim().split(/\s+/);
	return prisma.owners.create({ 
		data: { 
			first_name: uppercaseName(firstName), 
			last_name: uppercaseName(lastNames.join(' ') || firstName), 
			phone: payload.phone, 
			email: payload.email, 
			address: payload.address, 
			id_card_number: payload.documentNumber, 
			id_card_photo_url: payload.photoUrl, 
			id_document_type: payload.documentType, 
			id_card_front_url: payload.frontUrl, 
			id_card_back_url: payload.backUrl 
		} 
	});
}

export async function getOwnerWithRelations(id) {
	console.log("🔍 [getOwnerWithRelations] Recherche du propriétaire ID:", id);
	
	try {
		const owner = await prisma.owners.findUnique({
			where: { id },
			include: {
				properties: {
					include: {
						contracts: {
							include: {
								tenants: {
									select: {
										id: true,
										first_name: true,
										last_name: true,
										phone: true,
										email: true
									}
								},
								clients: {
									select: {
										id: true,
										first_name: true,
										last_name: true,
										phone: true,
										email: true
									}
								}
							}
						},
						// ✅ CORRECTION : utiliser "property_units" au lieu de "compositions"
						property_units: {
							select: {
								id: true,
								composition: true,
								quantity: true,
								unit_number: true,
								unit_amount: true,
								available_quantity: true
							}
						}
					}
				},
				users: {
					select: {
						first_name: true,
						last_name: true,
						email: true
					}
				}
			}
		});

		if (!owner) {
			throw new Error('Propriétaire non trouvé');
		}

		console.log("✅ [getOwnerWithRelations] Propriétaire trouvé:", owner.first_name, owner.last_name);
		console.log("✅ [getOwnerWithRelations] Nombre de biens:", owner.properties?.length || 0);
		
		// Organiser les données pour le frontend
		const properties = (owner.properties || []).map(property => ({
			...property,
			contracts: (property.contracts || []).map(contract => ({
				...contract,
				clientName: contract.clients ? `${contract.clients.first_name} ${contract.clients.last_name}` : null,
				clientPhone: contract.clients?.phone || null,
				clientEmail: contract.clients?.email || null,
				tenantName: contract.tenants ? `${contract.tenants.first_name} ${contract.tenants.last_name}` : null,
				tenantPhone: contract.tenants?.phone || null,
				tenantEmail: contract.tenants?.email || null
			})),
			compositions: property.property_units || [] // ✅ Garder "compositions" pour le frontend
		}));

		return {
			...owner,
			fullName: `${owner.first_name} ${owner.last_name}`,
			properties
		};
	} catch (error) {
		console.error("❌ [getOwnerWithRelations] ERREUR:", error);
		throw error;
	}
}

export function updateOwner(id, payload) {
	const [firstName, ...lastNames] = String(payload.fullName || '').trim().split(/\s+/);
	return prisma.owners.update({
		where: { id },
		data: {
			first_name: uppercaseName(firstName),
			last_name: uppercaseName(lastNames.join(' ') || firstName),
			phone: payload.phone,
			email: payload.email,
			address: payload.address,
			id_card_number: payload.documentNumber,
			id_card_photo_url: payload.photoUrl,
			id_document_type: payload.documentType,
			id_card_front_url: payload.frontUrl,
			id_card_back_url: payload.backUrl,
			is_active: payload.is_active !== undefined ? payload.is_active : undefined
		}
	});
}

export function deleteOwner(id) {
	return prisma.owners.delete({
		where: { id }
	});
}