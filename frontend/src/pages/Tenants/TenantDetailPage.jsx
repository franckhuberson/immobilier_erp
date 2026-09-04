import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function TenantDetailPage({ onResult, onNavigate, page }) {
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const id = page?.split('/')[1] || window.location.pathname.split('/').pop();
  console.log("🔍 [TenantDetailPage] ID extrait:", id);

  useEffect(() => {
    async function loadTenant() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/tenants/${id}`);
        const tenantData = response.data?.data || response.data;
        setTenant(tenantData);
        console.log("✅ [loadTenant] Locataire chargé:", tenantData?.first_name);
      } catch (error) {
        console.error("❌ [loadTenant] ERREUR:", error);
        const errorMsg = error.response?.data?.error || 'Impossible de charger les détails du locataire';
        setError(errorMsg);
        if (onResult) onResult(errorMsg);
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
      'prospect': 'Prospect',
      'en_visite': 'En visite',
      'en_negociation': 'En négociation',
      'client': 'Client',
      'inactif': 'Inactif',
      'active': 'Actif',
      'signed': 'Signé',
      'draft': 'Brouillon',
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

  const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const backendOrigin = baseUrl.replace(/\/api\/?$/, '');
    return `${backendOrigin}${path}`;
  };

  if (loading) return <Loading text="Chargement des données..." />;
  if (error) return <Empty text={`❌ ${error}`} />;
  if (!tenant) return <Empty text="Locataire non trouvé" />;

  // Calcul des statistiques
  const totalContracts = tenant.contracts?.length || 0;
  const activeContracts = tenant.contracts?.filter(c => c.status === 'active' || c.status === 'signed').length || 0;
  const totalPayments = tenant.payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

  return (
    <section className="tenant-detail-page">
      <div className="detail-header">
        <div className="detail-nav">
          <button 
            className="back-button" 
            onClick={() => onNavigate && onNavigate('tenants')}
          >
            ← Retour à la liste
          </button>
        </div>
        
        <div className="tenant-header-info">
          <div className="tenant-avatar">
            {tenant.id_card_photo_url ? (
              <img 
                src={getImageUrl(tenant.id_card_photo_url)} 
                alt={`${tenant.first_name} ${tenant.last_name}`}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = `<span class="avatar-placeholder">${tenant.first_name?.[0]}${tenant.last_name?.[0]}</span>`;
                }}
              />
            ) : (
              <span className="avatar-placeholder">
                {tenant.first_name?.[0]}{tenant.last_name?.[0]}
              </span>
            )}
          </div>
          <div className="tenant-info">
            <h1>{tenant.first_name} {tenant.last_name}</h1>
            <p className="muted">📱 {tenant.phone}</p>
            {tenant.email && <p className="muted">✉️ {tenant.email}</p>}
            {tenant.guarantor_name && (
              <p className="muted">👤 Garant: {tenant.guarantor_name} {tenant.guarantor_phone && `(📱 ${tenant.guarantor_phone})`}</p>
            )}
            <div className="badges">
              <span className={`status-badge ${tenant.status || 'prospect'}`}>
                {getStatusLabel(tenant.status)}
              </span>
              <span className="reliability-badge" style={{
                background: tenant.reliability_score >= 70 ? '#e8f5ed' : 
                           tenant.reliability_score >= 40 ? '#fef3c7' : '#fff0ed',
                color: tenant.reliability_score >= 70 ? '#28714e' : 
                       tenant.reliability_score >= 40 ? '#92400e' : '#a44231'
              }}>
                Fiabilité: {tenant.reliability_score || 0}%
              </span>
            </div>
          </div>
        </div>

        {(tenant.id_card_front_url || tenant.id_card_back_url) && (
          <div className="tenant-documents">
            <h4>Pièces d'identité</h4>
            <div className="documents-grid">
              {tenant.id_card_front_url && (
                <div className="document-item">
                  <span>Recto</span>
                  <img 
                    src={getImageUrl(tenant.id_card_front_url)} 
                    alt="Recto pièce d'identité"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML += '<span class="document-error">Image non disponible</span>';
                    }}
                  />
                  <a href={getImageUrl(tenant.id_card_front_url)} target="_blank" rel="noopener noreferrer">Voir en grand</a>
                </div>
              )}
              {tenant.id_card_back_url && (
                <div className="document-item">
                  <span>Verso</span>
                  <img 
                    src={getImageUrl(tenant.id_card_back_url)} 
                    alt="Verso pièce d'identité"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML += '<span class="document-error">Image non disponible</span>';
                    }}
                  />
                  <a href={getImageUrl(tenant.id_card_back_url)} target="_blank" rel="noopener noreferrer">Voir en grand</a>
                </div>
              )}
            </div>
          </div>
        )}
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

                {contract.properties?.owners && (
                  <div className="contract-owner">
                    <span>Propriétaire: <strong>{contract.properties.owners.first_name} {contract.properties.owners.last_name}</strong></span>
                  </div>
                )}

                {/* Unités */}
                {contract.properties?.property_units?.length > 0 && (
                  <div className="contract-units">
                    <span>Unités: </span>
                    {contract.properties.property_units.map((unit, index) => (
                      <span key={index} className="unit-tag">
                        {unit.unit_number || 'N° inconnu'}
                        {unit.composition && ` (${unit.composition})`}
                      </span>
                    ))}
                  </div>
                )}

                {/* Paiements */}
                {contract.payments?.length > 0 && (
                  <div className="contract-payments">
                    <span>Dernier paiement: {formatAmount(contract.payments[0]?.amount)} le {formatDate(contract.payments[0]?.payment_date)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Historique des paiements */}
      {tenant.payments?.length > 0 && (
        <div className="detail-payments">
          <h2>💰 Historique des paiements</h2>
          <div className="payments-list">
            <table className="payments-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Montant</th>
                  <th>Type</th>
                  <th>Méthode</th>
                  <th>Référence</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {tenant.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{formatDate(payment.payment_date)}</td>
                    <td>{formatAmount(payment.amount)}</td>
                    <td>{payment.payment_type || '—'}</td>
                    <td>{payment.payment_method || '—'}</td>
                    <td>{payment.reference || '—'}</td>
                    <td>
                      <span className={`payment-status ${payment.status || 'completed'}`}>
                        {payment.status === 'pending' ? 'En attente' :
                         payment.status === 'cancelled' ? 'Annulé' : 'Effectué'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style>{`
        .tenant-detail-page {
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
        .tenant-header-info {
          display: flex;
          align-items: center;
          gap: 24px;
          margin-bottom: 20px;
        }
        .tenant-avatar {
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
        .tenant-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .avatar-placeholder {
          color: #fff;
          font-size: 28px;
          font-weight: 700;
        }
        .tenant-info h1 {
          margin: 0 0 6px 0;
        }
        .tenant-info .muted {
          margin: 2px 0;
          color: #78838a;
        }
        .badges {
          display: flex;
          gap: 8px;
          margin-top: 6px;
          flex-wrap: wrap;
        }
        .reliability-badge {
          border-radius: 12px;
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          padding: 4px 12px;
        }

        .tenant-documents {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 16px 20px;
          margin-top: 10px;
        }
        .tenant-documents h4 {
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
        .status-badge.prospect { background: #edf1f2; color: #52656b; }
        .status-badge.en_visite { background: #fef3c7; color: #92400e; }
        .status-badge.en_negociation { background: #fef3c7; color: #92400e; }
        .status-badge.client { background: #e8f5ed; color: #28714e; }
        .status-badge.inactif { background: #fff0ed; color: #a44231; }
        .status-badge.active { background: #e8f5ed; color: #28714e; }
        .status-badge.signed { background: #e8f5ed; color: #28714e; }
        .status-badge.draft { background: #edf1f2; color: #52656b; }
        .status-badge.expired, .status-badge.terminated { background: #fff0ed; color: #a44231; }
        .status-badge.small { font-size: 9px; padding: 2px 8px; }
        .payment-status {
          border-radius: 12px;
          display: inline-block;
          font-size: 9px;
          font-weight: 700;
          padding: 2px 10px;
        }
        .payment-status.completed { background: #e8f5ed; color: #28714e; }
        .payment-status.pending { background: #fef3c7; color: #92400e; }
        .payment-status.cancelled { background: #fff0ed; color: #a44231; }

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

        .detail-contracts h2, .detail-payments h2 {
          margin: 24px 0 16px 0;
        }
        .contracts-grid {
          display: grid;
          gap: 16px;
        }
        .contract-card {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 16px 18px;
        }
        .contract-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 8px;
        }
        .contract-header h3 {
          margin: 0 0 4px 0;
          font-size: 16px;
        }
        .contract-property {
          color: #78838a;
          font-size: 13px;
        }
        .contract-details {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          font-size: 13px;
          color: #59666b;
        }
        .contract-owner, .contract-units, .contract-payments {
          margin-top: 6px;
          font-size: 13px;
          color: #59666b;
        }
        .contract-owner strong {
          color: #173b56;
        }
        .unit-tag {
          background: #edf4f5;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          color: #285c6d;
          margin-left: 4px;
        }

        .payments-list {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          overflow: hidden;
        }
        .payments-table {
          width: 100%;
          border-collapse: collapse;
        }
        .payments-table th {
          text-align: left;
          padding: 12px 14px;
          border-bottom: 2px solid #e5e1db;
          color: #899398;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 700;
        }
        .payments-table td {
          padding: 12px 14px;
          border-bottom: 1px solid #f0ede8;
          font-size: 13px;
        }

        @media (max-width: 720px) {
          .tenant-header-info {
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
          .contract-header {
            flex-direction: column;
          }
          .contract-details {
            flex-direction: column;
            gap: 4px;
          }
          .documents-grid {
            flex-direction: column;
          }
          .document-item {
            max-width: 100%;
          }
          .payments-table {
            font-size: 11px;
          }
          .payments-table th, .payments-table td {
            padding: 8px 10px;
          }
        }
      `}</style>
    </section>
  );
}