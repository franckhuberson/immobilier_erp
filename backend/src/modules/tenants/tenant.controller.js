import { successResponse } from '../../utils/response.js';
import { createTenant, listTenants } from './tenant.service.js';

export async function getTenants(_req, res, next) {
	try { return successResponse(res, await listTenants()); } catch (error) { next(error); }
}

export async function postTenant(req, res, next) {
	try { return successResponse(res, await createTenant(req.body), 201); } catch (error) { next(error); }
}
