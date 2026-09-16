import { useEffect, useState } from 'react';
import api from './services/api.js';
import { authStore } from './store/auth.js';
import AppLayout from './components/Layout/AppLayout.jsx';
import LoginPage from './pages/Login/LoginPage.jsx';
import DashboardPage from './pages/Dashboard/DashboardPage.jsx';
import PropertyFormPage from './pages/Properties/PropertyFormPage.jsx';
import PropertyDetailPage from './pages/Properties/PropertyDetailPage.jsx';
import OwnerFormPage from './pages/Owners/OwnerFormPage.jsx';
import ContactFormPage from './pages/Contacts/ContactFormPage.jsx';
import TenantPage from './pages/Tenants/TenantPage.jsx';
import DemandFormPage from './pages/Demands/DemandFormPage.jsx';
import UserPage from './pages/Users/UserPage.jsx';
import SettingsPage from './pages/Settings/SettingsPage.jsx';
import ContractPage from './pages/Contracts/ContractPage.jsx';
import ContractSigningPage from './pages/Contracts/ContractSigningPage.jsx';
import PaymentPage from './pages/Payments/PaymentPage.jsx';
import OverdueTenantsPage from './pages/Payments/OverdueTenantsPage.jsx';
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
  ['overdue-tenants', 'Locataires en retard'],
  ['accounting', 'Comptabilité'],
  ['contracts', 'Contrats'],
  ['users', 'Utilisateurs'],
  ['settings', 'Paramètres']
];

const backendOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '');
const assetUrl = (value) => value ? `${backendOrigin}${value}` : '';

/**
 * ✅ FONCTION UTILITAIRE : Extrait les données de session
 * Gère les 2 formats :
 *   - { success: true, data: {...} }  → retourne { ... }
 *   - { id, email, role, ... }        → retourne tel quel
 */
function extractSessionData(responseData) {
  if (!responseData) return null;
  
  // Format 1 : { success: true, data: {...} }
  if (responseData.data && typeof responseData.data === 'object') {
    return responseData.data;
  }
  
  // Format 2 : { user: {...} }
  if (responseData.user && typeof responseData.user === 'object') {
    return responseData.user;
  }
  
  // Format 3 : directement l'objet
  return responseData;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const signingPrefix = '/contract-sign/';
  const signingToken = window.location.pathname.startsWith(signingPrefix)
    ? window.location.pathname.slice(signingPrefix.length)
    : '';

  useEffect(() => {
    let isMounted = true;
    
    const checkSession = async () => {
      const token = authStore.getToken();
      
      console.log('🔍 [App] Vérification de session - token:', token ? '✅ présent' : '❌ absent');
      
      if (!token) {
        setIsLoading(false);
        return;
      }
      
      try {
        const response = await api.get('/auth/me');
        
        console.log('📥 [App] Réponse /auth/me:', response.data);
        
        // ✅ CORRECTION : Extraire les données correctement
        const sessionData = extractSessionData(response.data);
        
        console.log('✅ [App] Session extraite:', sessionData);
        console.log('✅ [App] Rôle détecté:', sessionData?.role);
        console.log('✅ [App] Email:', sessionData?.email);
        
        if (isMounted) {
          setSession(sessionData);
        }
      } catch (error) {
        console.error('❌ [App] Erreur de session:', error.message);
        console.error('❌ [App] Détails:', error.response?.data);
        
        if (error.response?.status === 401) {
          console.warn('⚠️ [App] Token invalide ou expiré - nettoyage');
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

  if (signingToken) return <ContractSigningPage token={signingToken} />;

  function notify(message, type = 'error') {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 4000);
  }

  /**
   * ✅ FONCTION DE LOGIN CORRIGÉE
   * Extrait correctement les données de session
   */
  function handleLogin(loginResponse) {
    console.log('🔐 [App] Login reçu:', loginResponse);
    
    const sessionData = extractSessionData(loginResponse);
    
    console.log('✅ [App] Session de login:', sessionData);
    console.log('✅ [App] Rôle:', sessionData?.role);
    
    setSession(sessionData);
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

  if (!session) return <LoginPage onLogin={handleLogin} />;

  // ✅ Sécuriser l'accès au rôle
  const userRole = String(session?.role || '').toLowerCase();
  const canUsers = ['administrateur', 'direction'].includes(userRole);
  const canFinance = ['administrateur', 'direction', 'comptable'].includes(userRole);
  const restrictedFinanceSections = ['payments', 'accounting', 'contracts', 'overdue-tenants'];
  const visibleSections = sections.filter(([key]) => {
    if (key === 'users') return canUsers;
    if (restrictedFinanceSections.includes(key)) return canFinance;
    return true;
  });

  let content;
  
  // ✅ Gestion des pages BIENS
  if (page === 'properties' || page.startsWith('properties/')) {
    if (page.startsWith('properties/')) {
      const id = page.split('/')[1];
      content = <PropertyDetailPage key={id} page={page} onResult={notify} onNavigate={setPage} />;
    } else {
      content = <PropertyFormPage onResult={notify} onNavigate={setPage} />;
    }
  }
  // ✅ Gestion des pages PROPRIÉTAIRES
  else if (page === 'owners' || page.startsWith('owners/')) {
    if (page === 'owners/new') {
      content = <OwnerFormPage onResult={notify} onNavigate={setPage} autoOpen={true} />;
    } else if (page.startsWith('owners/')) {
      const id = page.split('/')[1];
      content = <OwnerDetailPage key={id} page={page} onResult={notify} onNavigate={setPage} />;
    } else {
      content = <OwnerFormPage onResult={notify} onNavigate={setPage} />;
    }
  } 
  // ✅ Gestion des pages clients
  else if (page === 'clients' || page.startsWith('clients/')) {
    if (page === 'clients/new') {
      content = <ContactFormPage kind="client" onResult={notify} onNavigate={setPage} autoOpen={true} />;
    } else if (page.startsWith('clients/')) {
      const id = page.split('/')[1];
      content = <ClientDetailPage key={id} page={page} onResult={notify} onNavigate={setPage} />;
    } else {
      content = <ContactFormPage kind="client" onResult={notify} onNavigate={setPage} />;
    }
  }
  // ✅ Gestion des pages locataires
  else if (page === 'tenants' || page.startsWith('tenants/')) {
    if (page.startsWith('tenants/')) {
      const id = page.split('/')[1];
      content = <TenantDetailPage key={id} page={page} onResult={notify} onNavigate={setPage} />;
    } else {
      content = <TenantPage onResult={notify} onNavigate={setPage} />;
    }
  } 
  // Pages normales
  else {
    switch (page) {
      case 'dashboard':
        content = <DashboardPage session={session} onError={notify} />;
        break;
      case 'demands':
        content = <DemandFormPage onResult={notify} />;
        break;
      case 'payments':
        content = <PaymentPage onResult={notify} />;
        break;
      case 'overdue-tenants':
        content = <OverdueTenantsPage onResult={notify} />;
        break;
      case 'accounting':
        content = <AccountingPage onResult={notify} />;
        break;
      case 'contracts':
        content = <ContractPage onResult={notify} />;
        break;
      case 'users':
        content = <UserPage session={session} assetUrl={assetUrl} onResult={notify} />;
        break;
      case 'settings':
        content = <SettingsPage 
          session={session} 
          assetUrl={assetUrl} 
          onResult={notify} 
          onSessionChange={(newSession) => {
            console.log('🔄 [App] Session mise à jour:', newSession);
            const cleanSession = extractSessionData(newSession);
            setSession(cleanSession);
          }} 
        />;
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