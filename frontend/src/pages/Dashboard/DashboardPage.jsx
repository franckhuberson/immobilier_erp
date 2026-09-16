import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';

const CONTRACT_STATUS_LABELS = {
  draft: 'Rédigé',
  active: 'Actif',
  pending_signature: 'En attente de signature',
  signed: 'Signé',
  expired: 'Expiré',
  terminated: 'Résilié'
};

function contractStatusLabel(status) {
  return CONTRACT_STATUS_LABELS[status] || status || '—';
}

const FINANCE_ROLES = ['administrateur', 'direction', 'comptable'];
const HIDDEN_FINANCE_INFO_ROLES = ['agent', 'secretaire'];

export default function DashboardPage({ session, onError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const userRole = String(session?.role || '').toLowerCase();
  const canViewPayments = FINANCE_ROLES.includes(userRole);
  const showFinanceAndContracts = !HIDDEN_FINANCE_INFO_ROLES.includes(userRole);
  
  useEffect(() => {
    let isMounted = true;
    
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        
        // Récupérer toutes les données en parallèle
        // ✅ allSettled : un 403 sur une ressource ne doit pas empêcher l'affichage du reste.
        // ✅ /payments n'est même pas appelé si le rôle n'y a pas accès (évite le 403 réseau).
        const [
          propertiesRes,
          paymentsRes,
          contractsRes,
          ownersRes,
          tenantsRes,
          clientsRes,
          demandsRes
        ] = await Promise.allSettled([
          api.get('/properties'),
          canViewPayments ? api.get('/payments') : Promise.resolve({ data: [] }),
          api.get('/contracts'),
          api.get('/owners'),
          api.get('/tenants'),
          api.get('/clients'),
          api.get('/demands')
        ]);
        
        console.log(' [Dashboard] Données brutes reçues');
        
        // Fonction de normalisation
        const normalizeArray = (settledResult, key) => {
          if (settledResult.status !== 'fulfilled') return [];
          const data = settledResult.value.data || settledResult.value;
          if (Array.isArray(data)) return data;
          if (Array.isArray(data?.data)) return data.data;
          if (Array.isArray(data?.[key])) return data[key];
          return [];
        };
        
        const normalizedData = {
          properties: normalizeArray(propertiesRes, 'properties'),
          payments: normalizeArray(paymentsRes, 'payments'),
          contracts: normalizeArray(contractsRes, 'contracts'),
          owners: normalizeArray(ownersRes, 'owners'),
          tenants: normalizeArray(tenantsRes, 'tenants'),
          clients: normalizeArray(clientsRes, 'clients'),
          demands: normalizeArray(demandsRes, 'demands')
        };
        
        console.log(' [Dashboard] Données normalisées:', normalizedData);
        
        if (isMounted) {
          setData(normalizedData);
        }
        
      } catch (error) {
        console.error('❌ [Dashboard] Erreur de chargement:', error);
        
        if (isMounted && onError) {
          onError(error.response?.data?.error || error.message || 'Chargement impossible');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    fetchDashboard();
    
    return () => {
      isMounted = false;
    };
  }, [canViewPayments]);

  if (loading || !data) return <Loading />;
  
  // Calculs financiers
  const totalPayments = (data.payments || []).reduce((sum, item) => {
    const amount = Number(item.amount || item.montant || item.total || 0);
    return sum + (isNaN(amount) ? 0 : amount);
  }, 0);
  
  // Paiements du mois en cours
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const monthPayments = (data.payments || []).filter(payment => {
    const paymentDate = new Date(payment.payment_date || payment.date || payment.createdAt);
    return paymentDate.getMonth() === currentMonth && paymentDate.getFullYear() === currentYear;
  });
  
  const monthTotal = monthPayments.reduce((sum, item) => {
    const amount = Number(item.amount || item.montant || item.total || 0);
    return sum + (isNaN(amount) ? 0 : amount);
  }, 0);
  
  // Statistiques des biens
  const availableProperties = (data.properties || []).filter(p => 
    p.status === 'disponible' || p.status === 'available' || p.status === 'libre'
  ).length;
  
  const rentedProperties = (data.properties || []).filter(p => 
    p.status === 'loue' || p.status === 'rented' || p.status === 'occupe'
  ).length;
  
  const forSaleProperties = (data.properties || []).filter(p => 
    p.objective === 'en_vente' || p.objective === 'vente'
  ).length;
  
  // Statistiques des contrats
  const activeContracts = (data.contracts || []).filter(c => 
    c.status === 'active' || c.status === 'signed'
  ).length;
  
  const pendingContracts = (data.contracts || []).filter(c => 
    c.status === 'pending_signature' || c.status === 'draft'
  ).length;
  
  // Statistiques des demandes
  const pendingDemands = (data.demands || []).filter(d => 
    d.status === 'non_traite' || d.status === 'pending'
  ).length;
  
  // Derniers paiements (5 plus récents)
  const recentPayments = [...(data.payments || [])]
    .sort((a, b) => {
      const dateA = new Date(a.payment_date || a.date || a.createdAt);
      const dateB = new Date(b.payment_date || b.date || b.createdAt);
      return dateB - dateA;
    })
    .slice(0, 5);
  
  // Derniers contrats (5 plus récents)
  const recentContracts = [...(data.contracts || [])]
    .sort((a, b) => {
      const dateA = new Date(a.start_date || a.createdAt);
      const dateB = new Date(b.start_date || b.createdAt);
      return dateB - dateA;
    })
    .slice(0, 5);
  
  // Formatage des montants
  const formatAmount = (amount) => {
    return `${Number(amount || 0).toLocaleString('fr-FR')} F CFA`;
  };
  
  // Formatage des dates
  const formatDate = (date) => {
    if (!date) return '—';
    return new Intl.DateTimeFormat('fr-FR', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    }).format(new Date(date));
  };
  
  // Nom des personnes
  const displayName = (person) => {
    if (!person) return '—';
    return person.fullName || 
           `${person.first_name || ''} ${person.last_name || ''}`.trim() || 
           person.name || 
           '—';
  };

  return (
    <>
      {/* Métriques principales */}
      <section style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
        gap: '16px', 
        marginBottom: '24px' 
      }}>
        <Metric 
          label="Biens répertoriés" 
          value={data.properties.length} 
          detail={`${availableProperties} disponibles`} 
          tone="blue" 
        />
        {showFinanceAndContracts && (
          <>
            <Metric 
              label="Encaissements totaux" 
              value={formatAmount(totalPayments)} 
              detail={`${data.payments.length} opération(s)`} 
              tone="orange" 
            />
            <Metric 
              label="Encaissements ce mois" 
              value={formatAmount(monthTotal)} 
              detail={`${monthPayments.length} ce mois`} 
              tone="green" 
            />
            <Metric 
              label="Contrats actifs" 
              value={activeContracts} 
              detail={`${pendingContracts} en attente`} 
              tone="purple" 
            />
          </>
        )}
      </section>
      
      {/* Statistiques secondaires */}
      <section style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
        gap: '12px', 
        marginBottom: '24px' 
      }}>
        <StatCard value={data.properties.length} label="Biens totaux" />
        <StatCard value={rentedProperties} label="Biens loués" />
        <StatCard value={forSaleProperties} label="Biens en vente" />
        <StatCard value={data.owners.length} label="Propriétaires" />
        <StatCard value={data.tenants.length} label="Locataires" />
        <StatCard value={data.clients.length} label="Clients" />
        <StatCard value={pendingDemands} label="Demandes en attente" />
      </section>
      
      {/* Graphique simple des paiements */}
      {showFinanceAndContracts && (
      <section style={{ 
        background: '#fff', 
        border: '1px solid #e5e1db', 
        borderRadius: '8px', 
        padding: '20px', 
        marginBottom: '24px' 
      }}>
          <h3 style={{ margin: '0 0 16px 0' }}>Répartition des paiements</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {(() => {
            const methods = ['especes', 'mobile_money', 'virement', 'cheque'];
            const methodLabels = {
              'especes': 'Espèces',
              'mobile_money': 'Mobile Money',
              'virement': 'Virement',
              'cheque': 'Chèque'
            };
            
            return methods.map(method => {
              const count = (data.payments || []).filter(p => p.payment_method === method || p.method === method).length;
              const percentage = data.payments.length > 0 ? Math.round((count / data.payments.length) * 100) : 0;
              
              return (
                <div key={method} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ minWidth: '100px', fontSize: '13px', color: '#59666b' }}>
                    {methodLabels[method]}
                  </span>
                  <div style={{ flex: 1, height: '20px', background: '#f0ede8', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{ 
                      height: '100%', 
                      width: `${percentage}%`, 
                      background: 'linear-gradient(90deg, #3498db, #2980b9)', 
                      borderRadius: '10px',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <span style={{ minWidth: '40px', textAlign: 'right', fontSize: '13px', fontWeight: 600, color: '#59666b' }}>
                    {percentage}%
                  </span>
                </div>
              );
            });
          })()}
        </div>
      </section>
      )}
      
      {/* Derniers paiements et contrats */}
      {showFinanceAndContracts && (
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
        gap: '16px'
      }}>
        <section style={{ 
          background: '#fff', 
          border: '1px solid #e5e1db', 
          borderRadius: '8px', 
          padding: '20px' 
        }}>
          <h3 style={{ margin: '0 0 16px 0' }}>Derniers paiements</h3>
          {recentPayments.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recentPayments.map(payment => (
                <div key={payment.id} style={{ padding: '12px', border: '1px solid #f0ede8', borderRadius: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <strong>{formatAmount(payment.amount)}</strong>
                    <span style={{ fontSize: '12px', color: '#78838a' }}>
                      {formatDate(payment.payment_date || payment.createdAt)}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#78838a' }}>
                    <span>{payment.payment_method || payment.method || '—'}</span>
                    {payment.tenants && <span> · {displayName(payment.tenants)}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#78838a', textAlign: 'center' }}>Aucun paiement récent.</p>
          )}
        </section>
        
        <section style={{ 
          background: '#fff', 
          border: '1px solid #e5e1db', 
          borderRadius: '8px', 
          padding: '20px' 
        }}>
          <h3 style={{ margin: '0 0 16px 0' }}>Derniers contrats</h3>
          {recentContracts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recentContracts.map(contract => (
                <div key={contract.id} style={{ padding: '12px', border: '1px solid #f0ede8', borderRadius: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <strong>{contract.reference || `Contrat ${contract.id}`}</strong>
                    <span style={{ 
                      padding: '4px 8px', 
                      borderRadius: '12px', 
                      fontSize: '10px', 
                      fontWeight: 700,
                      background: ['active', 'signed'].includes(contract.status) ? '#e8f5ed' : 
                                 ['pending_signature', 'draft'].includes(contract.status) ? '#fef3c7' : '#fff0ed',
                      color: ['active', 'signed'].includes(contract.status) ? '#28714e' : 
                             ['pending_signature', 'draft'].includes(contract.status) ? '#92400e' : '#a44231'
                    }}>
                      {contractStatusLabel(contract.status)}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#78838a' }}>
                    <span>{formatAmount(contract.total_amount)}</span>
                    <span> · {formatDate(contract.start_date)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#78838a', textAlign: 'center' }}>Aucun contrat récent.</p>
          )}
        </section>
      </div>
      )}
      
      {/* Message si pas de données */}
      {data.properties.length === 0 && data.payments.length === 0 && data.contracts.length === 0 && (
        <section style={{ textAlign: 'center', padding: '40px', color: '#78838a' }}>
          <p>Aucune donnée disponible pour le moment.</p>
        </section>
      )}
    </>
  );
}

function Metric({ label, value, detail, tone }) {
  const toneColors = {
    blue: '#3498db',
    orange: '#e27459',
    green: '#63a17c',
    purple: '#9b59b6'
  };
  
  return (
    <div style={{ 
      background: '#fff', 
      border: '1px solid #e5e1db',
      borderTop: `3px solid ${toneColors[tone] || '#3498db'}`,
      borderRadius: '8px', 
      padding: '20px' 
    }}>
      <span style={{ 
        color: '#738087', 
        fontSize: '11px', 
        fontWeight: 700, 
        textTransform: 'uppercase', 
        letterSpacing: '.05em' 
      }}>
        {label}
      </span>
      <strong style={{ 
        display: 'block', 
        fontSize: '28px', 
        margin: '8px 0 4px',
        fontFamily: "'Space Grotesk', sans-serif"
      }}>
        {value}
      </strong>
      <small style={{ color: '#9aa3a7', fontSize: '12px' }}>{detail}</small>
    </div>
  );
}

function StatCard({ value, label }) {
  return (
    <div style={{ 
      background: '#fff', 
      border: '1px solid #e5e1db', 
      borderRadius: '8px', 
      padding: '16px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    }}>
      <div>
        <strong style={{ display: 'block', fontSize: '20px' }}>{value}</strong>
        <small style={{ color: '#78838a', fontSize: '12px' }}>{label}</small>
      </div>
    </div>
  );
}