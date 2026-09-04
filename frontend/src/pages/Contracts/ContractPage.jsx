import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';
import Loading from '../../components/common/Loading.jsx';

const contractTypes = [
  ['mandat_gestion', 'Mandat de gestion'],
  ['bail', 'Bail de location'],
  ['vente', 'Contrat de vente'],
  ['construction', 'Contrat de construction'],
  ['apport_affaires', 'Apport d’affaires']
];

const statusOptions = [
  ['draft', 'Brouillon'],
  ['pending_signature', 'En attente de signature'],
  ['signed', 'Signé'],
  ['active', 'Actif'],
  ['expired', 'Expiré'],
  ['terminated', 'Résilié']
];

const requiredFields = {
  mandat_gestion: ['propertyId', 'ownerId', 'startDate'],
  bail: ['propertyId', 'ownerId', 'tenantId', 'startDate', 'endDate', 'totalAmount'],
  vente: ['propertyId', 'ownerId', 'clientId', 'startDate', 'totalAmount'],
  construction: ['propertyId', 'ownerId', 'clientId', 'startDate', 'totalAmount'],
  apport_affaires: ['clientId', 'ownerId', 'totalAmount', 'commissionAmount']
};

const visibleFields = {
  mandat_gestion: ['propertyId', 'ownerId', 'startDate', 'endDate'],
  bail: ['propertyId', 'ownerId', 'tenantId', 'startDate', 'endDate', 'totalAmount', 'commissionAmount'],
  vente: ['propertyId', 'ownerId', 'clientId', 'startDate', 'totalAmount', 'commissionAmount'],
  construction: ['propertyId', 'ownerId', 'clientId', 'startDate', 'totalAmount', 'commissionAmount'],
  apport_affaires: ['clientId', 'ownerId', 'startDate', 'totalAmount', 'commissionAmount']
};

const initialForm = {
  type: 'bail',
  status: 'draft',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  propertyId: '',
  ownerId: '',
  tenantId: '',
  clientId: '',
  totalAmount: '',
  commissionAmount: '',
  agentId: '',
  agentCommission: ''
};

const displayName = (person) => {
  if (!person) return '—';
  return person?.fullName || `${person?.first_name || ''} ${person?.last_name || ''}`.trim() || '—';
};

const formatAmount = (amount) => {
  if (amount === null || amount === undefined || amount === '') return '—';
  return `${Number(amount).toLocaleString('fr-FR')} F CFA`;
};

const formatDate = (date) => date ? new Intl.DateTimeFormat('fr-FR').format(new Date(date)) : '—';

