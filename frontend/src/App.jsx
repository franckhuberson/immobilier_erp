import { useEffect, useState } from 'react';
import api from './services/api.js';
import { authStore } from './store/auth.js';
import AppLayout from './components/Layout/AppLayout.jsx';
import LoginPage from './pages/Login/LoginPage.jsx';
import DashboardPage from './pages/Dashboard/DashboardPage.jsx';
import PropertyFormPage from './pages/Properties/PropertyFormPage.jsx';
import ContactFormPage from './pages/Contacts/ContactFormPage.jsx';
import TenantPage from './pages/Tenants/TenantPage.jsx';
import DemandFormPage from './pages/Demands/DemandFormPage.jsx';
import UserPage from './pages/Users/UserPage.jsx';
import SettingsPage from './pages/Settings/SettingsPage.jsx';
import ContractPage from './pages/Contracts/ContractPage.jsx';
import PaymentPage from './pages/Payments/PaymentPage.jsx';
import AccountingPage from './pages/Accounting/AccountingPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import OwnerDetailPage from './pages/Owners/OwnerDetailPage.jsx';
import ClientDetailPage from './pages/Clients/ClientDetailPage.jsx';
import TenantDetailPage from './pages/Tenants/TenantDetailPage.jsx';
import './styles.css';

const sections = [
  ['dashboard', 'Vue générale'],
  ['properties', 'Biens'],
  ['owners', 'Propriétaires'],
  ['tenants', 'Locataires'],
  ['clients', 'Clients'],
  ['demands', 'Demandes'],
  ['payments', 'Encaissements'],
  ['accounting', 'Comptabilité'],
  ['contracts', 'Contrats'],
  ['users', 'Utilisateurs'],
  ['settings', 'Paramètres']
];

const backendOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '');
const assetUrl = (value) => value ? `${backendOrigin}${value}` : '';

