import { successResponse } from '../../utils/response.js';
import { getAccountingSummary, listAccountingEntries } from './accounting.service.js';

export async function getAccounting(_req, res, next) {
	try { return successResponse(res, { summary: await getAccountingSummary(), entries: await listAccountingEntries() }); } catch (error) { next(error); }
}