export default function ContractPage({ onResult }) {
  const [contracts, setContracts] = useState([]);
  const [properties, setProperties] = useState([]);
  const [owners, setOwners] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [clients, setClients] = useState([]);
  const [agents, setAgents] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all');

  async function load() {
    setLoading(true);
    try {
      const [
        contractResponse,
        propertyResponse,
        ownerResponse,
        tenantResponse,
        clientResponse,
        agentResponse
      ] = await Promise.all([
        api.get('/contracts'),
        api.get('/properties'),
        api.get('/owners'),
        api.get('/tenants'),
        api.get('/clients'),
        api.get('/users?role=agent')
      ]);
      
      console.log('📦 [ContractPage] Contracts bruts:', contractResponse);
      console.log('📦 [ContractPage] Properties bruts:', propertyResponse);
      console.log('📦 [ContractPage] Owners bruts:', ownerResponse);
      console.log('📦 [ContractPage] Tenants bruts:', tenantResponse);
      console.log('📦 [ContractPage] Clients bruts:', clientResponse);
      console.log('📦 [ContractPage] Agents bruts:', agentResponse);
      
      // ✅ CORRECTION : Fonction de normalisation
      const normalizeArray = (response, key) => {
        const data = response.data || response;
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.data)) return data.data;
        if (Array.isArray(data?.[key])) return data[key];
        return [];
      };
      
      const contractsArray = normalizeArray(contractResponse, 'contracts');
      const propertiesArray = normalizeArray(propertyResponse, 'properties');
      const ownersArray = normalizeArray(ownerResponse, 'owners');
      const tenantsArray = normalizeArray(tenantResponse, 'tenants');
      const clientsArray = normalizeArray(clientResponse, 'clients');
      const agentsArray = normalizeArray(agentResponse, 'users') || normalizeArray(agentResponse, 'agents');
      
      console.log('✅ [ContractPage] Contracts normalisés:', contractsArray);
      console.log('✅ [ContractPage] Agents normalisés:', agentsArray);
      
      setContracts(contractsArray);
      setProperties(propertiesArray);
      setOwners(ownersArray);
      setTenants(tenantsArray);
      setClients(clientsArray);
      setAgents(agentsArray);
      
    } catch (error) {
      console.error('❌ [ContractPage] Erreur de chargement:', error);
      onResult(error.response?.data?.error || error.message || 'Impossible de charger les données');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // ✅ CORRECTION : Utiliser des tableaux vides par défaut
  const visibleContracts = useMemo(() => {
    if (!Array.isArray(contracts)) return [];
    if (filter === 'all') return contracts;
    return contracts.filter((contract) => contract.status === filter);
  }, [contracts, filter]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function selectProperty(event) {
    const propertyId = event.target.value;
    const property = (properties || []).find((item) => item.id === propertyId);
    setForm((prev) => ({
      ...prev,
      propertyId,
      ownerId: property?.owner_id || ''
    }));
  }

  function handleCommissionChange(event) {
    const value = event.target.value;
    const commissionAmount = parseFloat(value) || 0;
    const agentCommission = commissionAmount * 0.1;
    setForm((prev) => ({
      ...prev,
      commissionAmount: value,
      agentCommission: agentCommission.toFixed(2)
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const required = requiredFields[form.type] || [];
      const missing = required.filter((field) => !form[field]);
      if (missing.length > 0) {
        onResult(`Champs obligatoires manquants : ${missing.join(', ')}`);
        setSaving(false);
        return;
      }

      const payload = {
        type: form.type,
        status: form.status,
        start_date: form.startDate,
        end_date: form.endDate || null,
        property_id: form.propertyId || null,
        owner_id: form.ownerId || null,
        tenant_id: form.tenantId || null,
        client_id: form.clientId || null,
        total_amount: parseFloat(form.totalAmount) || 0,
        commission_amount: parseFloat(form.commissionAmount) || 0,
        agent_commission: parseFloat(form.agentCommission) || 0,
        agent_id: form.agentId || null
      };

      console.log('📤 [ContractPage] Soumission:', payload);
      
      await api.post('/contracts', payload);
      setForm(initialForm);
      setOpen(false);
      onResult('Contrat créé avec succès', 'success');
      await load();
    } catch (error) {
      console.error('❌ [ContractPage] Erreur soumission:', error);
      onResult(error.response?.data?.error || 'Création du contrat impossible');
    } finally {
      setSaving(false);
    }
  }

  // ✅ CORRECTION : Calculs sécurisés
  const activeCount = (contracts || []).filter((contract) => 
    ['active', 'signed'].includes(contract.status)
  ).length;
  
  const totalAmount = (contracts || []).reduce((sum, c) => {
    const amount = Number(c.total_amount || 0);
    return sum + (isNaN(amount) ? 0 : amount);
  }, 0);

  const currentVisibleFields = visibleFields[form.type] || [];

  if (loading) {
    return <Loading />;
  }

  return (
    <section className="contracts-page">
      <div className="section-head">
        <div>
          <p className="eyebrow">GESTION LOCATIVE</p>
          <h2>Contrats</h2>
          <p className="muted">Centralisez les baux, mandats et contrats de vente.</p>
        </div>
        <div className="section-actions">
          <select className="status-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tous les statuts</option>
            {statusOptions.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button className="primary" onClick={() => setOpen(!open)}>
            ＋ {open ? 'Fermer' : 'Nouveau contrat'}
          </button>
        </div>
      </div>

      <div className="contract-metrics">
        <div><span>Contrats suivis</span><strong>{contracts.length}</strong></div>
        <div><span>Actifs ou signés</span><strong>{activeCount}</strong></div>
        <div><span>Montant engagé</span><strong>{formatAmount(totalAmount)}</strong></div>
      </div>

      {open && (
        <form className="contract-create-form" onSubmit={submit}>
          <div className="contract-form-heading">
            <div>
              <p className="eyebrow">NOUVEAU DOSSIER</p>
              <h3>Créer un contrat</h3>
            </div>
            <p>Les champs marqués d’un astérisque sont requis.</p>
          </div>

          <div className="contract-fields">
            <label>
              Type de contrat <b>*</b>
              <select name="type" value={form.type} onChange={updateForm}>
                {contractTypes.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label>
              Statut
              <select name="status" value={form.status} onChange={updateForm}>
                {statusOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label>
              Agent responsable <b>*</b>
              <select name="agentId" value={form.agentId} onChange={updateForm}>
                <option value="">Sélectionner un agent</option>
                {(agents || []).map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {displayName(agent)}
                  </option>
                ))}
              </select>
            </label>

            {currentVisibleFields.includes('propertyId') && (
              <label>
                Bien concerné <b>*</b>
                <select name="propertyId" value={form.propertyId} onChange={selectProperty}>
                  <option value="">Sélectionner un bien</option>
                  {(properties || []).map((property) => (
                    <option key={property.id} value={property.id}>
                      {property.reference || property.address || `Bien ${property.id}`}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {currentVisibleFields.includes('ownerId') && (
              <label>
                Propriétaire <b>*</b>
                <select name="ownerId" value={form.ownerId} onChange={updateForm}>
                  <option value="">Sélectionner</option>
                  {(owners || []).map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {displayName(owner)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {currentVisibleFields.includes('tenantId') && (
              <label>
                Locataire <b>*</b>
                <select name="tenantId" value={form.tenantId} onChange={updateForm}>
                  <option value="">Sélectionner</option>
                  {(tenants || []).map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {displayName(tenant)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {currentVisibleFields.includes('clientId') && (
              <label>
                Client (acheteur / bénéficiaire) <b>*</b>
                <select name="clientId" value={form.clientId} onChange={updateForm}>
                  <option value="">Sélectionner</option>
                  {(clients || []).map((client) => (
                    <option key={client.id} value={client.id}>
                      {displayName(client)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label>
              Date de début <b>*</b>
              <input type="date" name="startDate" required value={form.startDate} onChange={updateForm} />
            </label>

            <label>
              Date de fin
              <input type="date" name="endDate" value={form.endDate} onChange={updateForm} />
            </label>

            {currentVisibleFields.includes('totalAmount') && (
              <label>
                Montant total (F CFA)
                <input type="number" min="0" name="totalAmount" value={form.totalAmount} onChange={updateForm} placeholder="Ex. 1200000" />
              </label>
            )}

            {currentVisibleFields.includes('commissionAmount') && (
              <>
                <label>
                  Commission agence (F CFA) <b>*</b>
                  <input type="number" min="0" name="commissionAmount" value={form.commissionAmount} onChange={handleCommissionChange} placeholder="Ex. 120000" />
                </label>
                <label>
                  Commission agent (10% auto)
                  <input type="number" step="0.01" min="0" name="agentCommission" value={form.agentCommission || ''} disabled placeholder="Calculée automatiquement" />
                </label>
              </>
            )}
          </div>

          <div className="contract-create-actions">
            <button type="button" className="secondary" onClick={() => setOpen(false)}>Annuler</button>
            <button className="primary" disabled={saving}>{saving ? 'Création...' : 'Créer le contrat'}</button>
          </div>
        </form>
      )}

      <div className="contract-list-panel">
        <div className="contract-list-head">
          <div>
            <h3>Registre des contrats</h3>
            <p>{visibleContracts.length} contrat{visibleContracts.length > 1 ? 's' : ''} affiché{visibleContracts.length > 1 ? 's' : ''}</p>
          </div>
        </div>
        
        {loading ? (
          <Loading />
        ) : visibleContracts.length ? (
          <div className="table-scroll">
            <table className="contracts-table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Type</th>
                  <th>Bien / Propriétaire</th>
                  <th>Partie associée</th>
                  <th>Agent</th>
                  <th>Période</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleContracts.map((contract) => (
                  <tr key={contract.id}>
                    <td><strong>{contract.reference || contract.id}</strong></td>
                    <td>{contractTypes.find(([v]) => v === contract.contract_type)?.[1] || contract.contract_type || '—'}</td>
                    <td>
                      <strong>{contract.properties?.reference || '—'}</strong>
                      <small>{contract.owners ? displayName(contract.owners) : contract.properties?.address || '—'}</small>
                    </td>
                    <td>
                      {contract.tenants ? displayName(contract.tenants) :
                       contract.clients ? displayName(contract.clients) : '—'}
                    </td>
                    <td>{contract.agent ? displayName(contract.agent) : '—'}</td>
                    <td>
                      {formatDate(contract.start_date)}
                      <small>au {formatDate(contract.end_date)}</small>
                    </td>
                    <td>{formatAmount(contract.total_amount)}</td>
                    <td>
                      <span className={`contract-status ${contract.status || 'draft'}`}>
                        {statusOptions.find(([v]) => v === contract.status)?.[1] || contract.status || 'Brouillon'}
                      </span>
                    </td>
                    <td>
                      {contract.status === 'pending_signature' && (
                        <button className="secondary small" onClick={() => handleSign(contract.id)}>
                          Envoyer en signature
                        </button>
                      )}
                      <button className="small" onClick={() => viewContract(contract.id)}>Voir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="Aucun contrat enregistré." />
        )}
      </div>
    </section>
  );
}