import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function ClientDetailPage({ onResult, onNavigate, page }) {
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const id = page?.split('/')[1] || window.location.pathname.split('/').pop();
  console.log("🔍 [ClientDetailPage] ID extrait:", id);

  useEffect(() => {
    async function loadClient() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/clients/${id}`);
        const clientData = response.data?.data || response.data;
        setClient(clientData);
        console.log("✅ [loadClient] Client chargé:", clientData?.first_name);
      } catch (error) {
        console.error("❌ [loadClient] ERREUR:", error);
        const errorMsg = error.response?.data?.error || 'Impossible de charger les détails du client';
        setError(errorMsg);
        if (onResult) onResult(errorMsg);
      } finally {
        setLoading(false);
      }
    }
    
    if (id && id !== 'clients' && id !== 'undefined') {
      loadClient();
    } else {
      setError('ID du client invalide');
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
  if (error) return <Empty text={error} />;
  if (!client) return <Empty text="Client non trouvé" />;

  const totalContracts = client.contracts?.length || 0;
  const activeContracts = client.contracts?.filter(c => c.status === 'active' || c.status === 'signed').length || 0;

  return (
    <section className="client-detail-page">
      <div className="detail-header">
        <div className="detail-nav">
          <button 
            className="back-button" 
            onClick={() => onNavigate && onNavigate('clients')}
          >
            ← Retour à la liste
          </button>
        </div>
        
        <div className="client-header-info">
          <div className="client-avatar">
            {client.photo_url ? (
              <img 
                src={getImageUrl(client.photo_url)} 
                alt={`${client.first_name} ${client.last_name}`}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = `<span class="avatar-placeholder">${client.first_name?.[0]}${client.last_name?.[0]}</span>`;
                }}
              />
            ) : (
              <span className="avatar-placeholder">
                {client.first_name?.[0]}{client.last_name?.[0]}
              </span>
            )}
          </div>
          <div className="client-info">
            <h1>{client.first_name} {client.last_name}</h1>
            <p className="muted">{client.phone}</p>
            {client.email && <p className="muted">{client.email}</p>}
            {client.address && <p className="muted">{client.address}</p>}
            {client.profession && <p className="muted">{client.profession}</p>}
            <div className="badges">
              <span className={`status-badge ${client.status || 'prospect'}`}>
                {getStatusLabel(client.status)}
              </span>
              <span className="client-type-badge">
                {client.client_type === 'particulier' ? 'Particulier' :
                 client.client_type === 'entreprise' ? 'Entreprise' :
                 client.client_type === 'agence' ? 'Agence' : '—'}
              </span>
            </div>
          </div>
        </div>

        {(client.id_card_front_url || client.id_card_back_url) && (
          <div className="client-documents">
            <h4>Pièces d'identité</h4>
            <div className="documents-grid">
              {client.id_card_front_url && (
                <div className="document-item">
                  <span>Recto</span>
                  <img 
                    src={getImageUrl(client.id_card_front_url)} 
                    alt="Recto pièce d'identité"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML += '<span class="document-error">Image non disponible</span>';
                    }}
                  />
                  <a href={getImageUrl(client.id_card_front_url)} target="_blank" rel="noopener noreferrer">Voir en grand</a>
                </div>
              )}
              {client.id_card_back_url && (
                <div className="document-item">
                  <span>Verso</span>
                  <img 
                    src={getImageUrl(client.id_card_back_url)} 
                    alt="Verso pièce d'identité"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML += '<span class="document-error">Image non disponible</span>';
                    }}
                  />
                  <a href={getImageUrl(client.id_card_back_url)} target="_blank" rel="noopener noreferrer">Voir en grand</a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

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
          <span className="metric-label">Montant total engagé</span>
          <strong>{formatAmount(
            client.contracts?.reduce((sum, c) => sum + (c.total_amount || 0), 0)
          )}</strong>
          <small>estimation</small>
        </div>
      </div>

      <div className="detail-contracts">
        <h2>Contrats du client</h2>
        {totalContracts === 0 ? (
          <Empty text="Aucun contrat enregistré pour ce client" />
        ) : (
          <div className="contracts-grid">
            {client.contracts.map((contract) => (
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

                {contract.tenants && (
                  <div className="contract-tenant">
                    <span>Locataire: <strong>{contract.tenants.first_name} {contract.tenants.last_name}</strong></span>
                    {contract.tenants.phone && <span className="tenant-phone">Téléphone : {contract.tenants.phone}</span>}
                  </div>
                )}
                {contract.owners && (
                  <div className="contract-owner">
                    <span>Propriétaire: <strong>{contract.owners.first_name} {contract.owners.last_name}</strong></span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .client-detail-page {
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
        .client-header-info {
          display: flex;
          align-items: center;
          gap: 24px;
          margin-bottom: 20px;
        }
        .client-avatar {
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
        .client-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .avatar-placeholder {
          color: #fff;
          font-size: 28px;
          font-weight: 700;
        }
        .client-info h1 {
          margin: 0 0 6px 0;
        }
        .client-info .muted {
          margin: 2px 0;
          color: #78838a;
        }
        .badges {
          display: flex;
          gap: 8px;
          margin-top: 6px;
          flex-wrap: wrap;
        }

        .client-documents {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 16px 20px;
          margin-top: 10px;
        }
        .client-documents h4 {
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

        .client-type-badge {
          border-radius: 12px;
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          padding: 4px 12px;
          background: #e8f0fe;
          color: #1a56db;
        }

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

        .detail-contracts h2 {
          margin: 0 0 16px 0;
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
        .contract-tenant, .contract-owner {
          margin-top: 6px;
          font-size: 13px;
          color: #59666b;
        }
        .contract-tenant strong, .contract-owner strong {
          color: #173b56;
        }
        .tenant-phone {
          margin-left: 12px;
          color: #78838a;
        }

        @media (max-width: 720px) {
          .client-header-info {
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
        }
      `}</style>
    </section>
  );
}