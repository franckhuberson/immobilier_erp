import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';

const demandTypes = [
  ['location_studio', 'Location d’un studio'], 
  ['location_chambre_salon', 'Location chambre-salon'], 
  ['achat_terrain', 'Achat d’un terrain'], 
  ['achat_villa', 'Achat d’une villa'], 
  ['autre', 'Autre demande']
];

const demandStatuses = [
  ['traite', 'Traité'], 
  ['non_traite', 'Non traité'], 
  ['annulee', 'Annulé']
];

// Correspondance champ backend -> clé attendue par l'API de mise à jour du client
const FIELD_TO_FORM_KEY = {
  phone: 'phone',
  email: 'email',
  address: 'address',
  profession: 'profession',
  id_document_type: 'documentType',
  id_card_number: 'documentNumber',
  birth_date: 'birthDate',
  birth_place: 'birthPlace',
  nationality: 'nationality'
};

const FIELD_INPUT_TYPE = {
  birth_date: 'date',
  email: 'email'
};

// Regroupe first_name/last_name manquants en un seul champ "Nom complet"
function collapseMissingFields(rawFields) {
  const collapsed = [];
  let nameAdded = false;
  for (const item of rawFields) {
    if (item.field === 'first_name' || item.field === 'last_name') {
      if (!nameAdded) {
        collapsed.push({ field: 'fullName', label: 'Nom complet' });
        nameAdded = true;
      }
    } else {
      collapsed.push(item);
    }
  }
  return collapsed;
}

