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
import './styles.css';

const sections = [['dashboard', 'Vue générale'], ['properties', 'Biens'], ['owners', 'Propriétaires'], ['tenants', 'Locataires'], ['clients', 'Clients'], ['demands', 'Demandes'], ['payments', 'Encaissements'], ['accounting', 'Comptabilité'], ['contracts', 'Contrats'], ['users', 'Utilisateurs'], ['settings', 'Paramètres']];
const backendOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '');
const assetUrl = (value) => value ? `${backendOrigin}${value}` : '';

export default function App() {
  const [session, setSession] = useState(null); const [page, setPage] = useState('dashboard'); const [notice, setNotice] = useState(null);
  useEffect(() => { const token = authStore.getToken(); if (!token) return; api.defaults.headers.common.Authorization = `Bearer ${token}`; api.get('/auth/me').then((response) => setSession(response.data.data)).catch(() => authStore.clear()); }, []);
  function notify(message, type = 'error') { setNotice({ message, type }); window.setTimeout(() => setNotice(null), 4000); }
  if (!session) return <LoginPage onLogin={setSession} />;
  const canUsers = ['administrateur', 'directeur', 'direction', 'comptable'].includes(String(session.role).toLowerCase()); const visibleSections = sections.filter(([key]) => key !== 'users' || canUsers);
  const content = page === 'dashboard' ? <DashboardPage onError={notify} /> : page === 'properties' ? <PropertyFormPage onResult={notify} /> : page === 'owners' ? <ContactFormPage kind="owner" onResult={notify} /> : page === 'clients' ? <ContactFormPage kind="client" onResult={notify} /> : page === 'tenants' ? <TenantPage onResult={notify} /> : page === 'demands' ? <DemandFormPage onResult={notify} /> : page === 'payments' ? <PaymentPage onResult={notify} /> : page === 'accounting' ? <AccountingPage onResult={notify} /> : page === 'contracts' ? <ContractPage onResult={notify} /> : page === 'users' ? <UserPage session={session} onResult={notify} /> : page === 'settings' ? <SettingsPage session={session} assetUrl={assetUrl} onResult={notify} onSessionChange={setSession} /> : <PlaceholderPage title={visibleSections.find(([key]) => key === page)?.[1] || 'Espace'} />;
  return <AppLayout session={session} page={page} sections={visibleSections} onNavigate={(nextPage) => { setPage(nextPage); setNotice(null); }} onLogout={() => { authStore.clear(); window.location.reload(); }} notice={notice} assetUrl={assetUrl}>{content}</AppLayout>;
}
