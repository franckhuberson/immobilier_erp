import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function TenantDetailPage({ onResult, onNavigate, page }) {
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // ✅ États pour la libération du logement
  const [showReleaseConfirm, setShowReleaseConfirm] = useState(false);
  const [releasing, setReleasing] = useState(false);

  const id = page?.split('/')[1] || window.location.pathname.split('/').pop();

  useEffect(() => {
    async function loadTenant() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/tenants/${id}`);
        const tenantData = response.data?.data || response.data;
        setTenant(tenantData);
      } catch (error) {
        console.error("❌ [loadTenant] ERREUR:", error);
        setError(error.response?.data?.error || 'Impossible de charger les détails du locataire');
        if (onResult) onResult(error.response?.data?.error || 'Locataire introuvable');
      } finally {
        setLoading(false);
      }
    }
    
    if (id && id !== 'tenants' && id !== 'undefined') {
      loadTenant();
    } else {
      setError('ID du locataire invalide');
      setLoading(false);
    }
  }, [id]);

  // ✅ FONCTION DE LIBÉRATION DU LOGEMENT
  async function handleReleaseTenant() {
    if (!tenant) return;
    setReleasing(true);
    try {
      console.log('Libération du logement pour:', tenant.id);
      
      // 1. Mettre à jour le statut du locataire
      await api.patch(`/tenants/${tenant.id}/state`, {
        status: 'inactif'
      });
      
      // 2. Rendre le bien disponible
      const propertyId = tenant.current_property_id || tenant.currentProperty?.id;
      if (propertyId) {
        await api.patch(`/properties/${propertyId}/state`, {
          status: 'disponible',
          objective: 'loue'
        });
      }
      
      onResult('Logement libéré avec succès', 'success');
      setShowReleaseConfirm(false);
      
      // Recharger le locataire
      const response = await api.get(`/tenants/${id}`);
      const tenantData = response.data?.data || response.data;
      setTenant(tenantData);
    } catch (error) {
      console.error('❌ [handleReleaseTenant] ERREUR:', error);
      onResult(error.response?.data?.error || 'Impossible de libérer le logement');
      setShowReleaseConfirm(false);
    } finally {
      setReleasing(false);
    }
  }

  const formatAmount = (amount) => {
    if (!amount) return '—';
    return `${Number(amount).toLocaleString('fr-FR')} F CFA`;
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('fr-FR');
  };

  const getStatusLabel = (status) => {
    const labels = {
      'prospect': 'Prospect', 'en_visite': 'En visite', 'en_negociation': 'En négociation',
      'client': 'Client', 'inactif': 'Inactif', 'active': 'Actif', 'signed': 'Signé',
      'draft': 'Brouillon', 'expired': 'Expiré', 'terminated': 'Résilié'
    };
    return labels[status] || status || '—';
  };

  const getContractTypeLabel = (type) => {
    const labels = {
      'bail': 'Bail de location', 'mandat_gestion': 'Mandat de gestion',
      'vente': 'Contrat de vente', 'construction': 'Contrat de construction',
      'apport_affaires': "Apport d'affaires"
    };
    return labels[type] || type || '—';
  };

  const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const backendOrigin = baseUrl.replace(/\/api\/?$/, '');
    return `${backendOrigin}${path}`;
  };

  if (loading) return <Loading text="Chargement des données..." />;
  if (error) return <Empty text={error} />;
  if (!tenant) return <Empty text="Locataire non trouvé" />;

  const totalContracts = tenant.contracts?.length || 0;
  const activeContracts = tenant.contracts?.filter(c => c.status === 'active' || c.status === 'signed').length || 0;
  const totalPayments = tenant.payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;
  
  // ✅ Vérifier si le locataire peut être libéré (a un bien et n'est pas déjà inactif)
  const canRelease = !!tenant.current_property_id && tenant.status !== 'inactif' && tenant.status !== 'terminated';

  return (
    <section className="tenant-detail-page">
      <div className="detail-header">
        <div className="detail-nav">
          <button className="back-button" onClick={() => onNavigate && onNavigate('tenants')}>
            ← Retour à la liste
          </button>
          {/* ✅ BOUTON LIBÉRER */}
          {canRelease && (
            <button 
              onClick={() => setShowReleaseConfirm(true)}
              style={{
                background: '#fef3c7',
                border: '1px solid #f0c36d',
                borderRadius: '6px',
                padding: '10px 20px',
                cursor: 'pointer',
                fontSize: '13px',
                whiteSpace: 'nowrap',
                color: '#92400e',
                fontWeight: '600'
              }}
            >
              Libérer le logement
            </button>
          )}
        </div>
        
        <div className="tenant-header-info">
          <div className="tenant-avatar">
            {tenant.id_card_photo_url ? (
              <img src={getImageUrl(tenant.id_card_photo_url)} alt={`${tenant.first_name} ${tenant.last_name}`}
                onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = `<span class="avatar-placeholder">${tenant.first_name?.[0]}${tenant.last_name?.[0]}</span>`; }} />
            ) : (
              <span className="avatar-placeholder">{tenant.first_name?.[0]}{tenant.last_name?.[0]}</span>
            )}
          </div>
          <div className="tenant-info">
            <h1>{tenant.fullName || `${tenant.first_name} ${tenant.last_name}`}</h1>
            <p className="muted">Téléphone : {tenant.phone || '—'}</p>
            {tenant.email && <p className="muted">E-mail : {tenant.email}</p>}
            {tenant.guarantor_name && (
              <p className="muted">Garant : {tenant.guarantor_name} {tenant.guarantor_phone && `(Téléphone : ${tenant.guarantor_phone})`}</p>
            )}
            <div className="badges">
              <span className={`status-badge ${tenant.status || 'prospect'}`}>
                {getStatusLabel(tenant.status)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="detail-metrics">
        <div className="metric-card">
          <span className="metric-label">Contrats</span>
          <strong>{totalContracts}</strong>
          <small>au total</small>
        </div>
        <div className="metric-card green">
          <span className="metric-label">Contrats actifs</span>
          <strong>{activeContracts}</strong>
          <small>en cours</small>
        </div>
        <div className="metric-card orange">
          <span className="metric-label">Total payé</span>
          <strong>{formatAmount(totalPayments)}</strong>
          <small>cumulé</small>
        </div>
      </div>

      {/* Contrats du locataire */}
      <div className="detail-contracts">
        <h2>📄 Contrats du locataire</h2>
        {totalContracts === 0 ? (
          <Empty text="Aucun contrat enregistré pour ce locataire" />
        ) : (
          <div className="contracts-grid">
            {tenant.contracts.map((contract) => (
              <div key={contract.id} className="contract-card">
                <div className="contract-header">
                  <div>
                    <h3>{contract.reference}</h3>
                    <span className="contract-property">
                      {contract.properties?.reference || '—'}
                      {contract.properties?.address && ` · ${contract.properties.address}`}
                    </span>
                  </div>
                  <span className={`status-badge small ${contract.status}`}>
                    {getStatusLabel(contract.status)}
                  </span>
                </div>
                <div className="contract-details">
                  <span className="contract-type">{getContractTypeLabel(contract.contract_type)}</span>
                  <span className="contract-amount">{formatAmount(contract.total_amount)}</span>
                  <span className="contract-date">
                    {formatDate(contract.start_date)} → {formatDate(contract.end_date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ✅ MODAL DE CONFIRMATION */}
      {showReleaseConfirm && (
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
                <strong>{tenant.fullName || `${tenant.first_name} ${tenant.last_name}`}</strong> ?
              </p>
              <p style={{ color: '#28714e', fontSize: '12px' }}>
                Le bien sera automatiquement marqué comme <strong>disponible</strong>.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', padding: '16px 20px', borderTop: '1px solid #e5e1db' }}>
              <button onClick={() => setShowReleaseConfirm(false)} style={{ padding: '8px 16px', cursor: 'pointer', background: '#fff', border: '1px solid #d9d5ce', borderRadius: '6px' }}>Annuler</button>
              <button 
                onClick={handleReleaseTenant} 
                disabled={releasing}
                style={{ background: '#28714e', border: 'none', borderRadius: '6px', padding: '8px 16px', cursor: 'pointer', color: '#fff', fontWeight: '600' }}
              >
                {releasing ? 'Libération...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .tenant-detail-page { padding: 20px; max-width: 1200px; margin: 0 auto; }
        .detail-nav { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .back-button { background: transparent; border: none; color: #e27459; font-weight: 600; cursor: pointer; padding: 8px 0; }
        .tenant-header-info { display: flex; align-items: center; gap: 24px; margin-bottom: 20px; }
        .tenant-avatar { width: 80px; height: 80px; border-radius: 50%; overflow: hidden; background: #173b56; display: flex; align-items: center; justify-content: center; }
        .avatar-placeholder { color: #fff; font-size: 28px; font-weight: 700; }
        .tenant-info h1 { margin: 0 0 6px 0; }
        .tenant-info .muted { margin: 2px 0; color: #78838a; }
        .status-badge { border-radius: 12px; display: inline-block; font-size: 10px; font-weight: 700; padding: 4px 12px; }
        .status-badge.prospect { background: #edf1f2; color: #52656b; }
        .status-badge.active, .status-badge.signed, .status-badge.client { background: #e8f5ed; color: #28714e; }
        .status-badge.inactif, .status-badge.expired, .status-badge.terminated { background: #fff0ed; color: #a44231; }
        .detail-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 28px; }
        .metric-card { background: #fff; border: 1px solid #e5e1db; border-radius: 7px; padding: 16px 18px; }
        .metric-card.green { border-top: 3px solid #63a17c; }
        .metric-card.orange { border-top: 3px solid #e27459; }
        .metric-card .metric-label { color: #738087; font-size: 11px; font-weight: 700; text-transform: uppercase; }
        .metric-card strong { display: block; font-size: 25px; margin: 8px 0 4px; }
        .metric-card small { color: #9aa3a7; font-size: 11px; }
        .detail-contracts h2 { margin: 24px 0 16px 0; }
        .contracts-grid { display: grid; gap: 16px; }
        .contract-card { background: #fff; border: 1px solid #e5e1db; border-radius: 7px; padding: 16px 18px; }
        .contract-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
        .contract-header h3 { margin: 0 0 4px 0; font-size: 16px; }
        .contract-property { color: #78838a; font-size: 13px; }
        .contract-details { display: flex; flex-wrap: wrap; gap: 16px; font-size: 13px; color: #59666b; }
        @media (max-width: 720px) {
          .tenant-header-info { flex-direction: column; align-items: flex-start; }
          .detail-metrics { grid-template-columns: 1fr; }
          .detail-nav { flex-direction: column; gap: 10px; }
        }
      `}</style>
    </section>
  );
}