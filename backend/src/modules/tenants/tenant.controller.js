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
import prisma from '../../config/database.js';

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

// ✅ Mettre à jour le statut d'un locataire (libération du logement)
export async function patchTenantState(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    console.log('🔄 [patchTenantState] Locataire:', id, '→', status);
    
    // Valider le statut
    const validStatuses = ['active', 'inactif', 'signed', 'expired', 'terminated', 'prospect'];
    if (!validStatuses.includes(status)) {
      return errorResponse(res, 'Statut invalide', 400);
    }
    
    // Vérifier que le locataire existe avec ses contrats
    const existingTenant = await prisma.tenants.findUnique({
      where: { id },
      include: { 
        contracts: {
          where: { status: { in: ['active', 'signed', 'draft'] } }
        }
      }
    });
    
    if (!existingTenant) {
      return errorResponse(res, 'Locataire non trouvé', 404);
    }
    
    if (status === 'inactif') {
      const propertyId = existingTenant.current_property_id;
      const activeContractsCount = existingTenant.contracts?.length || 0;
      
      // ✅ 1. Mettre à jour le locataire
      const tenant = await prisma.tenants.update({
        where: { id },
        data: { 
          status,
          current_property_id: null
        }
      });
      
      // ✅ 2. Résilier les contrats actifs du locataire
      if (activeContractsCount > 0) {
        await prisma.contracts.updateMany({
          where: {
            tenant_id: id,
            status: { in: ['active', 'signed', 'draft'] }
          },
          data: { 
            status: 'terminated',
            end_date: new Date(),
            updated_at: new Date()
          }
        });
        console.log(`✅ [patchTenantState] ${activeContractsCount} contrat(s) résilié(s)`);
      }
      
      // ✅ 3. Rendre le bien disponible
      if (propertyId) {
        await prisma.properties.update({
          where: { id: propertyId },
          data: { 
            status: 'disponible',
            objective: 'loue'
          }
        });
        console.log('✅ [patchTenantState] Bien rendu disponible:', propertyId);
      }
      
      return successResponse(res, { 
        tenant, 
        terminatedContracts: activeContractsCount,
        propertyReleased: !!propertyId
      });
    }
    
    // Sinon, juste mettre à jour le statut
    const tenant = await prisma.tenants.update({
      where: { id },
      data: { status }
    });
    
    console.log('✅ [patchTenantState] Statut mis à jour');
    return successResponse(res, tenant);
  } catch (error) {
    console.error('❌ [patchTenantState] Erreur:', error);
    next(error);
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