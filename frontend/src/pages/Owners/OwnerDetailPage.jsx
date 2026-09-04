import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function OwnerDetailPage({ onResult, onNavigate, page }) {
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const id = page?.split('/')[1] || window.location.pathname.split('/').pop();
  console.log("🔍 [OwnerDetailPage] ID extrait:", id);

  useEffect(() => {
    async function loadOwner() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/owners/${id}`);
        const ownerData = response.data?.data || response.data;
        setOwner(ownerData);
        console.log("✅ [loadOwner] Owner chargé:", ownerData?.first_name);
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
      'vacant': 'Disponible',
      'loue': 'Loué',
      'en_vente': 'En vente',
      'en_travaux': 'En travaux',
      'draft': 'Brouillon',
      'active': 'Actif',
      'signed': 'Signé',
      'expired': 'Expiré',
      'terminated': 'Résilié'
    };
    return labels[status] || status || '—';
  };

  const getContractTypeLabel = (type) => {
    const labels = {
      'bail': 'Bail de location',
      'mandat_gestion': 'Mandat de gestion',
      'vente': 'Contrat de vente',
      'construction': 'Contrat de construction',
      'apport_affaires': "Apport d'affaires"
    };
    return labels[type] || type || '—';
  };

  // ✅ Fonction pour construire l'URL complète des images
  const getImageUrl = (path) => {
    if (!path) return null;
    // Si l'URL commence déjà par http, la retourner telle quelle
    if (path.startsWith('http')) return path;
    // Sinon, ajouter le chemin du backend
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const backendOrigin = baseUrl.replace(/\/api\/?$/, '');
    return `${backendOrigin}${path}`;
  };

  if (loading) return <Loading text="Chargement des données..." />;
  if (error) return <Empty text={`❌ ${error}`} />;
  if (!owner) return <Empty text="Propriétaire non trouvé" />;

  const totalProperties = owner.properties?.length || 0;
  const totalActiveContracts = owner.properties?.reduce((count, p) => 
    count + (p.contracts?.filter(c => c.status === 'active' || c.status === 'signed').length || 0), 0
  );
  const totalMonthlyRent = owner.properties?.reduce((sum, p) => 
    sum + (p.monthly_rent || 0), 0
  );

  return (
    <section className="owner-detail-page">
      <div className="detail-header">
        <div className="detail-nav">
          <button 
            className="back-button" 
            onClick={() => onNavigate && onNavigate('owners')}
          >
            ← Retour à la liste
          </button>
        </div>
        
        <div className="owner-header-info">
          <div className="owner-avatar">
            {owner.id_card_photo_url ? (
              <img 
                src={getImageUrl(owner.id_card_photo_url)} 
                alt={`${owner.first_name} ${owner.last_name}`}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = `<span class="avatar-placeholder">${owner.first_name?.[0]}${owner.last_name?.[0]}</span>`;
                }}
              />
            ) : (
              <span className="avatar-placeholder">
                {owner.first_name?.[0]}{owner.last_name?.[0]}
              </span>
            )}
          </div>
          <div className="owner-info">
            <h1>{owner.first_name} {owner.last_name}</h1>
            <p className="muted"> {owner.phone}</p>
            {owner.email && <p className="muted"> {owner.email}</p>}
            {owner.address && <p className="muted"> {owner.address}</p>}
            <span className={`status-badge ${owner.is_active !== false ? 'active' : 'inactive'}`}>
              {owner.is_active !== false ? 'Actif' : 'Inactif'}
            </span>
          </div>
        </div>

        {/* ✅ Section des documents d'identité */}
        <div className="owner-documents">
          <h4>Pièces d'identité</h4>
          <div className="documents-grid">
            {owner.id_card_front_url && (
              <div className="document-item">
                <span>Recto</span>
                <img 
                  src={getImageUrl(owner.id_card_front_url)} 
                  alt="Recto pièce d'identité"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML += '<span class="document-error">Image non disponible</span>';
                  }}
                />
                <a href={getImageUrl(owner.id_card_front_url)} target="_blank" rel="noopener noreferrer">Voir en grand</a>
              </div>
            )}
            {owner.id_card_back_url && (
              <div className="document-item">
                <span>Verso</span>
                <img 
                  src={getImageUrl(owner.id_card_back_url)} 
                  alt="Verso pièce d'identité"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML += '<span class="document-error">Image non disponible</span>';
                  }}
                />
                <a href={getImageUrl(owner.id_card_back_url)} target="_blank" rel="noopener noreferrer">Voir en grand</a>
              </div>
            )}
            {!owner.id_card_front_url && !owner.id_card_back_url && (
              <p className="muted">Aucune pièce d'identité enregistrée</p>
            )}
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

      {/* Biens du propriétaire */}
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
                    <h3>{property.reference}</h3>
                    <span className="property-address">{property.address}</span>
                  </div>
                  <span className={`status-badge ${property.status}`}>
                    {getStatusLabel(property.status)}
                  </span>
                </div>
                
                <div className="property-details">
                  <span className="property-type">
                    {property.property_type === 'appartement' ? 'Appartement' :
                     property.property_type === 'villa' ? 'Villa' :
                     property.property_type === 'terrain' ? 'Terrain' :
                     property.property_type === 'local_commercial' ? 'Local commercial' :
                     property.property_type === 'vehicule' ? 'Véhicule' : property.property_type}
                  </span>
                  {property.surface && (
                    <span className="property-surface">{property.surface} m²</span>
                  )}
                </div>
                
                {(property.monthly_rent || property.sale_price) && (
                  <div className="property-prices">
                    {property.monthly_rent && (
                      <span><strong>Loyer:</strong> {formatAmount(property.monthly_rent)}</span>
                    )}
                    {property.sale_price && (
                      <span><strong>Prix vente:</strong> {formatAmount(property.sale_price)}</span>
                    )}
                  </div>
                )}

                {/* Unités */}
                {property.property_units?.length > 0 && (
                  <div className="property-compositions">
                    <h4>Unités</h4>
                    <div className="compositions-list">
                      {property.property_units.map((unit) => (
                        <span key={unit.id} className="composition-tag">
                          {unit.unit_number || 'N° inconnu'} × {unit.quantity}
                          {unit.unit_amount && ` (${formatAmount(unit.unit_amount)}/mois)`}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Contrats / Clients associés */}
                <div className="property-clients">
                  <h4> Clients associés</h4>
                  {property.contracts?.length === 0 ? (
                    <p className="muted">Aucun contrat associé</p>
                  ) : (
                    <div className="contracts-list">
                      {property.contracts.map((contract) => (
                        <div key={contract.id} className="contract-item">
                          <div className="contract-header">
                            <span className="contract-ref">{contract.reference}</span>
                            <span className={`status-badge small ${contract.status}`}>
                              {getStatusLabel(contract.status)}
                            </span>
                          </div>
                          <div className="contract-info">
                            <span className="contract-type">{getContractTypeLabel(contract.contract_type)}</span>
                            <span className="contract-client">
                              {contract.tenantName || contract.clientName || '—'}
                              {contract.tenantPhone && <small> {contract.tenantPhone}</small>}
                            </span>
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
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .owner-detail-page {
          padding: 20px;
          max-width: 1200px;
          margin: 0 auto;
        }
        .detail-header {
          margin-bottom: 28px;
        }
        .detail-nav {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        .back-button {
          background: transparent;
          border: none;
          color: #e27459;
          font-weight: 600;
          cursor: pointer;
          padding: 8px 0;
        }
        .back-button:hover {
          text-decoration: underline;
        }
        .owner-header-info {
          display: flex;
          align-items: center;
          gap: 24px;
          margin-bottom: 20px;
        }
        .owner-avatar {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          overflow: hidden;
          background: #173b56;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .owner-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .avatar-placeholder {
          color: #fff;
          font-size: 28px;
          font-weight: 700;
        }
        .owner-info h1 {
          margin: 0 0 6px 0;
        }
        .owner-info .muted {
          margin: 2px 0;
          color: #78838a;
        }

        /* ✅ Styles pour les documents */
        .owner-documents {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 16px 20px;
          margin-top: 10px;
        }
        .owner-documents h4 {
          margin: 0 0 12px 0;
          font-size: 14px;
          color: #59666b;
        }
        .documents-grid {
          display: flex;
          gap: 20px;
          flex-wrap: wrap;
        }
        .document-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          background: #f8f9fa;
          padding: 12px;
          border-radius: 6px;
          border: 1px solid #eeeae4;
          max-width: 200px;
        }
        .document-item span {
          font-size: 11px;
          font-weight: 600;
          color: #59666b;
          text-transform: uppercase;
        }
        .document-item img {
          width: 100%;
          height: 120px;
          object-fit: cover;
          border-radius: 4px;
          border: 1px solid #ddd;
        }
        .document-item a {
          font-size: 12px;
          color: #e27459;
          text-decoration: none;
        }
        .document-item a:hover {
          text-decoration: underline;
        }
        .document-error {
          color: #a44231;
          font-size: 12px;
        }

        .status-badge {
          border-radius: 12px;
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          padding: 4px 12px;
        }
        .status-badge.active { background: #e8f5ed; color: #28714e; }
        .status-badge.inactive { background: #fff0ed; color: #a44231; }
        .status-badge.vacant { background: #edf1f2; color: #52656b; }
        .status-badge.loue { background: #e8f5ed; color: #28714e; }
        .status-badge.en_vente { background: #fef3c7; color: #92400e; }
        .status-badge.en_travaux { background: #fef3c7; color: #92400e; }
        .status-badge.draft { background: #edf1f2; color: #52656b; }
        .status-badge.signed { background: #e8f5ed; color: #28714e; }
        .status-badge.expired, .status-badge.terminated { background: #fff0ed; color: #a44231; }
        .status-badge.small { font-size: 9px; padding: 2px 8px; }

        .detail-metrics {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          margin-bottom: 28px;
        }
        .metric-card {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 16px 18px;
        }
        .metric-card.green { border-top: 3px solid #63a17c; }
        .metric-card.orange { border-top: 3px solid #e27459; }
        .metric-card .metric-label {
          color: #738087;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .05em;
        }
        .metric-card strong {
          display: block;
          font: 700 25px 'Space Grotesk', sans-serif;
          margin: 8px 0 4px;
        }
        .metric-card small {
          color: #9aa3a7;
          font-size: 11px;
        }

        .detail-properties h2 {
          margin: 0 0 16px 0;
        }
        .properties-grid {
          display: grid;
          gap: 20px;
        }
        .property-card {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 20px;
        }
        .property-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 8px;
        }
        .property-header h3 {
          margin: 0 0 4px 0;
          font-size: 18px;
        }
        .property-address {
          color: #78838a;
          font-size: 13px;
        }
        .property-details {
          display: flex;
          gap: 16px;
          margin-bottom: 8px;
        }
        .property-type, .property-surface {
          color: #59666b;
          font-size: 12px;
        }
        .property-prices {
          display: flex;
          gap: 20px;
          margin-bottom: 12px;
          font-size: 13px;
        }
        .property-prices strong {
          color: #59666b;
        }
        .property-compositions {
          margin: 10px 0 12px 0;
        }
        .property-compositions h4 {
          margin: 0 0 6px 0;
          font-size: 12px;
          color: #59666b;
        }
        .compositions-list {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .composition-tag {
          background: #edf4f5;
          padding: 4px 10px;
          border-radius: 4px;
          font-size: 12px;
          color: #285c6d;
        }
        .property-clients {
          margin-top: 14px;
          border-top: 1px solid #eeeae4;
          padding-top: 14px;
        }
        .property-clients h4 {
          margin: 0 0 10px 0;
          font-size: 13px;
          color: #59666b;
        }
        .contracts-list {
          display: grid;
          gap: 10px;
        }
        .contract-item {
          background: #f8f9fa;
          padding: 12px 14px;
          border-radius: 6px;
          border: 1px solid #eeeae4;
        }
        .contract-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }
        .contract-ref {
          font-weight: 600;
          font-size: 13px;
        }
        .contract-info {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 12px;
          color: #59666b;
        }
        .contract-info small {
          display: block;
          color: #899398;
          font-size: 11px;
        }
        .contract-type, .contract-client, .contract-amount, .contract-date {
          display: flex;
          flex-direction: column;
        }
        .contract-client {
          min-width: 120px;
        }

        @media (max-width: 720px) {
          .owner-header-info {
            flex-direction: column;
            align-items: flex-start;
          }
          .detail-metrics {
            grid-template-columns: 1fr;
          }
          .detail-nav {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .contract-info {
            flex-direction: column;
            gap: 4px;
          }
          .property-prices {
            flex-direction: column;
            gap: 4px;
          }
          .property-header {
            flex-direction: column;
          }
          .documents-grid {
            flex-direction: column;
          }
          .document-item {
            max-width: 100%;
          }
        }
      `}</style>
    </section>
  );
}