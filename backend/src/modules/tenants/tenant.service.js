import prisma from '../../config/database.js';
import { uppercaseName } from '../../utils/text.js';

export async function listTenants() {
  try {
    const tenants = await prisma.tenants.findMany({
      include: {
        users: {
          select: {
            first_name: true,
            last_name: true,
            email: true
          }
        },
        contracts: {
          include: {
            properties: {
              include: {
                owners: {
                  select: {
                    first_name: true,
                    last_name: true
                  }
                },
                property_units: true
              }
            }
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    return tenants.map((tenant) => {
      // Ne considérer que les contrats encore actifs pour le bien occupé
      const activeContract = tenant.contracts?.find((c) => ['active', 'signed', 'draft'].includes(c.status));
      return {
        ...tenant,
        fullName: `${tenant.first_name} ${tenant.last_name}`,
        currentProperty: activeContract?.properties || null,
        propertyOwner: activeContract?.properties?.owners || null,
        propertyUnits: activeContract?.properties?.property_units || []
      };
    });
  } catch (error) {
    console.error("❌ [listTenants] ERREUR:", error);
    throw error;
  }
}

export async function getTenantById(id) {
  try {
    const tenant = await prisma.tenants.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            first_name: true,
            last_name: true,
            email: true
          }
        },
        contracts: {
          include: {
            properties: {
              include: {
                owners: {
                  select: {
                    first_name: true,
                    last_name: true,
                    phone: true,
                    email: true
                  }
                },
                property_units: true
              }
            },
            payments: {
              orderBy: { payment_date: 'desc' }
            }
          }
        },
        payments: {
          orderBy: { payment_date: 'desc' },
          take: 10
        },
        reminders: {
          orderBy: { sent_at: 'desc' },
          take: 5
        }
      }
    });

    if (!tenant) {
      throw new Error('Locataire non trouvé');
    }

    return {
      ...tenant,
      fullName: `${tenant.first_name} ${tenant.last_name}`
    };
  } catch (error) {
    console.error("❌ [getTenantById] ERREUR:", error);
    throw error;
  }
}

export async function createTenant(payload) {
  try {
    const tenant = await prisma.tenants.create({
      data: {
        first_name: uppercaseName(payload.firstName || payload.first_name),
        last_name: uppercaseName(payload.lastName || payload.last_name),
        phone: payload.phone,
        email: payload.email,
        id_card_number: payload.documentNumber || payload.id_card_number,
        id_card_photo_url: payload.photoUrl || payload.id_card_photo_url,
        guarantor_name: payload.guarantorName || payload.guarantor_name,
        guarantor_phone: payload.guarantorPhone || payload.guarantor_phone,
        current_property_id: payload.currentPropertyId || payload.current_property_id,
        notes: payload.notes,
        created_by: payload.createdBy || payload.created_by || null
      }
    });

    console.log("✅ [createTenant] Locataire créé:", tenant.first_name, tenant.last_name);
    return tenant;
  } catch (error) {
    console.error("❌ [createTenant] ERREUR:", error);
    throw error;
  }
}

export async function updateTenant(id, payload) {
  try {
    const tenant = await prisma.tenants.update({
      where: { id },
      data: {
        first_name: uppercaseName(payload.firstName || payload.first_name),
        last_name: uppercaseName(payload.lastName || payload.last_name),
        phone: payload.phone,
        email: payload.email,
        id_card_number: payload.documentNumber || payload.id_card_number,
        id_card_photo_url: payload.photoUrl || payload.id_card_photo_url,
        guarantor_name: payload.guarantorName || payload.guarantor_name,
        guarantor_phone: payload.guarantorPhone || payload.guarantor_phone,
        current_property_id: payload.currentPropertyId || payload.current_property_id,
        notes: payload.notes,
        updated_at: new Date()
      }
    });

    console.log("✅ [updateTenant] Locataire mis à jour:", tenant.first_name, tenant.last_name);
    return tenant;
  } catch (error) {
    console.error("❌ [updateTenant] ERREUR:", error);
    throw error;
  }
}

export async function deleteTenant(id) {
  try {
    const tenant = await prisma.tenants.delete({
      where: { id }
    });
    console.log("✅ [deleteTenant] Locataire supprimé:", tenant.first_name, tenant.last_name);
    return { success: true, message: 'Locataire supprimé avec succès' };
  } catch (error) {
    console.error("❌ [deleteTenant] ERREUR:", error);
    throw error;
  }
}

export async function getTenantStats() {
  try {
    const [total, active, withContracts] = await Promise.all([
      prisma.tenants.count(),
      prisma.tenants.count({
        where: {
          contracts: {
            some: {
              status: { in: ['active', 'signed'] }
            }
          }
        }
      }),
      prisma.tenants.count({
        where: {
          contracts: {
            some: {}
          }
        }
      })
    ]);

    return {
      total,
      active,
      withContracts
    };
  } catch (error) {
    console.error("❌ [getTenantStats] ERREUR:", error);
    throw error;
  }
}