// ✅ Composant générique pour les listes en tableau
function GenericListPage({ title, endpoint, kind, onResult, onNavigate }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let isMounted = true;
    
    const loadItems = async () => {
      try {
        setLoading(true);
        const response = await api.get(endpoint);
        
        const data = response.data || response;
        const itemsArray = Array.isArray(data) 
          ? data 
          : Array.isArray(data?.data) 
            ? data.data 
            : Array.isArray(data?.[kind])
              ? data[kind]
              : [];
        
        if (isMounted) {
          setItems(itemsArray);
        }
      } catch (error) {
        console.error(`❌ [GenericList] Erreur ${kind}:`, error);
        if (isMounted && onResult) {
          onResult(error.response?.data?.error || `Impossible de charger ${title}`);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    loadItems();
    
    return () => {
      isMounted = false;
    };
  }, [endpoint]);

  const displayName = (item) => {
    if (!item) return '—';
    return item.fullName || 
           item.name || 
           `${item.first_name || ''} ${item.last_name || ''}`.trim() || 
           item.reference || 
           item.title || 
           `${kind} ${item.id || ''}`;
  };

  const filteredItems = (items || []).filter(item => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      displayName(item).toLowerCase().includes(search) ||
      (item.email || '').toLowerCase().includes(search) ||
      (item.phone || '').toLowerCase().includes(search) ||
      (item.address || '').toLowerCase().includes(search) ||
      (item.reference || '').toLowerCase().includes(search)
    );
  });

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">GESTION</p>
          <h2>{title}</h2>
          <p className="muted">Liste des {title.toLowerCase()} enregistrés.</p>
        </div>
        <div className="section-actions">
          <input 
            type="text" 
            placeholder="Rechercher..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <button 
            className="primary" 
            onClick={() => onNavigate && onNavigate(`${kind}/new`)}
          >
            ＋ Nouveau
          </button>
        </div>
      </div>

      <div className="table-panel">
        <div className="table-title">
          <h3>Registre des {title.toLowerCase()}</h3>
          <p>{filteredItems.length} élément{filteredItems.length > 1 ? 's' : ''}</p>
        </div>
        
        {filteredItems.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {kind === 'owners' && (
                    <>
                      <th>Nom complet</th>
                      <th>Email</th>
                      <th>Téléphone</th>
                      <th>Biens</th>
                      <th>Statut</th>
                    </>
                  )}
                  {kind === 'clients' && (
                    <>
                      <th>Nom complet</th>
                      <th>Email</th>
                      <th>Téléphone</th>
                      <th>Type</th>
                      <th>Statut</th>
                    </>
                  )}
                  {kind === 'properties' && (
                    <>
                      <th>Référence</th>
                      <th>Adresse</th>
                      <th>Propriétaire</th>
                      <th>Objectif</th>
                      <th>Statut</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr 
                    key={item.id} 
                    onClick={() => onNavigate && onNavigate(`${kind}/${item.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    {kind === 'owners' && (
                      <>
                        <td><strong>{displayName(item)}</strong></td>
                        <td>{item.email || '—'}</td>
                        <td>{item.phone || '—'}</td>
                        <td>{item.properties_count || item.properties?.length || 0}</td>
                        <td>
                          <span className={`status-badge ${item.status || 'actif'}`}>
                            {item.status || 'Actif'}
                          </span>
                        </td>
                      </>
                    )}
                    {kind === 'clients' && (
                      <>
                        <td><strong>{displayName(item)}</strong></td>
                        <td>{item.email || '—'}</td>
                        <td>{item.phone || '—'}</td>
                        <td>{item.client_type || item.type || '—'}</td>
                        <td>
                          <span className={`status-badge ${item.status || 'actif'}`}>
                            {item.status || 'Actif'}
                          </span>
                        </td>
                      </>
                    )}
                    {kind === 'properties' && (
                      <>
                        <td><strong>{item.reference || item.name || '—'}</strong></td>
                        <td>{item.address || '—'}</td>
                        <td>
                          {item.owners?.fullName || 
                           item.owners?.name || 
                           `${item.owners?.first_name || ''} ${item.owners?.last_name || ''}`.trim() || 
                           '—'}
                        </td>
                        <td>{item.objective || item.type || '—'}</td>
                        <td>
                          <span className={`status-badge ${item.status || 'disponible'}`}>
                            {item.status || 'Disponible'}
                          </span>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>Aucun {title.toLowerCase()} trouvé.</p>
          </div>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const checkSession = async () => {
      const token = authStore.getToken();
      
      if (!token) {
        setIsLoading(false);
        return;
      }
      
      try {
        const response = await api.get('/auth/me');
        
        if (isMounted) {
          console.log('✅ [App] Session restaurée:', response.data);
          setSession(response.data);
        }
      } catch (error) {
        console.error('❌ [App] Erreur de session:', error.message);
        
        if (error.response?.status === 401) {
          console.warn('⚠️ [App] Token invalide ou expiré');
          authStore.clear();
        }
        
        if (isMounted) {
          setSession(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    
    checkSession();
    
    return () => {
      isMounted = false;
    };
  }, []);

  function notify(message, type = 'error') {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 4000);
  }

  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '1.2rem',
        color: '#666'
      }}>
        <div>
          <div style={{ textAlign: 'center', marginBottom: '10px' }}>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              border: '4px solid #f3f3f3',
              borderTop: '4px solid #3498db',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto'
            }} />
          </div>
          <p>Chargement...</p>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!session) return <LoginPage onLogin={setSession} />;

  const canUsers = ['administrateur', 'directeur', 'direction', 'comptable'].includes(String(session.role).toLowerCase());
  const visibleSections = sections.filter(([key]) => key !== 'users' || canUsers);

  let content;
  
  // ✅ Gestion des pages propriétaires
  if (page === 'owners' || page.startsWith('owners/')) {
    if (page === 'owners/new') {
      content = <ContactFormPage kind="owner" onResult={notify} onNavigate={setPage} />;
    } else if (page.startsWith('owners/')) {
      const id = page.split('/')[1];
      console.log("🔍 [App] Affichage du détail du propriétaire ID:", id);
      content = <OwnerDetailPage key={id} page={page} onResult={notify} onNavigate={setPage} />;
    } else {
      content = <GenericListPage 
        title="Propriétaires" 
        endpoint="/owners" 
        kind="owners" 
        onResult={notify} 
        onNavigate={setPage} 
      />;
    }
  } 
  // ✅ Gestion des pages clients
  else if (page === 'clients' || page.startsWith('clients/')) {
    if (page === 'clients/new') {
      content = <ContactFormPage kind="client" onResult={notify} onNavigate={setPage} />;
    } else if (page.startsWith('clients/')) {
      const id = page.split('/')[1];
      console.log("🔍 [App] Affichage du détail du client ID:", id);
      content = <ClientDetailPage key={id} page={page} onResult={notify} onNavigate={setPage} />;
    } else {
      content = <GenericListPage 
        title="Clients" 
        endpoint="/clients" 
        kind="clients" 
        onResult={notify} 
        onNavigate={setPage} 
      />;
    }
  }
  // ✅ Gestion des pages locataires
  else if (page === 'tenants' || page.startsWith('tenants/')) {
    if (page.startsWith('tenants/')) {
      const id = page.split('/')[1];
      console.log("🔍 [App] Affichage du détail du locataire ID:", id);
      content = <TenantDetailPage key={id} page={page} onResult={notify} onNavigate={setPage} />;
    } else {
      content = <TenantPage onResult={notify} onNavigate={setPage} />;
    }
  } 
  // Pages normales
  else {
    switch (page) {
      case 'dashboard':
        content = <DashboardPage onError={notify} />;
        break;
      case 'properties':
        content = <GenericListPage 
          title="Biens" 
          endpoint="/properties" 
          kind="properties" 
          onResult={notify} 
          onNavigate={setPage} 
        />;
        break;
      case 'demands':
        content = <DemandFormPage onResult={notify} />;
        break;
      case 'payments':
        content = <PaymentPage onResult={notify} />;
        break;
      case 'accounting':
        content = <AccountingPage onResult={notify} />;
        break;
      case 'contracts':
        content = <ContractPage onResult={notify} />;
        break;
      case 'users':
        content = <UserPage session={session} onResult={notify} />;
        break;
      case 'settings':
        content = <SettingsPage session={session} assetUrl={assetUrl} onResult={notify} onSessionChange={setSession} />;
        break;
      default:
        content = <PlaceholderPage title={visibleSections.find(([key]) => key === page)?.[1] || 'Espace'} />;
    }
  }

  return (
    <AppLayout
      session={session}
      page={page}
      sections={visibleSections}
      onNavigate={(nextPage) => {
        console.log("🔍 [App] Navigation vers:", nextPage);
        setPage(nextPage);
        setNotice(null);
      }}
      onLogout={() => {
        authStore.clear();
        window.location.reload();
      }}
      notice={notice}
      assetUrl={assetUrl}
    >
      {content}
    </AppLayout>
  );
}