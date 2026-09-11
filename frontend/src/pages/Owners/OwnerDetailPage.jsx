import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function OwnerDetailPage({ onResult, onNavigate, page }) {
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ✅ États pour la suppression de bien
  const [showDeletePropertyConfirm, setShowDeletePropertyConfirm] = useState(false);
  const [propertyToDelete, setPropertyToDelete] = useState(null);
  const [deletingProperty, setDeletingProperty] = useState(null);

  const id = page?.split('/')[1] || window.location.pathname.split('/').pop();

  useEffect(() => {
    async function loadOwner() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/owners/${id}`);
        let ownerData = null;
        if (response.data && response.data.success) {
          ownerData = response.data.data;
        } else if (response.data && response.data.data) {
          ownerData = response.data.data;
        } else {
          ownerData = response.data;
        }
        
        if (!ownerData || !ownerData.id) {
          throw new Error('Propriétaire non trouvé');
        }
        
        setOwner(ownerData);
      } catch (error) {
        console.error("❌ [loadOwner] ERREUR:", error);
        const errorMsg = error.response?.data?.error || 'Impossible de charger les détails du propriétaire';
        setError(errorMsg);
        if (onResult) onResult(errorMsg);
      } finally {
        setLoading(false);
      }
    }
    
    if (id && id !== 'owners' && id !== 'undefined') {
      loadOwner();
    } else {
      setError('ID du propriétaire invalide');
      setLoading(false);
    }
  }, [id]);

  // ✅ FONCTION DE SUPPRESSION D'UN BIEN
  async function handleDeleteProperty() {
    if (!propertyToDelete) return;
    setDeletingProperty(propertyToDelete.id);
    try {
      console.log('Suppression du bien:', propertyToDelete.id);
      await api.delete(`/properties/${propertyToDelete.id}`);
      onResult('Bien supprimé avec succès', 'success');
      setShowDeletePropertyConfirm(false);
      setPropertyToDelete(null);
      
      // Recharger les données
      const response = await api.get(`/owners/${id}`);
      const ownerData = response.data?.data || response.data;
      setOwner(ownerData);
    } catch (error) {
      console.error('❌ Erreur suppression bien:', error);
      if (error.response?.status === 400) {
        onResult(error.response?.data?.error || 'Impossible de supprimer (contrats associés)');
      } else if (error.response?.status === 404) {
        onResult('Bien introuvable');
      } else {
        onResult(error.response?.data?.error || 'Impossible de supprimer le bien');
      }
      setShowDeletePropertyConfirm(false);
      setPropertyToDelete(null);
    } finally {
      setDeletingProperty(null);
    }
  }

  const formatAmount = (amount) => {
    if (!amount) return '—';
    return `${Number(amount).toLocaleString('fr-FR')} F CFA`;
  };

  const formatDate = (date) => {
    if (!date) return '—';
    try { return new Date(date).toLocaleDateString('fr-FR'); } catch { return '—'; }
  };

  const getStatusLabel = (status) => {
    const labels = {
      'vacant': 'Disponible', 'disponible': 'Disponible', 'non_disponible': 'Non disponible',
      'loue': 'Loué', 'en_vente': 'En vente', 'en_travaux': 'En travaux',
      'draft': 'Brouillon', 'active': 'Actif', 'signed': 'Signé',
      'expired': 'Expiré', 'terminated': 'Résilié'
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

  const getPropertyTypeLabel = (type) => {
    const labels = {
      'appartement': 'Appartement', 'villa': 'Villa', 'terrain': 'Terrain',
      'immeuble': 'Immeuble', 'magasin': 'Magasin', 'bureau': 'Bureau',
      'local_commercial': 'Local commercial', 'autre': 'Autre'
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
  if (!owner) return <Empty text="Propriétaire non trouvé" />;

  const totalProperties = owner.properties?.length || 0;
  const totalActiveContracts = owner.properties?.reduce((count, p) => 
    count + (p.contracts?.filter(c => c.status === 'active' || c.status === 'signed').length || 0), 0
  ) || 0;
  const totalMonthlyRent = owner.properties?.reduce((sum, p) => 
    sum + (Number(p.monthly_rent) || 0), 0
  ) || 0;

  return (
    <section className="owner-detail-page">
      <div className="detail-header">
        <div className="detail-nav">
          <button className="back-button" onClick={() => onNavigate && onNavigate('owners')}>
            ← Retour à la liste
          </button>
        </div>
        
        <div className="owner-header-info">
          <div className="owner-avatar">
            {owner.id_card_photo_url ? (
              <img src={getImageUrl(owner.id_card_photo_url)} alt={owner.fullName || ''}
                onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = `<span class="avatar-placeholder">${owner.first_name?.[0] || ''}${owner.last_name?.[0] || ''}</span>`; }} />
            ) : (
              <span className="avatar-placeholder">{owner.first_name?.[0] || ''}{owner.last_name?.[0] || ''}</span>
            )}
          </div>
          <div className="owner-info">
            <h1>{owner.fullName || `${owner.first_name || ''} ${owner.last_name || ''}`.trim()}</h1>
            <p className="muted">Téléphone : {owner.phone || '—'}</p>
            {owner.email && <p className="muted">E-mail : {owner.email}</p>}
            {owner.address && <p className="muted">Adresse : {owner.address}</p>}
            <span className={`status-badge ${owner.is_active !== false ? 'active' : 'inactive'}`}>
              {owner.is_active !== false ? 'Actif' : 'Inactif'}
            </span>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="detail-metrics">
        <div className="metric-card">
          <span className="metric-label">Biens</span>
          <strong>{totalProperties}</strong>
          <small>dans le portefeuille</small>
        </div>
        <div className="metric-card green">
          <span className="metric-label">Contrats actifs</span>
          <strong>{totalActiveContracts}</strong>
          <small>en cours</small>
        </div>
        <div className="metric-card orange">
          <span className="metric-label">Revenus mensuels</span>
          <strong>{formatAmount(totalMonthlyRent)}</strong>
          <small>estimation</small>
        </div>
      </div>

      {/* Biens du propriétaire AVEC BOUTON SUPPRESSION */}
      <div className="detail-properties">
        <h2>Biens du propriétaire</h2>
        {totalProperties === 0 ? (
          <Empty text="Aucun bien enregistré pour ce propriétaire" />
        ) : (
          <div className="properties-grid">
            {owner.properties.map((property) => (
              <div key={property.id} className="property-card">
                <div className="property-header">
                  <div>
                    <h3>{property.reference || '—'}</h3>
                    <span className="property-address">{property.address || '—'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`status-badge ${property.status}`}>
                      {getStatusLabel(property.status)}
                    </span>
                    {/* ✅ BOUTON SUPPRESSION DU BIEN */}
                    <button 
                      onClick={() => { setPropertyToDelete(property); setShowDeletePropertyConfirm(true); }}
                      style={{
                        background: '#fff0ed',
                        border: '1px solid #f5c6c0',
                        borderRadius: '4px',
                        padding: '4px 10px',
                        cursor: 'pointer',
                        fontSize: '11px',
                        whiteSpace: 'nowrap',
                        color: '#a44231',
                        fontWeight: '600'
                      }}
                    >
                      X Supprimer
                    </button>
                  </div>
                </div>
                
                <div className="property-details">
                  <span className="property-type">{getPropertyTypeLabel(property.property_type)}</span>
                  {property.surface && <span>{property.surface} m²</span>}
                </div>
                
                {(property.monthly_rent > 0 || property.sale_price > 0) && (
                  <div className="property-prices">
                    {property.monthly_rent > 0 && <span><strong>Loyer:</strong> {formatAmount(property.monthly_rent)}</span>}
                    {property.sale_price > 0 && <span><strong>Prix vente:</strong> {formatAmount(property.sale_price)}</span>}
                  </div>
                )}

                {property.property_units?.length > 0 && (
                  <div className="property-compositions">
                    <h4>Unités</h4>
                    <div className="compositions-list">
                      {property.property_units.map((unit) => (
                        <span key={unit.id} className="composition-tag">
                          {unit.composition} × {unit.quantity || 1}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ✅ MODAL DE CONFIRMATION SUPPRESSION BIEN */}
      {showDeletePropertyConfirm && propertyToDelete && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}
          onClick={() => setShowDeletePropertyConfirm(false)}>
          <div style={{ background: '#fff', borderRadius: '8px', width: '90%', maxWidth: '450px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e5e1db' }}>
              <h3 style={{ margin: 0, color: '#a44231' }}>Confirmer la suppression du bien</h3>
              <button onClick={() => setShowDeletePropertyConfirm(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>X</button>
            </div>
            <div style={{ padding: '20px' }}>
              <p>Êtes-vous sûr de vouloir supprimer le bien <strong>{propertyToDelete.reference || propertyToDelete.address}</strong> ?</p>
              <p style={{ color: '#a44231', fontSize: '12px' }}>Cette action est irréversible.</p>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', padding: '16px 20px', borderTop: '1px solid #e5e1db' }}>
              <button onClick={() => setShowDeletePropertyConfirm(false)} style={{ padding: '8px 16px', cursor: 'pointer', background: '#fff', border: '1px solid #d9d5ce', borderRadius: '6px' }}>Annuler</button>
              <button onClick={handleDeleteProperty} disabled={deletingProperty === propertyToDelete.id}
                style={{ background: '#a44231', border: 'none', borderRadius: '6px', padding: '8px 16px', cursor: 'pointer', color: '#fff', fontWeight: '600' }}>
                {deletingProperty === propertyToDelete.id ? 'Suppression...' : 'X Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .owner-detail-page { padding: 20px; max-width: 1200px; margin: 0 auto; }
        .detail-nav { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .back-button { background: transparent; border: none; color: #e27459; font-weight: 600; cursor: pointer; padding: 8px 0; }
        .owner-header-info { display: flex; align-items: center; gap: 24px; margin-bottom: 20px; }
        .owner-avatar { width: 80px; height: 80px; border-radius: 50%; overflow: hidden; background: #173b56; display: flex; align-items: center; justify-content: center; }
        .avatar-placeholder { color: #fff; font-size: 28px; font-weight: 700; }
        .owner-info h1 { margin: 0 0 6px 0; }
        .owner-info .muted { margin: 2px 0; color: #78838a; }
        .status-badge { border-radius: 12px; display: inline-block; font-size: 10px; font-weight: 700; padding: 4px 12px; }
        .status-badge.active { background: #e8f5ed; color: #28714e; }
        .status-badge.inactive { background: #fff0ed; color: #a44231; }
        .status-badge.disponible { background: #e8f5ed; color: #28714e; }
        .status-badge.non_disponible { background: #fff0ed; color: #a44231; }
        .detail-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 28px; }
        .metric-card { background: #fff; border: 1px solid #e5e1db; border-radius: 7px; padding: 16px 18px; }
        .metric-card.green { border-top: 3px solid #63a17c; }
        .metric-card.orange { border-top: 3px solid #e27459; }
        .metric-card .metric-label { color: #738087; font-size: 11px; font-weight: 700; text-transform: uppercase; }
        .metric-card strong { display: block; font-size: 25px; margin: 8px 0 4px; }
        .metric-card small { color: #9aa3a7; font-size: 11px; }
        .detail-properties h2 { margin: 0 0 16px 0; }
        .properties-grid { display: grid; gap: 20px; }
        .property-card { background: #fff; border: 1px solid #e5e1db; border-radius: 7px; padding: 20px; }
        .property-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
        .property-header h3 { margin: 0 0 4px 0; font-size: 18px; }
        .property-address { color: #78838a; font-size: 13px; }
        .property-details { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 8px; }
        .property-type { color: #59666b; font-size: 12px; }
        .property-prices { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 12px; font-size: 13px; }
        .property-compositions { margin: 10px 0 12px 0; }
        .property-compositions h4 { margin: 0 0 6px 0; font-size: 12px; color: #59666b; }
        .compositions-list { display: flex; flex-wrap: wrap; gap: 6px; }
        .composition-tag { background: #edf4f5; padding: 4px 10px; border-radius: 4px; font-size: 12px; color: #285c6d; }
        @media (max-width: 720px) {
          .owner-header-info { flex-direction: column; align-items: flex-start; }
          .detail-metrics { grid-template-columns: 1fr; }
          .property-header { flex-direction: column; gap: 8px; }
        }
      `}</style>
    </section>
  );
}