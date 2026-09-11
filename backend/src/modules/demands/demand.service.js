import prisma from '../../config/database.js';

export function listDemands() {
  return prisma.demands.findMany({ include: { clients: true, users: { select: { first_name: true, last_name: true } } }, orderBy: { created_at: 'desc' } });
}

export function createDemand(payload) {
  return prisma.demands.create({
    data: {
      client_id: payload.clientId || undefined,
      created_by: payload.createdBy,
      demand_type: payload.demandType,
      description: payload.description,
      amount: payload.amount || undefined,
      status: 'non_traite'
    }
  });
}





