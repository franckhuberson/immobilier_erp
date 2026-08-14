import { database } from '../config/database.js';

export function resourceHandlers(model, fields, orderBy = { createdAt: 'desc' }) {
  return {
    list: () => database[model].findMany({ orderBy }),
    create: (payload) => database[model].create({ data: pick(payload, fields) })
  };
}

function pick(payload, fields) {
  return Object.fromEntries(fields.filter((field) => payload[field] !== undefined).map((field) => [field, payload[field]]));
}
