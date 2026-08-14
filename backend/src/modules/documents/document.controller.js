import { successResponse } from '../../utils/response.js';
import { listContracts } from '../contracts/contract.service.js';

export async function getDocuments(_req, res, next) {
	try { return successResponse(res, await listContracts()); } catch (error) { next(error); }
}
