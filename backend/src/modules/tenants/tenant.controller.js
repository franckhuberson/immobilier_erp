import { successResponse, errorResponse } from '../../utils/response.js';
import { 
  listTenants, 
  getTenantById as getTenantByIdService,
  createTenant as createTenantService,
  updateTenant as updateTenantService,
  deleteTenant as deleteTenantService,
  getTenantStats as getTenantStatsService
} from './tenant.service.js';
import { z } from 'zod';

const tenantSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().email().optional(),
  documentNumber: z.string().optional(),
  guarantorName: z.string().optional(),
  guarantorPhone: z.string().optional(),
  currentPropertyId: z.string().uuid().optional(),
  notes: z.string().optional()
});

export async function getTenants(_req, res, next) {
  try { 
    return successResponse(res, await listTenants()); 
  } catch (error) { 
    next(error); 
  }
}

export async function getTenantById(req, res, next) {
  try {
    const { id } = req.params;
    console.log("🔍 [getTenantById] ID reçu:", id);
    
    const tenant = await getTenantByIdService(id);
    return successResponse(res, tenant);
  } catch (error) {
    console.error("❌ [getTenantById] ERREUR:", error);
    return errorResponse(res, error.message || 'Locataire non trouvé', 404);
  }
}

export async function postTenant(req, res, next) {
  try {
    const files = req.files || {};
    const result = tenantSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Données invalides', 
        details: result.error.flatten().fieldErrors 
      });
    }
    
    const payload = {
      ...result.data,
      photoUrl: files.photo?.[0] ? `/uploads/contacts/${files.photo[0].filename}` : undefined,
      frontUrl: files.documentFront?.[0] ? `/uploads/contacts/${files.documentFront[0].filename}` : undefined,
      backUrl: files.documentBack?.[0] ? `/uploads/contacts/${files.documentBack[0].filename}` : undefined
    };
    
    const tenant = await createTenantService(payload);
    return successResponse(res, tenant, 201);
  } catch (error) { 
    next(error); 
  }
}

export async function putTenant(req, res, next) {
  try {
    const { id } = req.params;
    const result = tenantSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Données invalides', 
        details: result.error.flatten().fieldErrors 
      });
    }
    
    const tenant = await updateTenantService(id, result.data);
    return successResponse(res, tenant);
  } catch (error) {
    console.error("❌ [putTenant] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la mise à jour', 400);
  }
}

export async function deleteTenant(req, res, next) {
  try {
    const { id } = req.params;
    await deleteTenantService(id);
    return successResponse(res, { message: 'Locataire supprimé avec succès' });
  } catch (error) {
    console.error("❌ [deleteTenant] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la suppression', 400);
  }
}

export async function getTenantStats(req, res, next) {
  try {
    const stats = await getTenantStatsService();
    return successResponse(res, stats);
  } catch (error) {
    console.error("❌ [getTenantStats] ERREUR:", error);
    return errorResponse(res, error.message || 'Erreur lors de la récupération des statistiques', 500);
  }
}