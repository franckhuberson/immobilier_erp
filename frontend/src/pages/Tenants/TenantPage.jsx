import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function TenantPage({ onResult, onNavigate }) {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const [showReleaseConfirm, setShowReleaseConfirm] = useState(false);
  const [tenantToRelease, setTenantToRelease] = useState(null);
  const [releasing, setReleasing] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const response = await api.get('/tenants');
      let data = response.data;
      if (data && data.success) data = data.data;
      if (!Array.isArray(data)) data = [];
      
      // ✅ Dédupliquer par ID
      const unique = [];
      const seen = new Set();
      data.forEach((t) => {
        if (!seen.has(t.id)) {
          seen.add(t.id);
          unique.push(t);
        }
      });
      
      setTenants(unique);
    } catch (error) {
      console.error("❌ [TenantPage] ERREUR:", error);
      onResult(error.response?.data?.error || 'Impossible de charger les locataires');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleReleaseTenant() {
    if (!tenantToRelease) return;
    setReleasing(tenantToRelease.id);
    try {
      console.log('Libération du logement pour:', tenantToRelease.id);
      
      // 1. Mettre à jour le statut du locataire
      await api.patch(`/tenants/${tenantToRelease.id}/state`, {
        status: 'inactif'
      });
      
      // 2. Rendre le bien disponible
      const propertyId = tenantToRelease.current_property_id || tenantToRelease.currentProperty?.id || tenantToRelease.property_id;
      if (propertyId) {
        await api.patch(`/properties/${propertyId}/state`, {
          status: 'disponible',
          objective: 'loue'
        });
      }
      
      onResult('Logement libéré avec succès', 'success');
      setShowReleaseConfirm(false);
      setTenantToRelease(null);
      load();
    } catch (error) {
      console.error('❌ [handleReleaseTenant] ERREUR:', error);
      onResult(error.response?.data?.error || 'Impossible de libérer le logement');
      setShowReleaseConfirm(false);
      setTenantToRelease(null);
      load();
    } finally {
      setReleasing(null);
    }
  }

  function handleRowClick(tenant) {
    if (onNavigate && tenant.id) {
      onNavigate(`tenants/${tenant.id}`);
    }
  }

  // ✅ Vérifier si le locataire a un bien associé
  function hasProperty(tenant) {
    return !!(
      tenant.current_property_id || 
      tenant.currentProperty?.id || 
      tenant.property_id ||
      tenant.currentProperty?.address ||
      tenant.property?.address
    );
  }

  const visible = filter === 'all' 
    ? tenants 
    : tenants.filter((t) => {
        if (filter === 'actif') return t.status === 'actif' || t.status === 'active' || t.status === 'signed';
        if (filter === 'inactif') return t.status === 'inactif' || t.status === 'inactive' || t.status === 'expired' || t.status === 'terminated';
        return true;
      });

  if (loading) return <Loading />;

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">GESTION LOCATIVE</p>
          <h2>Locataires</h2>
          <p className="muted">Les clients liés à un bien en location apparaissent ici automatiquement.</p>
        </div>
        <div className="section-actions">
          <select 
            className="status-filter" 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">Tous les locataires</option>
            <option value="actif">Actifs</option>
            <option value="inactif">Inactifs</option>
          </select>
        </div>
      </div>

      <div className="table-panel">
        {visible.length === 0 ? (
          <Empty text="Aucun locataire enregistré." />
        ) : (
          <div className="table-scroll">
            <table className="tenants-table">
              <thead>
                <tr>
                  <th>Nom complet</th>
                  <th>Téléphone</th>
                  <th>Email</th>
                  <th>Garant</th>
                  <th>Bien</th>
                  <th>Statut</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((tenant) => {
                  // ✅ Afficher le bouton Libérer si le locataire a un bien
                  const showReleaseBtn = hasProperty(tenant);
                  
                  // ✅ Déterminer le statut affiché (actif/inactif uniquement)
                  const isActive = tenant.status === 'actif' || tenant.status === 'active' || tenant.status === 'signed';
                  const displayStatus = isActive ? 'actif' : 'inactif';
                  const statusLabel = isActive ? 'Actif' : 'Inactif';
                  
                  return (
                    <tr 
                      key={tenant.id} 
                      className="clickable-row"
                      style={{ cursor: 'pointer' }}
                    >
                      <td onClick={() => handleRowClick(tenant)}>
                        <strong>{tenant.fullName || `${tenant.first_name || ''} ${tenant.last_name || ''}`.trim() || '—'}</strong>
                      </td>
                      <td onClick={() => handleRowClick(tenant)}>{tenant.phone || '—'}</td>
                      <td onClick={() => handleRowClick(tenant)}>{tenant.email || '—'}</td>
                      <td onClick={() => handleRowClick(tenant)}>{tenant.guarantor_name || '—'}</td>
                      <td onClick={() => handleRowClick(tenant)}>
                        {tenant.currentProperty?.address || tenant.property?.address || '—'}
                      </td>
                      <td onClick={() => handleRowClick(tenant)}>
                        <span className={`tenant-status ${displayStatus}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td>
                        {/* ✅ BOUTON LIBÉRER - visible si le locataire a un bien ET est actif */}
                        {showReleaseBtn && isActive && (
                          <button 
                            onClick={(e) => { 
                              e.stopPropagation();
                              setTenantToRelease(tenant); 
                              setShowReleaseConfirm(true); 
                            }}
                            style={{
                              background: '#fef3c7',
                              border: '1px solid #f0c36d',
                              borderRadius: '4px',
                              padding: '6px 10px',
                              cursor: 'pointer',
                              fontSize: '11px',
                              whiteSpace: 'nowrap',
                              color: '#92400e',
                              fontWeight: '600'
                            }}
                          >
                            Libérer
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ✅ MODAL */}
      {showReleaseConfirm && tenantToRelease && (
        <div 
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}
          onClick={() => setShowReleaseConfirm(false)}
        >
          <div style={{ background: '#fff', borderRadius: '8px', width: '90%', maxWidth: '450px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e5e1db' }}>
              <h3 style={{ margin: 0, color: '#92400e' }}>Confirmer la libération</h3>
              <button onClick={() => setShowReleaseConfirm(false)} className="modal-close">Fermer</button>
            </div>
            <div style={{ padding: '20px' }}>
              <p>
                Confirmer la libération du logement pour{' '}
                <strong>{tenantToRelease.fullName || `${tenantToRelease.first_name || ''} ${tenantToRelease.last_name || ''}`.trim()}</strong> ?
              </p>
              <p style={{ color: '#28714e', fontSize: '12px' }}>
                Le bien sera automatiquement marqué comme <strong>disponible</strong>.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', padding: '16px 20px', borderTop: '1px solid #e5e1db' }}>
              <button onClick={() => setShowReleaseConfirm(false)} style={{ padding: '8px 16px', cursor: 'pointer', background: '#fff', border: '1px solid #d9d5ce', borderRadius: '6px' }}>Annuler</button>
              <button 
                onClick={handleReleaseTenant} 
                disabled={releasing === tenantToRelease.id}
                style={{ background: '#28714e', border: 'none', borderRadius: '6px', padding: '8px 16px', cursor: 'pointer', color: '#fff', fontWeight: '600' }}
              >
                {releasing === tenantToRelease.id ? 'Libération...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .tenants-table { width: 100%; border-collapse: collapse; }
        .tenants-table th { text-align: left; padding: 12px 14px; border-bottom: 2px solid #e5e1db; color: #899398; font-size: 10px; text-transform: uppercase; font-weight: 700; }
        .tenants-table td { padding: 12px 14px; border-bottom: 1px solid #f0ede8; font-size: 13px; }
        .clickable-row:hover td { background: #f5f3ef; cursor: pointer; }
        .tenant-status { border-radius: 12px; display: inline-block; font-size: 10px; font-weight: 700; padding: 2px 10px; }
        .tenant-status.actif { background: #e8f5ed; color: #28714e; }
        .tenant-status.inactif { background: #fff0ed; color: #a44231; }
      `}</style>
    </section>
  );
}