export default function DemandFormPage({ onResult }) {
  const [clients, setClients] = useState([]);
  const [properties, setProperties] = useState([]);
  const [demands, setDemands] = useState([]);
  const [form, setForm] = useState({ 
    clientId: '', 
    demandType: '', 
    description: '', 
    amount: '' 
  });
  const [selectedDemand, setSelectedDemand] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [compositionId, setCompositionId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [linkSaving, setLinkSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missingFieldsInfo, setMissingFieldsInfo] = useState(null);
  const [completingProfile, setCompletingProfile] = useState(false);

  async function load() {
    try {
      setLoading(true);
      
      const [clientResponse, propertyResponse, demandResponse] = await Promise.all([
        api.get('/clients'),
        api.get('/properties'),
        api.get('/demands')
      ]);
      
      const clientsData = clientResponse.data || clientResponse;
      const propertiesData = propertyResponse.data || propertyResponse;
      const demandsData = demandResponse.data || demandResponse;
      
      const clientsArray = Array.isArray(clientsData) 
        ? clientsData 
        : Array.isArray(clientsData?.data) 
          ? clientsData.data 
          : Array.isArray(clientsData?.clients)
            ? clientsData.clients
            : [];
      
      const propertiesArray = Array.isArray(propertiesData) 
        ? propertiesData 
        : Array.isArray(propertiesData?.data) 
          ? propertiesData.data 
          : Array.isArray(propertiesData?.properties)
            ? propertiesData.properties
            : [];
      
      const demandsArray = Array.isArray(demandsData) 
        ? demandsData 
        : Array.isArray(demandsData?.data) 
          ? demandsData.data 
          : Array.isArray(demandsData?.demands)
            ? demandsData.demands
            : [];
      
      setClients(clientsArray);
      setProperties(propertiesArray.filter((property) => 
        ['loue', 'en_vente'].includes(property.objective)
      ));
      setDemands(demandsArray);
      
    } catch (error) {
      console.error('❌ [DemandForm] Erreur de chargement:', error);
      onResult(error.response?.data?.error || error.message || 'Demandes indisponibles');
    } finally {
      setLoading(false);
    }
  }
  
  useEffect(() => {
    load();
  }, []);

  async function submit(event) { 
    event.preventDefault(); 
    setSaving(true); 
    const whatsappWindow = window.open('about:blank', '_blank');
    try { 
      const response = await api.post('/demands', { 
        ...form, 
        amount: form.amount ? Number(form.amount) : undefined 
      }); 
      const whatsappLink = response.data?.data?.notificationResults?.find((item) => item.channel === 'whatsapp')?.manualLink;
      if (whatsappLink && whatsappWindow) {
        whatsappWindow.location.href = whatsappLink;
      } else if (whatsappLink) {
        window.location.href = whatsappLink;
      } else if (whatsappWindow) {
        whatsappWindow.close();
      }
      setForm({ clientId: '', demandType: '', description: '', amount: '' }); 
      onResult('Demande enregistrée', 'success'); 
      await load(); 
    } catch (error) { 
      if (whatsappWindow) whatsappWindow.close();
      console.error('❌ [DemandForm] Erreur soumission:', error);
      onResult(error.response?.data?.error || 'Enregistrement impossible'); 
    } finally { 
      setSaving(false); 
    } 
  }
  
  async function updateStatus(id, status) { 
    try { 
      await api.patch(`/demands/${id}/status`, { status }); 
      onResult('Statut mis à jour', 'success'); 
      await load(); 
    } catch (error) { 
      console.error('❌ [DemandForm] Erreur statut:', error);
      onResult(error.response?.data?.error || 'Mise à jour impossible'); 
    } 
  }
  
  async function linkDemand() { 
    const demand = demands.find((item) => item.id === selectedDemand); 
    if (!demand?.clients?.id || !propertyId || !compositionId || quantity < 1) {
      return onResult('Sélectionnez une demande, un bien, une composition et une quantité');
    }
    await performLink(demand.clients.id);
  }

  async function performLink(clientId) {
    setLinkSaving(true); 
    try { 
      // ✅ CORRECTION : URL sans "/link" à la fin
      await api.post(`/clients/${clientId}/properties`, { 
        propertyId, 
        compositionId, 
        quantity, 
        demandId: selectedDemand 
      }); 
      setSelectedDemand(''); 
      setPropertyId(''); 
      setCompositionId(''); 
      setQuantity(1); 
      setMissingFieldsInfo(null);
      onResult(`${quantity} unité(s) prise(s) et dossier créé`, 'success'); 
      await load(); 
    } catch (error) { 
      const data = error.response?.data;
      if (data?.missingFields?.length) {
        // Le profil client est incomplet : proposer de compléter les infos manquantes
        const collapsed = collapseMissingFields(data.missingFields);
        setMissingFieldsInfo({
          clientId: data.clientId || clientId,
          fields: collapsed,
          values: Object.fromEntries(collapsed.map(({ field }) => [field, '']))
        });
        onResult(data.error || 'Le profil du client est incomplet', 'error');
      } else {
        console.error('❌ [DemandForm] Erreur liaison:', error);
        onResult(data?.error || 'Mise en relation impossible'); 
      }
    } finally { 
      setLinkSaving(false); 
    } 
  }

  function updateMissingFieldValue(field, value) {
    setMissingFieldsInfo((prev) => prev ? { ...prev, values: { ...prev.values, [field]: value } } : prev);
  }

  async function submitMissingFields(event) {
    event.preventDefault();
    if (!missingFieldsInfo) return;
    setCompletingProfile(true);
    try {
      const payload = new FormData();
      for (const { field } of missingFieldsInfo.fields) {
        const key = field === 'fullName' ? 'fullName' : (FIELD_TO_FORM_KEY[field] || field);
        payload.append(key, missingFieldsInfo.values[field] || '');
      }
      await api.put(`/clients/${missingFieldsInfo.clientId}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onResult('Informations du client complétées', 'success');
      const clientId = missingFieldsInfo.clientId;
      setMissingFieldsInfo(null);
      await performLink(clientId);
    } catch (error) {
      console.error('❌ [DemandForm] Erreur complétion client:', error);
      onResult(error.response?.data?.error || 'Impossible de mettre à jour le client', 'error');
    } finally {
      setCompletingProfile(false);
    }
  }

  const filteredDemands = (demands || []).filter((demand) => 
    (typeFilter === 'all' || demand.demand_type === typeFilter) && 
    (statusFilter === 'all' || demand.status === statusFilter)
  );
  
  const selectedProperty = (properties || []).find((property) => property.id === propertyId);
  
  const compositions = (selectedProperty?.compositionAvailability || selectedProperty?.compositions || [])
    .filter((item) => Number(item.availableQuantity ?? item.available_quantity ?? 0) > 0)
    .map((item) => ({ 
      ...item, 
      availableQuantity: item.availableQuantity ?? item.available_quantity, 
      label: item.label || item.composition 
    }));
    
  const selectedComposition = compositions.find((item) => item.id === compositionId);

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <section>
      <form className="form-panel demand-form" onSubmit={submit}>
        <div className="form-grid">
          <label>
            Client
            <select 
              value={form.clientId} 
              onChange={(event) => setForm({ ...form, clientId: event.target.value })}
            >
              <option value="">Client non enregistré</option>
              {(clients || []).map((client) => (
                <option value={client.id} key={client.id}>
                  {client.fullName || client.name || `${client.first_name || ''} ${client.last_name || ''}`.trim() || `Client ${client.id}`}
                </option>
              ))}
            </select>
          </label>
          
          <label>
            <span className="label-text">Type de demande <b>*</b></span>
            <select 
              required 
              value={form.demandType} 
              onChange={(event) => setForm({ ...form, demandType: event.target.value })}
            >
              <option value="">Sélectionner</option>
              {demandTypes.map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
            </select>
          </label>
          
          <label>
            Montant éventuel
            <input 
              type="number" 
              min="0" 
              value={form.amount} 
              onChange={(event) => setForm({ ...form, amount: event.target.value })} 
            />
          </label>
        </div>
        
        <label>
          <span className="label-text">Description de la demande <b>*</b></span>
          <textarea 
            required 
            minLength="3" 
            rows="4" 
            value={form.description} 
            onChange={(event) => setForm({ ...form, description: event.target.value })} 
          />
        </label>
        
        <button className="primary" disabled={saving}>
          {saving ? 'Enregistrement...' : 'Enregistrer la demande'}
        </button>
      </form>
      
      <div className="form-panel link-panel">
        <div>
          <h3>Mettre une demande en relation</h3>
          <p className="muted">Choisissez le bien, la composition et la quantité.</p>
        </div>
        
        <label>
          Demande
          <select 
            value={selectedDemand} 
            onChange={(event) => { 
              setSelectedDemand(event.target.value); 
              setPropertyId(''); 
              setCompositionId(''); 
              setQuantity(1); 
            }}
          >
            <option value="">Sélectionner</option>
            {(demands || [])
              .filter((demand) => demand.clients?.id)
              .map((demand) => (
                <option value={demand.id} key={demand.id}>
                  {demand.clients.first_name} {demand.clients.last_name} · {demandTypes.find(([value]) => value === demand.demand_type)?.[1] || demand.demand_type}
                </option>
              ))}
          </select>
        </label>
        
        <label>
          Bien
          <select 
            value={propertyId} 
            onChange={(event) => { 
              setPropertyId(event.target.value); 
              setCompositionId(''); 
              setQuantity(1); 
            }}
          >
            <option value="">Sélectionner</option>
            {(properties || []).map((property) => (
              <option value={property.id} key={property.id}>
                {property.ownerName || property.owner || 'Propriétaire'} · {property.objective}
              </option>
            ))}
          </select>
        </label>
        
        <label>
          Composition
          <select 
            value={compositionId} 
            onChange={(event) => { 
              setCompositionId(event.target.value); 
              setQuantity(1); 
            }} 
            disabled={!selectedProperty || !compositions.length}
          >
            <option value="">
              {selectedProperty 
                ? (compositions.length ? 'Sélectionner' : 'Aucune composition disponible') 
                : 'Choisissez un bien'}
            </option>
            {compositions.map((item) => (
              <option value={item.id} key={item.id}>
                {item.label} · {item.availableQuantity}/{item.quantity}
              </option>
            ))}
          </select>
        </label>
        
        <label>
          Quantité
          <select 
            value={quantity} 
            onChange={(event) => setQuantity(Number(event.target.value))} 
            disabled={!selectedComposition}
          >
            {selectedComposition && Array.from(
              { length: selectedComposition.availableQuantity }, 
              (_, index) => (
                <option value={index + 1} key={index + 1}>
                  {index + 1} unité(s)
                </option>
              )
            )}
          </select>
        </label>
        
        <button 
          className="primary" 
          type="button" 
          disabled={linkSaving || !selectedDemand || !propertyId || !compositionId} 
          onClick={linkDemand}
        >
          {linkSaving ? 'Création du dossier...' : 'Mettre en relation'}
        </button>
      </div>
      
      <div className="table-panel">
        <div className="table-title">
          <h3>Demandes récentes</h3>
          <div className="demand-filters">
            <select 
              className="status-filter" 
              value={typeFilter} 
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="all">Tous les types</option>
              {demandTypes.map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
            </select>
            
            <select 
              className="status-filter" 
              value={statusFilter} 
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">Tous les statuts</option>
              {demandStatuses.map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>
        
        {filteredDemands.length ? (
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Demande</th>
                <th>Description</th>
                <th>Montant</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {filteredDemands.map((demand) => (
                <tr key={demand.id}>
                  <td>
                    {demand.clients 
                      ? `${demand.clients.first_name} ${demand.clients.last_name}` 
                      : 'Client non enregistré'}
                  </td>
                  <td>
                    {demandTypes.find(([value]) => value === demand.demand_type)?.[1] || demand.demand_type}
                  </td>
                  <td>{demand.description}</td>
                  <td>{demand.amount ? `${demand.amount} FCFA` : '—'}</td>
                  <td>
                    <select 
                      className="status-select" 
                      value={demand.status} 
                      onChange={(event) => updateStatus(demand.id, event.target.value)}
                    >
                      {demandStatuses.map(([value, label]) => (
                        <option value={value} key={value}>{label}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty text="Aucune demande ne correspond aux filtres." />
        )}
      </div>

      {missingFieldsInfo && (
        <div className="modal-overlay">
          <div className="modal-content missing-fields-modal">
            <h3>Compléter le profil du client</h3>
            <p className="muted">
              Ces informations sont obligatoires avant de mettre le client en relation en tant que locataire.
            </p>
            <form onSubmit={submitMissingFields}>
              {missingFieldsInfo.fields.map(({ field, label }) => (
                <label key={field}>
                  {label}
                  <input
                    required
                    type={FIELD_INPUT_TYPE[field] || 'text'}
                    value={missingFieldsInfo.values[field] || ''}
                    onChange={(event) => updateMissingFieldValue(field, event.target.value)}
                  />
                </label>
              ))}
              <div className="modal-actions">
                <button type="button" onClick={() => setMissingFieldsInfo(null)} disabled={completingProfile}>
                  Annuler
                </button>
                <button className="primary" type="submit" disabled={completingProfile}>
                  {completingProfile ? 'Enregistrement...' : 'Enregistrer et mettre en relation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .missing-fields-modal {
          background: #fff;
          border-radius: 8px;
          width: 90%;
          max-width: 480px;
          max-height: 85vh;
          overflow-y: auto;
          padding: 22px;
        }
        .missing-fields-modal h3 { margin: 0 0 6px 0; }
        .missing-fields-modal form { display: flex; flex-direction: column; gap: 12px; margin-top: 14px; }
        .missing-fields-modal label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: #52656b; }
        .missing-fields-modal input {
          padding: 9px 11px;
          border: 1px solid #d9d5ce;
          border-radius: 5px;
          font-size: 13px;
          font-weight: 400;
          background: #fbfaf8;
        }
        .missing-fields-modal .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 6px;
        }
        .missing-fields-modal .modal-actions button {
          padding: 9px 18px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          border: 1px solid #d9d5ce;
          background: #f8f9fa;
          color: #52656b;
        }
        .missing-fields-modal .modal-actions button.primary {
          background: #173b56;
          color: #fff;
          border: none;
        }
        .missing-fields-modal .modal-actions button:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>
    </section>
  );
}