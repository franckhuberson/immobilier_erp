import { database } from '../../config/database.js';
import { uppercaseName } from '../../utils/text.js';

export async function linkClientToProperty(clientId, propertyId, createdBy) {
  return database.$transaction(async (transaction) => {
    const [client, property] = await Promise.all([
      transaction.clients.findUnique({ where: { id: clientId } }),
      transaction.properties.findUnique({ where: { id: propertyId } })
    ]);
    if (!client) throw Object.assign(new Error('Client introuvable'), { statusCode: 404 });
    if (!property) throw Object.assign(new Error('Bien introuvable'), { statusCode: 404 });
    if (!['loue', 'en_vente'].includes(property.objective)) throw Object.assign(new Error('Le bien doit avoir l’objectif Loué ou En vente'), { statusCode: 400 });

    const firstName = uppercaseName(client.first_name);
    const lastName = uppercaseName(client.last_name);
    const contractType = property.objective === 'loue' ? 'bail' : 'vente';
    const reference = `CTR-${Date.now()}`;
    let partyId;

    if (property.objective === 'loue') {
      const tenant = await transaction.tenants.create({ data: { first_name: firstName, last_name: lastName, phone: client.phone, email: client.email, current_property_id: property.id, notes: `Créé depuis le client ${client.id}` } });
      partyId = tenant.id;
    } else {
      const owner = await transaction.owners.create({ data: { first_name: firstName, last_name: lastName, phone: client.phone, email: client.email, address: client.profession, notes: `Créé depuis le client ${client.id}` } });
      await transaction.properties.update({ where: { id: property.id }, data: { owner_id: owner.id } });
      partyId = owner.id;
    }

    const contract = await transaction.contracts.create({
      data: {
        reference,
        contract_type: contractType,
        property_id: property.id,
        client_id: client.id,
        tenant_id: property.objective === 'loue' ? partyId : undefined,
        owner_id: property.objective === 'en_vente' ? partyId : undefined,
        start_date: new Date(),
        status: 'active',
        created_by: createdBy
      }
    });

    await transaction.properties.update({ where: { id: property.id }, data: { status: 'non_disponible' } });
    await transaction.clients.update({ where: { id: client.id }, data: { status: 'client' } });
    return { contract, partyId, objective: property.objective };
  });
}
