import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';
import Loading from '../../components/common/Loading.jsx';

// ============================================================
// CONSTANTES
// ============================================================

const COMPANY_INFO = {
  name: 'SIGB',
  fullName: 'Société Immobilière de Gestion de Biens',
  logo: '/images/logo.png',
  phones: '(+225) 05 95 81 33 91 / 01 60 81 78 03',
  email: 'sigbcisecretariat@gmail.com',
  website: 'www.sigb-ci.com',
  address: 'Agboville, Côte d\'Ivoire',
  rccm: 'CI-AGB-01-2026-B1200003',
  director: 'KOUAMÉ Jean-Baptiste'
};

const contractTypes = [
  ['mandat_gestion', 'Mandat de gestion'],
  ['bail', 'Bail de location'],
  ['vente', 'Contrat de vente'],
  ['construction', 'Contrat de construction'],
  ['apport_affaires', 'Apport d\'affaires']
];

const statusOptions = [
  ['draft', 'Rédigé'],
  ['active', 'Actif'],
  ['pending_signature', 'En attente de signature'],
  ['signed', 'Signé'],
  ['expired', 'Expiré'],
];

function getContractStatusLabel(contract) {
  const status = contract.status || 'draft';
  const label = statusOptions.find(([value]) => value === status)?.[1] || 'Statut inconnu';
  if (status !== 'signed') return label;
  const isExpired = contract.end_date && new Date(contract.end_date) < new Date();
  return isExpired ? 'Signé · Expiré' : 'Signé · Actif';
}

const requiredFields = {
  mandat_gestion: ['propertyId', 'ownerId', 'startDate'],
  bail: ['propertyId', 'ownerId', 'tenantId', 'startDate', 'endDate', 'totalAmount'],
  vente: ['propertyId', 'ownerId', 'clientId', 'startDate', 'totalAmount'],
  construction: ['propertyId', 'clientId', 'startDate', 'totalAmount'],
  apport_affaires: ['clientId', 'totalAmount', 'commissionAmount']
};

const initialForm = {
  type: 'mandat_gestion',
  status: 'active',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  propertyId: '',
  ownerId: '',
  tenantId: '',
  clientId: '',
  totalAmount: '',
  commissionAmount: '',
  duration: '',
  paymentMethod: '',  
  repairThreshold: '',
  usageType: 'habitation',
  cautionAmount: '', 
  advanceAmount: '',
  signaturePlace: 'Agboville',
  apportType: 'non_exclusif',  
  exclusivityScope: '',        
  commissionRate: '',       
  paymentPeriod: '',            
  noticePeriod: '', 
  notes: ''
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

async function getApiErrorMessage(error, fallback) {
  const responseData = error.response?.data;
  if (responseData instanceof Blob) {
    try {
      const parsed = JSON.parse(await responseData.text());
      return parsed.error || parsed.message || fallback;
    } catch {
      return fallback;
    }
  }
  return responseData?.error || responseData?.message || fallback;
}

function generateContractReference(type) {
  const prefix = {
    mandat_gestion: 'MAND',
    bail: 'BAIL',
    vente: 'VENT',
    construction: 'CONST',
    apport_affaires: 'APP'
  }[type] || 'CTR';
  const date = new Date();
  const timestamp = Date.now().toString().slice(-6);
  return `${prefix}-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-${timestamp}`;
}

// ============================================================
// COMPOSANT PRINCIPAL
// ============================================================

export default function ContractPage({ onResult }) {
  const [contracts, setContracts] = useState([]);
  const [properties, setProperties] = useState([]);
  const [owners, setOwners] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [signatureContract, setSignatureContract] = useState(null);
  const [signatureImage, setSignatureImage] = useState('');
  const [signatureSaving, setSignatureSaving] = useState(false);
  const [signaturePadKey, setSignaturePadKey] = useState(0);

  // ============================================================
  // CHARGEMENT DES DONNÉES
  // ============================================================

  async function load() {
    setLoading(true);
    try {
      const [contractResponse, propertyResponse, ownerResponse, tenantResponse, clientResponse] = await Promise.all([
        api.get('/contracts'),
        api.get('/properties'),
        api.get('/owners'),
        api.get('/tenants'),
        api.get('/clients')
      ]);
      
      const normalizeArray = (response, key) => {
        const data = response.data || response;
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.data)) return data.data;
        if (Array.isArray(data?.[key])) return data[key];
        return [];
      };
      
      setContracts(normalizeArray(contractResponse, 'contracts'));
      setProperties(normalizeArray(propertyResponse, 'properties'));
      setOwners(normalizeArray(ownerResponse, 'owners'));
      setTenants(normalizeArray(tenantResponse, 'tenants'));
      setClients(normalizeArray(clientResponse, 'clients'));
    } catch (error) {
      console.error('❌ Erreur:', error);
      onResult(error.response?.data?.error || error.message || 'Impossible de charger les données');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // ============================================================
  // FILTRAGE
  // ============================================================

  const visibleContracts = useMemo(() => {
    if (!Array.isArray(contracts)) return [];
    let filtered = contracts;
    if (filter !== 'all') filtered = filtered.filter((c) => c.status === filter);
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter((c) =>
        (c.reference || '').toLowerCase().includes(search) ||
        displayName(c.tenants).toLowerCase().includes(search) ||
        displayName(c.clients).toLowerCase().includes(search) ||
        displayName(c.owners).toLowerCase().includes(search)
      );
    }
    return filtered;
  }, [contracts, filter, searchTerm]);

  // ============================================================
  // GESTION DU FORMULAIRE
  // ============================================================

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function selectProperty(event) {
    const propertyId = event.target.value;
    const property = (properties || []).find((item) => item.id === propertyId);
    setForm((prev) => ({ ...prev, propertyId, ownerId: property?.owner_id || '' }));
  }

  // ============================================================
  // TÉLÉCHARGER ET IMPRIMER LE CONTRAT
  // ============================================================

  function generateContractDocumentHTML(contract) {
    const contractTypeLabel = contractTypes.find(([v]) => v === contract.contract_type)?.[1] || contract.contract_type;
    const ownerName = displayName(contract.owners);
    const tenantName = contract.tenants ? displayName(contract.tenants) : '';
    const clientName = contract.clients ? displayName(contract.clients) : '';
    const propertyRef = contract.properties?.reference || '—';
    const propertyAddress = contract.properties?.address || '—';
    const propertyType = contract.properties?.property_type || '—';
    
    return `<!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Contrat ${contract.reference || contract.id} - SIGB</title>
      <style>
        @page { size: A4 portrait; margin: 15mm; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; line-height: 1.7; font-size: 12px; color: #333; max-width: 700px; margin: 0 auto; }
        .header-logo { display: flex; align-items: center; gap: 15px; border-bottom: 2px solid #1a5276; padding-bottom: 10px; margin-bottom: 15px; }
        .logo { width: 60px; height: 60px; object-fit: contain; border-radius: 50%; border: 2px solid #1a5276; padding: 3px; }
        .company-name { font-size: 13px; font-weight: bold; color: #1a5276; }
        .company-detail { font-size: 10px; color: #59666b; }
        .title { text-align: center; font-weight: bold; font-size: 14px; margin: 15px 0; color: #1a5276; }
        .section-bold { font-weight: bold; margin-top: 15px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 8px 0; }
        .info-item { padding: 6px 10px; background: #f8f9fa; border: 1px solid #e0e0e0; border-radius: 4px; font-size: 11px; }
        .signatures { display: flex; justify-content: space-between; margin-top: 40px; text-align: center; }
        .signature-block { flex: 1; }
        .signature-line { margin-top: 50px; border-top: 1px solid #333; padding-top: 5px; }
      </style>
    </head>
    <body>
      <div class="header-logo">
        <img src="${COMPANY_INFO.logo}" alt="SIGB" class="logo" onerror="this.style.display='none'"/>
        <div>
          <p class="company-name">SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)</p>
          <p class="company-detail">SARL - Siège social : ${COMPANY_INFO.address}</p>
          <p class="company-detail">RCCM N° ${COMPANY_INFO.rccm} ; Contacts : ${COMPANY_INFO.phones}</p>
        </div>
      </div>
      
      <p class="title">${contractTypeLabel}</p>
      <p class="section-bold">ENTRE LES SOUSSIGNÉS :</p>
      
      ${contract.owners ? `
      <p class="section-bold">LE MANDANT / BAILLEUR / VENDEUR :</p>
      <div class="info-grid">
        <div class="info-item"><strong>Nom :</strong> ${ownerName}</div>
        <div class="info-item"><strong>Téléphone :</strong> ${contract.owners.phone || '—'}</div>
        <div class="info-item"><strong>Adresse :</strong> ${contract.owners.address || '—'}</div>
        <div class="info-item"><strong>Pièce d'identité :</strong> ${contract.owners.id_card_number || '—'}</div>
      </div>` : ''}
      
      ${contract.tenants ? `
      <p class="section-bold">LE LOCATAIRE :</p>
      <div class="info-grid">
        <div class="info-item"><strong>Nom :</strong> ${tenantName}</div>
        <div class="info-item"><strong>Téléphone :</strong> ${contract.tenants.phone || '—'}</div>
        <div class="info-item"><strong>Email :</strong> ${contract.tenants.email || '—'}</div>
      </div>` : ''}
      
      ${contract.clients ? `
      <p class="section-bold">LE CLIENT / ACHETEUR :</p>
      <div class="info-grid">
        <div class="info-item"><strong>Nom :</strong> ${clientName}</div>
        <div class="info-item"><strong>Téléphone :</strong> ${contract.clients.phone || '—'}</div>
        <div class="info-item"><strong>Email :</strong> ${contract.clients.email || '—'}</div>
      </div>` : ''}
      
      <p class="section-bold">ARTICLE 2 : DÉSIGNATION DU BIEN</p>
      <div class="info-grid">
        <div class="info-item"><strong>Référence :</strong> ${propertyRef}</div>
        <div class="info-item"><strong>Adresse :</strong> ${propertyAddress}</div>
        <div class="info-item"><strong>Type :</strong> ${propertyType}</div>
      </div>
      
      <p class="section-bold">ARTICLE 3 : DURÉE</p>
      <div class="info-grid">
        <div class="info-item"><strong>Date de début :</strong> ${formatDate(contract.start_date)}</div>
        <div class="info-item"><strong>Date de fin :</strong> ${formatDate(contract.end_date) || '—'}</div>
      </div>
      
      <p class="section-bold">ARTICLE 7 : MONTANTS</p>
      <div class="info-grid">
        <div class="info-item"><strong>Montant total :</strong> ${formatAmount(contract.total_amount)}</div>
        ${contract.commission_amount > 0 ? `<div class="info-item"><strong>Commission agence :</strong> ${formatAmount(contract.commission_amount)}</div>` : ''}
        ${contract.agent_commission > 0 ? `<div class="info-item"><strong>Commission agent :</strong> ${formatAmount(contract.agent_commission)}</div>` : ''}
      </div>
      
      <div class="signatures">
        <div class="signature-block">
          <p><strong>LE MANDANT</strong></p>
          <p class="signature-line">Signature</p>
        </div>
        <div class="signature-block">
          <p><strong>LE MANDATAIRE (SIGB)</strong></p>
          <p style="font-size: 10px;">${COMPANY_INFO.director}, DG</p>
          <p class="signature-line">Signature</p>
        </div>
      </div>
    </body>
    </html>`;
  }

  async function downloadUnsignedContract(contract) {
    try {
      const response = await api.get(`/contracts/${contract.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Contrat_${contract.reference || contract.id}_original.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onResult?.('Contrat original téléchargé', 'success');
    } catch (error) {
      onResult?.(await getApiErrorMessage(error, 'Téléchargement impossible'));
    }
  }

  async function sendContractToClient(contract) {
    try {
      const response = await api.post(`/contract-signatures/contracts/${contract.id}/send-client`);
      const result = response.data.data || response.data;
      if (result.whatsappLink) window.open(result.whatsappLink, '_blank', 'noopener,noreferrer');
      onResult?.(result.whatsappLink ? 'Lien préparé pour WhatsApp et e-mail' : 'Contrat envoyé au client', 'success');
    } catch (error) {
      onResult?.(await getApiErrorMessage(error, 'Envoi au client impossible'));
    }
  }

  async function openContractPdf(contract, action) {
    try {
      const response = await api.get(`/contracts/${contract.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const pdfWindow = window.open(url, '_blank', 'width=1000,height=800');
      if (!pdfWindow) {
        URL.revokeObjectURL(url);
        onResult?.('La fenêtre a été bloquée par le navigateur');
        return;
      }
      if (action === 'print') {
        pdfWindow.addEventListener('load', () => pdfWindow.print(), { once: true });
      }
    } catch (error) {
      onResult?.(await getApiErrorMessage(error, 'Ouverture du contrat impossible'));
    }
  }

  async function exportContract(mode) {
    if (!signatureContract) return;
    if (!signatureImage) {
      onResult?.('Veuillez signer dans la zone prévue avant de continuer');
      return;
    }

    setSignatureSaving(true);
    try {
      const response = await api.post(`/contracts/${signatureContract.id}/download`, { signatureImage }, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      if (mode === 'print') {
        const printWindow = window.open(url, '_blank', 'width=1000,height=800');
        if (!printWindow) onResult?.('La fenêtre d’impression a été bloquée par le navigateur');
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = `Contrat_${signatureContract.reference || signatureContract.id}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        onResult?.('Contrat PDF signé téléchargé', 'success');
      }
      setSignatureContract(null);
    } catch (error) {
      onResult?.(error.response?.data?.error || 'Génération du PDF impossible');
    } finally {
      setSignatureSaving(false);
    }
  }

  // ============================================================
  // SOUMISSION
  // ============================================================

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

      const reference = generateContractReference(form.type);
      
      const payload = {
        reference,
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
        agent_commission: 0,
        notes: form.notes || null
      };

      await api.post('/contracts', payload);
      setForm(initialForm);
      setOpen(false);
      onResult('Contrat créé avec succès', 'success');
      await load();
    } catch (error) {
      console.error('❌ Erreur soumission:', error);
      onResult(error.response?.data?.error || 'Création du contrat impossible');
    } finally {
      setSaving(false);
    }
  }

  const activeCount = (contracts || []).filter((c) => c.status === 'active').length;
  const totalAmount = (contracts || []).reduce((sum, c) => sum + (Number(c.total_amount) || 0), 0);

  if (loading) return <Loading />;

  // ============================================================
  // RENDU
  // ============================================================

  return (
    <section className="contracts-page">
      <div className="section-actions page-tools contract-toolbar">
          <label className="contract-search">
            <span>Rechercher</span>
            <input type="search" placeholder="Référence, partie ou bien" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="search-input" />
          </label>
          <select className="status-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tous les statuts</option>
            {statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button className="primary contract-new-button" onClick={() => setOpen(!open)}>{open ? 'Fermer' : 'Nouveau contrat'}</button>
      </div>

      <div className="contract-metrics">
        <div className="contract-metric-total"><span>Contrats suivis</span><strong>{contracts.length}</strong><small>dans le registre</small></div>
        <div className="contract-metric-active"><span>Actifs ou signés</span><strong>{activeCount}</strong><small>suivis actuellement</small></div>
        <div className="contract-metric-amount"><span>Montant engagé</span><strong>{formatAmount(totalAmount)}</strong><small>valeur cumulée</small></div>
      </div>

      {open && (
        <form className="contract-create-form" onSubmit={submit}>
          <div className="contract-form-heading">
            <div>
              <p className="eyebrow">NOUVEAU DOSSIER</p>
              <h3>Créer un contrat</h3>
            </div>
          </div>

          <div className="quick-select-bar">
            <label>Type de contrat *
              <select name="type" value={form.type} onChange={updateForm}>
                {contractTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>Statut
              <select name="status" value={form.status} onChange={updateForm}>
                {statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>

          {/* ============================================================
              MANDAT DE GESTION - TEXTE INTÉGRAL COMPLET
              ============================================================ */}
          {form.type === 'mandat_gestion' && (
            <div className="contract-document">
              
              {/* EN-TÊTE AVEC LOGO */}
              <div className="contract-header-logo">
                <img src={COMPANY_INFO.logo} alt="SIGB Logo" className="contract-logo" onError={(e) => { e.target.style.display = 'none'; }} />
                <div className="contract-header-info">
                  <p className="contract-company-name">SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)</p>
                  <p className="contract-company-detail">Société à Responsabilité Limitée (SARL), Siège social : {COMPANY_INFO.address}</p>
                  <p className="contract-company-detail">RCCM N° {COMPANY_INFO.rccm} ; Contacts : {COMPANY_INFO.phones}</p>
                </div>
              </div>

              <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', margin: '15px 0' }}>
                MANDAT DE GESTION IMMOBILIÈRE<br/>
                <span style={{ fontSize: '11px' }}>(Gestion locative d'immeuble à usage d'habitation)</span>
              </p>

              <p style={{ fontWeight: 'bold', textAlign: 'center' }}>ENTRE LES SOUSSIGNÉS</p>
              <hr style={{ border: '1px solid #ccc', margin: '20px 0' }} />

              {/* LE MANDANT */}
              <p><strong>LE MANDANT (le Propriétaire) :</strong></p>
              <div className="inline-fields">
                <label className="inline-label">Nom et prénoms :
                  <select name="ownerId" value={form.ownerId} onChange={updateForm} required>
                    <option value="">Sélectionner le propriétaire</option>
                    {(owners || []).map((owner) => <option key={owner.id} value={owner.id}>{displayName(owner)}</option>)}
                  </select>
                </label>
                <label className="inline-label">Né(e) le / à :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.created_at?.slice(0, 10) || ''} disabled />
                </label>
                <label className="inline-label">Pièce d'identité N° :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.id_card_number || ''} disabled />
                </label>
                <label className="inline-label">Domicile / Adresse :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.address || ''} disabled />
                </label>
                <label className="inline-label">Téléphone :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.phone || ''} disabled />
                </label>
              </div>
              <p><em>Ci-après dénommé « le Mandant » ou « le Propriétaire », d'une part,</em></p>
              <hr style={{ border: '1px solid #ccc', margin: '20px 0' }} />
              <p style={{ fontWeight: 'bold', textAlign: 'center' }}>ET</p>
              <hr style={{ border: '1px solid #ccc', margin: '20px 0' }} />

              {/* LE MANDATAIRE */}
              <p><strong>LE MANDATAIRE (le Gestionnaire) :</strong></p>
              <p style={{ fontSize: '11px', lineHeight: '1.6' }}>
                La société <strong> SIGB (Société Immobilière de Gestions de Biens)</strong>, Société à Responsabilité Limitée (SARL) de droit ivoirien,<br/>
                Immatriculée au Registre du Commerce et du Crédit Mobilier sous le N° <strong>{COMPANY_INFO.rccm} </strong>,<br/>
                Ayant son siège social à {COMPANY_INFO.address}, Contacts : {COMPANY_INFO.phones},<br/>
                Représentée aux fins des présentes par Monsieur <strong>{COMPANY_INFO.director}</strong>, agissant en qualité de Directeur Général,
                disposant à cet effet de tous pouvoirs nécessaires en vertu de la loi et des statuts de la société. <br/>
                <i>Ci-après dénommée « le Mandataire » ou « SIGB », d'autre part.</i>
              </p>
              <hr style={{ border: '1px solid #ccc', margin: '20px 0' }} />
              <p style={{ fontSize: '11px' }}>
                <i>Le Mandant et le Mandataire étant ci-après désignés ensemble « les Parties » et individuellement « une Partie ».</i>
              </p>

              {/* PRÉAMBULE */}
              <p style={{ fontWeight: 'bold', marginTop: '15px' }}>PRÉAMBULE ET VISAS</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent mandat de gestion immobilière (ci-après « le Mandat ») est conclu et sera interprété conformément :<br/>
                — Aux articles 1984 et suivants du Code civil applicable en Côte d'Ivoire, relatifs au contrat de mandat ;<br/>
                — À la Loi n°2018-575 du 13 juin 2018 relative au bail à usage d'habitation ;<br/>
                — À la Loi n°2019-576 du 26 juin 2019 instituant le Code de la Construction et de l'Habitat ;<br/>
                — À l'Acte uniforme OHADA portant droit commercial général, notamment ses dispositions relatives aux intermédiaires de commerce et au mandat commercial ;<br/>
                — À la Loi n°2019-574 du 26 juin 2019 portant Code pénal ivoirien, notamment ses articles 467, 468, 470 et 401, relatifs à l'abus de confiance et à ses 
                circonstances aggravantes lorsqu'il est commis par un mandataire ;<br/>
                — Aux usages et pratiques professionnelles en matière de gestion locative en République de Côte d'Ivoire.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
               Il est exposé préalablement ce qui suit :
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Mandant déclare et garantit être seul et légitime propriétaire du bien immobilier ci-après désigné, disposer de la 
                pleine capacité juridique pour conclure le présent Mandat, et que ledit bien est libre de toute occupation contestée, 
                de tout litige en cours et de toute inscription hypothécaire ou saisie de nature à faire obstacle à sa location. SIGB, 
                société spécialisée dans la gestion immobilière, déclare disposer des moyens humains et matériels nécessaires à 
                l'exécution loyale et diligente du présent Mandat, qu'elle accepte aux conditions ci-après arrêtées d'un commun accord.
              </p>
              <p style={{ fontWeight: 'bold', marginTop: '15px' }}>CECI EXPOSÉ, IL A ÉTÉ CONVENU ET ARRÊTÉ CE QUI SUIT :</p>

              {/* ARTICLE 1 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 1 : OBJET DU MANDAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Mandant confie à SIGB, qui l'accepte, un mandat de gestion locative portant sur le bien immobilier décrit à l'Article 
                2 ci-après, comprenant notamment : la recherche et la sélection de locataires, la rédaction et le suivi du ou des 
                contrats de bail, l'encaissement des loyers et charges, le reversement des sommes dues au Mandant, la gestion des 
                réparations et pannes courantes, la reddition de comptes, ainsi que la représentation du Mandant dans ses 
                rapports courants avec le(s) locataire(s), dans les limites et selon les modalités fixées par le présent Mandat.
              </p>

              {/* ARTICLE 2 - DÉSIGNATION DU BIEN */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>ARTICLE 2 : DÉSIGNATION DU BIEN</p>
              <p style={{ fontSize: '10px' }}>Le bien immobilier objet du présent mandat (ci-après « le Bien ») est désigné comme suit :</p>
              <div className="inline-fields">
                <label className="inline-label">Bien concerné :
                  <select name="propertyId" value={form.propertyId} onChange={selectProperty} required>
                    <option value="">Sélectionner le bien</option>
                    {(properties || []).map((property) => <option key={property.id} value={property.id}>{property.reference || property.address}</option>)}
                  </select>
                </label>
                <label className="inline-label">— Nature du bien :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.property_type || ''} disabled />
                </label>
                <label className="inline-label">— Situation géographique :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.address || ''} disabled />
                </label>
                <label className="inline-label">— Références cadastrales (lot, îlot, lotissement, titre foncier) :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.cadastral_number || properties.find(p => p.id === form.propertyId)?.ilot || properties.find(p => p.id === form.propertyId)?.lot || ''} disabled />
                </label>
                <label className="inline-label">— Consistance :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.composition || properties.find(p => p.id === form.propertyId)?.description || ''} disabled />
                </label>
              </div>
              <p style={{ fontSize: '10px' }}>
                Un état des lieux contradictoire et un inventaire descriptif du Bien seront établis avant toute mise en location et annexés au présent Mandat, dont ils font partie intégrante.
              </p>

              {/* ARTICLE 3 - DURÉE */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>ARTICLE 3 : DURÉE DU MANDAT</p>
              <div className="inline-fields">
                <label className="inline-label">Le présent Mandat est conclu pour une durée de 
                  <input type="text" name="duration" value={form.duration} onChange={updateForm} />
                </label>
                <label className="inline-label">, à compter du :
                  <input type="date" name="startDate" value={form.startDate} onChange={updateForm} required />
                </label>
              </div>
              <p style={{ fontSize: '10px' }}>
                Il se renouvelle ensuite par tacite reconduction, pour des périodes successives de même durée, sauf dénonciation par l'une des Parties notifiée à l'autre par écrit au moins trente (30) jours avant chaque échéance.
              </p>

              {/* ARTICLE 4 - ÉTENDUE DES POUVOIRS DU MANDATAIRE */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>ARTICLE 4 : ÉTENDUE DES POUVOIRS DU MANDATAIRE</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent Mandat est consenti à titre{' '}
                <input 
                  type="text" 
                  name="mandateTitle" 
                  value={form.mandateTitle || ''} 
                  onChange={updateForm}
                  style={{ 
                    display: 'inline-block', 
                    width: '150px', 
                    border: '1px solid #ccc', 
                    borderRadius: '4px',
                    fontSize: '10px', 
                    padding: '4px 8px', 
                    background: '#fff',
                    textAlign: 'left',
                    margin: '0 4px'
                  }} 
                />. Dans le cadre de sa mission, SIGB a qualité pour, au nom et pour le compte du Mandant : rechercher et sélectionner des candidats locataires, signer les contrats de bail et leurs avenants, délivrer quittances et reçus de loyer, recevoir les préavis et notifications adressés par le(s) locataire(s), engager les diligences de recouvrement amiable en cas d'impayé, et représenter le Mandant devant toute administration ou organisme utile à la gestion courante du Bien.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Toute action en justice, toute transaction, toute résiliation anticipée du bail à l'initiative du bailleur ou toute cession du Bien demeure subordonnée à l'accord écrit et préalable du Mandant, sauf urgence dûment justifiée.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB ne peut se substituer un tiers dans l'exécution du présent Mandat (sous-mandat) sans l'accord écrit préalable du Mandant, sans préjudice de son droit de recourir à ses propres salariés ou prestataires pour l'exécution matérielle de ses prestations (entretien, réparations, etc.).
              </p>

              {/* ARTICLE 5 - OBLIGATIONS DU MANDATAIRE (SIGB) */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>ARTICLE 5 : OBLIGATIONS DU MANDATAIRE (SIGB)</p>

              {/* 5.1. Gestion locative */}
              <p style={{ fontSize: '10px', fontWeight: 'bold', marginTop: '10px' }}>5.1. Gestion locative</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                — Rechercher, sélectionner et proposer au Mandant un ou plusieurs locataires solvables pour le Bien ;<br/>
                — Établir le contrat de bail conformément à la loi n°2018-575 du 13 juin 2018 et en assurer la conservation ;<br/>
                — Procéder à l'état des lieux d'entrée et de sortie du ou des locataires, contradictoirement avec ceux-ci ;<br/>
                — Assurer le suivi courant de la relation locative (rappels, correspondances, mises en demeure en cas de besoin).
              </p>

              {/* 5.2. Encaissement et reversement des loyers */}
              <p style={{ fontSize: '10px', fontWeight: 'bold', marginTop: '10px' }}>5.2. Encaissement et reversement des loyers</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                — SIGB encaisse, pour le compte du Mandant, les loyers dus par le(s) locataire(s) occupant effectivement le Bien ;<br/>
                — SIGB reverse au Mandant le montant du loyer net de commission, au plus tard le 10 (dix) ou le 11 (onze) de chaque mois, selon le calendrier arrêté entre les Parties ;<br/>
                — Le reversement s'effectue par{' '}
                <input 
                  type="text" 
                  name="paymentMethod" 
                  value={form.paymentMethod || ''} 
                  onChange={updateForm} 
                  style={{ 
                    display: 'inline-block', 
                    width: '150px', 
                    border: '1px solid #ccc', 
                    borderRadius: '4px',
                    fontSize: '10px', 
                    padding: '4px 8px', 
                    background: '#fff',
                    textAlign: 'left',
                    margin: '0 4px'
                  }} 
                />, accompagné d'un décompte détaillé (loyer encaissé, commission prélevée, dépenses de réparation le cas échéant).
              </p>

              {/* 5.3. Gestion des réparations et pannes */}
              <p style={{ fontSize: '10px', fontWeight: 'bold', marginTop: '10px' }}>5.3. Gestion des réparations et pannes</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                — SIGB assure le suivi et la coordination des réparations locatives courantes et des pannes signalées par le(s) locataire(s) ;<br/>
                — Les réparations locatives (menues réparations et entretien courant, à la charge du locataire selon le Code civil et la loi n°2018-575) sont distinguées des grosses réparations (à la charge du Mandant en sa qualité de propriétaire) ;<br/>
                — Pour toute dépense de réparation dépassant{' '}
                <input 
                  type="number" 
                  name="repairThreshold" 
                  value={form.repairThreshold || ''} 
                  onChange={updateForm} 
                  style={{ 
                    display: 'inline-block', 
                    width: '120px', 
                    border: '1px solid #ccc', 
                    borderRadius: '4px',
                    fontSize: '10px', 
                    padding: '4px 8px', 
                    background: '#fff',
                    textAlign: 'left',
                    margin: '0 4px'
                  }} 
                /> F CFA, SIGB recueille l'accord préalable du Mandant, sauf urgence avérée menaçant l'intégrité du Bien ou la sécurité des occupants, auquel cas SIGB en informe le Mandant dans les meilleurs délais et lui en rend compte, justificatifs à l'appui.
              </p>

              {/* ARTICLE 6 - GARANTIE DE PAIEMENT DU LOYER PENDANT L'OCCUPATION */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 6 : GARANTIE DE PAIEMENT DU LOYER PENDANT L'OCCUPATION
              </p>

              {/* 6.1. Principe de la garantie */}
              <p style={{ fontSize: '10px', fontWeight: 'bold', marginTop: '10px' }}>6.1. Principe de la garantie</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                Tant qu'un locataire occupe effectivement le Bien dans le cadre d'un contrat de bail en cours, SIGB garantit au Mandant le versement mensuel du loyer convenu, que ce loyer ait ou non été effectivement recouvré auprès du locataire. En conséquence, si SIGB ne parvient pas à percevoir le loyer d'un locataire présent dans les lieux, SIGB reste tenue de reverser au Mandant, à la date prévue à l'Article 5.2, le montant du loyer dû, à charge pour SIGB de poursuivre ensuite le recouvrement auprès du locataire défaillant, par tout moyen légal utile (mise en demeure, procédure de recouvrement, résiliation du bail, expulsion dans les conditions légales).
              </p>

              {/* 6.2. Fondement et portée */}
              <p style={{ fontSize: '10px', fontWeight: 'bold', marginTop: '10px' }}>6.2. Fondement et portée</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                Cette garantie constitue un engagement propre de SIGB au titre de sa prestation de gestion et ne dispense pas le locataire de son obligation de paiement du loyer, ni SIGB de son droit de recouvrement contre celui-ci. Elle ne saurait être assimilée à une garantie d'assurance au sens des textes régissant les entreprises d'assurance, mais constitue un engagement contractuel de gestion pris par SIGB envers le Mandant, dont l'inexécution engage la responsabilité contractuelle de SIGB dans les conditions de droit commun.
              </p>

              {/* 6.3. Fin de la garantie en cas de vacance locative */}
              <p style={{ fontSize: '10px', fontWeight: 'bold', marginTop: '10px' }}>6.3. Fin de la garantie en cas de vacance locative</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                La garantie visée au présent article cesse de plein droit dès lors que le Bien est libéré de toute occupation, c'est-à-dire lorsqu'aucun locataire n'occupe le Bien (logement vacant), qu'il s'agisse d'un départ du locataire, d'une résiliation du bail, d'une expulsion ou de toute autre cause de libération des lieux. Pendant la période de vacance locative, SIGB n'est redevable d'aucun loyer envers le Mandant, celui-ci ne pouvant lui être dû en l'absence d'occupant générant un revenu locatif. SIGB s'engage néanmoins à mettre en œuvre toute diligence utile pour trouver un nouveau locataire dans les meilleurs délais et à en informer le Mandant.
              </p>

              {/* ARTICLE 7 - RÉMUNÉRATION DU MANDATAIRE ET COMMISSION DE GESTION */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 7 : RÉMUNÉRATION DU MANDATAIRE ET COMMISSION DE GESTION
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                En contrepartie de ses prestations, SIGB perçoit une commission de gestion fixée à dix pour cent (10 %) du montant du loyer mensuel encaissé au titre du Bien. Cette commission est prélevée directement par SIGB sur le loyer perçu, préalablement à tout reversement au Mandant. Elle est due pour chaque mois durant lequel le Bien est effectivement loué, c'est-à-dire occupé par un locataire. Aucune commission n'est due pendant les périodes de vacance locative visées à l'Article 6.3.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Toute prestation complémentaire non prévue au présent Mandat (travaux importants, contentieux judiciaire, expertise, mise en location après vacance prolongée) fait l'objet d'un accord et d'une rémunération distincts entre les Parties, formalisés par avenant écrit.
              </p>
              

              {/* ARTICLE 8 - OBLIGATIONS DU MANDANT (LE PROPRIÉTAIRE) */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 8 : OBLIGATIONS DU MANDANT (LE PROPRIÉTAIRE)
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                — Remettre à SIGB une copie du titre de propriété ou de tout document attestant de ses droits sur le Bien, ainsi que toute pièce nécessaire à l'établissement du bail ;<br/>
                — Délivrer le Bien en bon état d'usage et de réparation, conformément à l'article 21 de la loi n°2018-575 du 13 juin 2018 ;<br/>
                — Prendre en charge les grosses réparations nécessaires et urgentes incombant au propriétaire selon le droit commun des baux ;<br/>
                — S'abstenir de traiter directement avec le(s) locataire(s) pour toute question relevant de la gestion locative sans en informer SIGB, sauf cas d'urgence ;<br/>
                — Informer SIGB, par écrit et sans délai, de toute décision affectant le Bien (vente, donation, mise en garantie, succession) susceptible d'avoir une incidence sur le présent Mandat ;<br/>
                — Régler à SIGB, le cas échéant, les avances de fonds justifiées engagées pour des réparations urgentes conformément à l'Article 5.3.
              </p>

              {/* ARTICLE 9 - SORT DES DÉPÔTS DE GARANTIE */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 9 : SORT DES DÉPÔTS DE GARANTIE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le dépôt de garantie versé par le locataire à la conclusion du bail, dans la limite légale de deux (2) mois de loyer, est conservé par SIGB pendant toute la durée de la location et affecté à la couverture d'éventuelles dégradations locatives ou impayés constatés à la sortie du locataire. Il est restitué au locataire, déduction faite des sommes légitimement dues, dans les conditions prévues par le contrat de bail et la loi n°2018-575 du 13 juin 2018. En fin de Mandat, le solde de tout dépôt de garantie en cours est transféré au Mandant ou au nouveau mandataire désigné par celui-ci.
              </p>

              {/* ARTICLE 10 - FRAIS ET DROITS D'ENREGISTREMENT */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 10 : FRAIS ET DROITS D'ENREGISTREMENT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Les frais et droits d'enregistrement du contrat de bail auprès de l'administration fiscale sont supportés conformément à la réglementation fiscale en vigueur, sauf répartition différente convenue entre le Mandant, SIGB et le locataire, consignée dans le contrat de bail correspondant.
              </p>

              {/* ARTICLE 11 - REDDITION DE COMPTES */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 11 : REDDITION DE COMPTES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB tient à la disposition du Mandant un état récapitulatif mensuel des loyers encaissés, des commissions prélevées et des dépenses engagées pour le compte du Bien. Un état annuel de gestion récapitulatif est en outre communiqué au Mandant au plus tard le 31 janvier de l'année suivante. Le Mandant dispose d'un droit de consultation, sur simple demande écrite, de l'ensemble des pièces justificatives se rapportant à la gestion du Bien.
              </p>

              {/* ARTICLE 12 - RESPONSABILITÉ ET SANCTIONS */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 12 : RESPONSABILITÉ ET SANCTIONS
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB agit en qualité de mandataire au sens des articles 1984 et suivants du Code civil et répond de sa gestion envers le Mandant avec la diligence d'un professionnel avisé de la gestion immobilière. Conformément aux dispositions de la loi n°2019-574 du 26 juin 2019 portant Code pénal ivoirien, notamment ses articles 467 et 401, tout détournement, dissipation ou usage abusif, par SIGB, des fonds ou valeurs remis en sa qualité de mandataire est constitutif du délit d'abus de confiance, aggravé du fait de la qualité de mandataire de son auteur, et expose son auteur aux peines y afférentes, sans préjudice de la résiliation immédiate du présent Mandat et de toute action en réparation du préjudice subi par le Mandant.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Réciproquement, SIGB ne saurait être tenue responsable des conséquences dommageables résultant de déclarations inexactes ou incomplètes du Mandant, d'un vice caché du Bien non signalé, ou d'une inexécution par le Mandant de ses propres obligations au titre du présent Mandat.
              </p>

              {/* ARTICLE 13 - ASSURANCES */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 13 : ASSURANCES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Il appartient au Mandant de souscrire et maintenir en vigueur une police d'assurance multirisque habitation couvrant le Bien contre l'incendie, les dégâts des eaux et les autres risques usuels. SIGB déclare être couverte, pour son activité de gestion immobilière, par une assurance de responsabilité civile professionnelle. SIGB peut, sur demande et moyennant rémunération distincte, accompagner le Mandant dans les démarches de souscription ou de déclaration de sinistre.
              </p>

              {/* ARTICLE 14 - FORCE MAJEURE */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 14 : FORCE MAJEURE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Aucune des Parties ne pourra être tenue responsable envers l'autre d'un manquement à ses obligations résultant d'un cas de force majeure tel que défini par le droit ivoirien (catastrophe naturelle, émeute, décision de l'autorité publique, etc.), sous réserve d'en informer l'autre Partie dans les meilleurs délais et de reprendre l'exécution du Mandat dès la cessation de l'évènement.
              </p>

              {/* ARTICLE 15 - RÉSILIATION DU MANDAT */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 15 : RÉSILIATION DU MANDAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                — Par accord amiable des Parties, à tout moment ;<br/>
                — Par dénonciation unilatérale moyennant un préavis écrit de trente (30) jours, sous réserve du règlement des comptes en cours (loyers encaissés non reversés, commissions dues, dépenses avancées) ;<br/>
                — De plein droit, en cas de manquement grave de l'une des Parties à ses obligations, non réparé dans un délai de quinze (15) jours suivant une mise en demeure restée infructueuse ;<br/>
                — En cas de vente du Bien par le Mandant, sous réserve d'un préavis raisonnable permettant à SIGB d'organiser la fin de la gestion et la restitution des documents et fonds au Mandant ou à son ayant droit.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                À l'issue du Mandat, quelle qu'en soit la cause, SIGB restitue au Mandant l'ensemble des documents relatifs au Bien (bail, états des lieux, pièces justificatives) et lui rend compte de sa gestion dans un délai de quinze (15) jours, accompagné du solde de tout compte.
              </p>

              {/* ARTICLE 16 - CONFIDENTIALITÉ ET PROTECTION DES DONNÉES */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 16 : CONFIDENTIALITÉ ET PROTECTION DES DONNÉES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Chaque Partie s'engage à garder confidentielles les informations à caractère personnel ou commercial dont elle aurait connaissance dans le cadre du présent Mandat, et à ne les utiliser qu'aux fins de son exécution, dans le respect de la réglementation ivoirienne applicable à la protection des données à caractère personnel.
              </p>

              {/* ARTICLE 17 - NON-RENONCIATION ET DIVISIBILITÉ */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 17 : NON-RENONCIATION ET DIVISIBILITÉ
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le fait pour l'une des Parties de ne pas se prévaloir, à un moment donné, d'un manquement de l'autre Partie à l'une quelconque des obligations visées au présent Mandat ne saurait être interprété comme une renonciation à s'en prévaloir ultérieurement. Si l'une des clauses du présent Mandat est déclarée nulle ou inapplicable, les autres clauses conservent leur plein effet, les Parties s'efforçant de remplacer la clause invalidée par une clause d'effet équivalent.
              </p>

              {/* ARTICLE 18 - NOTIFICATIONS */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 18 : NOTIFICATIONS
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Toute notification ou mise en demeure faite en application du présent Mandat est valablement adressée par lettre recommandée avec accusé de réception, par exploit d'huissier, ou par tout autre moyen laissant trace écrite (courriel avec accusé de lecture, message écrit horodaté) à l'adresse ou aux contacts indiqués en tête des présentes, sauf notification contraire d'un changement d'adresse ou de contact.
              </p>

              {/* ARTICLE 19 - RÈGLEMENT DES LITIGES ET ÉLECTION DE DOMICILE */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 19 : RÈGLEMENT DES LITIGES ET ÉLECTION DE DOMICILE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Les Parties s'efforceront de régler à l'amiable, y compris par voie de médiation si elles en conviennent, tout différend né de l'interprétation ou de l'exécution du présent Mandat. À défaut d'accord amiable dans un délai de trente (30) jours à compter de sa notification, le litige sera porté devant les juridictions compétentes du ressort d'Agboville, République de Côte d'Ivoire, seules compétentes pour en connaître.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Pour l'exécution des présentes, les Parties élisent domicile aux adresses indiquées en tête du présent Mandat.
              </p>

              {/* ARTICLE 20 - DROIT APPLICABLE */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 20 : DROIT APPLICABLE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent Mandat est soumis au droit ivoirien et aux actes uniformes OHADA applicables, à l'exclusion de toute autre loi.
              </p>

              {/* ARTICLE 21 - DISPOSITIONS FINALES */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 21 : DISPOSITIONS FINALES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent Mandat, établi en deux (2) exemplaires originaux, dont un pour chaque Partie qui le reconnaît, exprime l'intégralité de l'accord des Parties sur son objet et annule et remplace tout accord antérieur, verbal ou écrit, portant sur le même objet. Toute modification devra faire l'objet d'un avenant écrit et signé des deux Parties.
              </p>

              {/* ANNEXES */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>ANNEXES</p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginBottom: '20px' }}>
                — Annexe 1 : État des lieux et inventaire descriptif du Bien<br/>
                — Annexe 2 : Copie du titre de propriété ou document en tenant lieu<br/>
                — Annexe 3 : Copie de la pièce d'identité du Mandant
              </p>

              {/* SIGNATURES */}
              <div style={{ marginTop: '25px', textAlign: 'center', fontSize: '11px' }}>
                <p>Fait à Agboville, le {formatDate(form.startDate)}, en deux (2) exemplaires originaux.</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px' }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>LE MANDANT</strong></p>
                    <p style={{ fontSize: '10px' }}>« Lu et approuvé, bon pour mandat »</p>
                    <p style={{ marginTop: '50px' }}>Signature</p>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>LE MANDATAIRE (SIGB)</strong></p>
                    <p style={{ fontSize: '10px' }}>{COMPANY_INFO.director}, Directeur Général</p>
                    <p style={{ marginTop: '30px' }}>Signature</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              BAIL - TEXTE INTÉGRAL COMPLET
              ============================================================ */}
          {form.type === 'bail' && (
            <div className="contract-document">
              
              {/* EN-TÊTE AVEC LOGO */}
              <div className="contract-header-logo">
                <img src={COMPANY_INFO.logo} alt="SIGB Logo" className="contract-logo" onError={(e) => { e.target.style.display = 'none'; }} />
                <div className="contract-header-info">
                  <p className="contract-company-name">SOCIÉTÉ IMMOBILIÈRE ET DE GESTION DE BIENS (SIGB)</p>
                  <p className="contract-company-detail">Société à Responsabilité Limitée (SARL)</p>
                  <p className="contract-company-detail">RCCM N° {COMPANY_INFO.rccm}</p>
                  <p className="contract-company-detail">Siège social : {COMPANY_INFO.address}</p>
                </div>
              </div>

              <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', margin: '15px 0' }}>
                CONTRAT DE BAIL À USAGE D'HABITATION, DE BUREAU OU DE MAGASIN<br/>
                <span style={{ fontSize: '8px' }}>(Bail conforme aux usages et à la réglementation applicables en République de Côte d'Ivoire)</span>
              </p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat de bail est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.
              </p>

              <p style={{ fontWeight: 'bold',fontSize: '10px', marginTop: '15px' }}>Entre les soussignés :</p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                La société <strong>SIGB (Société Immobilière et de Gestion de Biens)</strong>, SARL immatriculée au Registre du 
                Commerce et du Crédit Mobilier sous le n° <strong>{COMPANY_INFO.rccm}</strong>, ayant son siège social à 
                {COMPANY_INFO.address}, représentée aux présentes par son Directeur Général, Monsieur <strong>
                {COMPANY_INFO.director}</strong>, dûment habilité aux fins des présentes.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}><i>Ci-après dénommée « le Bailleur », d'une part,</i></p>

              <p style={{ fontSize: '10px', lineHeight: '1.7', fontWeight: 'bold'}}>Et</p>

              <div className="inline-fields">
                <label className="inline-label">Nom et prénoms :
                  <select name="tenantId" value={form.tenantId} onChange={updateForm} required>
                    <option value="">Sélectionner le locataire</option>
                    {(tenants || []).map((tenant) => <option key={tenant.id} value={tenant.id}>{displayName(tenant)}</option>)}
                  </select>
                </label>
                
                <label className="inline-label">Né(e) le :
                  <input type="date" value={tenants.find(t => t.id === form.tenantId)?.birth_date?.slice(0, 10) || ''} disabled />
                </label>
                
                <label className="inline-label">à :
                  <input type="text" value={tenants.find(t => t.id === form.tenantId)?.birth_place || ''} disabled />
                </label>
                
                <label className="inline-label">Nationalité :
                  <input type="text" value={tenants.find(t => t.id === form.tenantId)?.nationality || ''} disabled />
                </label>
                
                <label className="inline-label">Profession :
                  <input type="text" value={tenants.find(t => t.id === form.tenantId)?.profession || ''} disabled />
                </label>
                
                <label className="inline-label">Titulaire de la CNI / Passeport n° :
                  <input type="text" value={tenants.find(t => t.id === form.tenantId)?.id_card_number || ''} disabled />
                </label>
                
                <label className="inline-label">Domicilié(e) à :
                  <input type="text" value={tenants.find(t => t.id === form.tenantId)?.address || ''} disabled />
                </label>
                
                <label className="inline-label">Téléphone :
                  <input type="text" value={tenants.find(t => t.id === form.tenantId)?.phone || ''} disabled />
                </label>
                
                <label className="inline-label">Contact d'urgence :
                  <input type="text" value={tenants.find(t => t.id === form.tenantId)?.guarantor_phone || tenants.find(t => t.id === form.tenantId)?.guarantor_contact || ''} disabled />
                </label>
              </div>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>Ci-après dénommé(e) « le Preneur » ou « le Locataire », d'autre part,</p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>Ci-après dénommé(e) « le Preneur » ou « le Locataire », d'autre part,</p>
              <p style={{ fontWeight: 'bold', fontSize: '10px', lineHeight: '1.7' }}>Il a été convenu et arrêté ce qui suit :</p>

              {/* ARTICLE 1 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 1 : OBJET DU CONTRAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat a pour objet la location, à titre exclusif, du local ci-après désigné, à l'usage suivant (cocher la case correspondante) :
              </p>
              <div className="inline-fields" style={{ marginLeft: '10px' }}>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="usageHabitation" checked={form.usageType === 'habitation'} onChange={() => updateForm({ target: { name: 'usageType', value: 'habitation' } })} />
                  Usage d'habitation
                </label>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="usageMagasin" checked={form.usageType === 'magasin'} onChange={() => updateForm({ target: { name: 'usageType', value: 'magasin' } })} />
                  Usage de magasin
                </label>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="usageBureau" checked={form.usageType === 'bureau'} onChange={() => updateForm({ target: { name: 'usageType', value: 'bureau' } })} />
                  Usage de bureau
                </label>
              </div>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Preneur s'engage à affecter les lieux loués exclusivement à l'usage déclaré ci-dessus. Tout changement de destination des lieux devra faire l'objet d'un accord écrit et préalable du Bailleur.
              </p>

              {/* ARTICLE 2 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 2 : DÉSIGNATION DES LIEUX LOUÉS
              </p>
              <div className="inline-fields">
                <label className="inline-label">Bien concerné :
                  <select name="propertyId" value={form.propertyId} onChange={selectProperty} required>
                    <option value="">Sélectionner le bien</option>
                    {(properties || []).map((property) => <option key={property.id} value={property.id}>{property.reference || property.address}</option>)}
                  </select>
                </label>
                <label className="inline-label">Adresse du local :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.address || ''} disabled />
                </label>
                <label className="inline-label">Superficie approximative :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.surface || ''} disabled />
                </label>
                <label className="inline-label">Composition (pièces / dépendances) :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.composition || ''} disabled />
                </label>
              </div>
              <p style={{ fontSize: '10px' }}>
                Le local est loué avec les équipements et accessoires constatés contradictoirement dans l'état des lieux d'entrée annexé au présent contrat.
              </p>

              {/* ARTICLE 3 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 3 : DURÉE DU BAIL
              </p>
              <div className="inline-fields">
                <label className="inline-label">Le présent bail est conclu pour une durée de :
                  <input type="text" name="duration" value={form.duration} onChange={updateForm} />
                </label>
                <label className="inline-label">, à compter du :
                  <input type="date" name="startDate" value={form.startDate} onChange={updateForm} required />
                </label>
              </div>
              <p style={{ fontSize: '10px' }}>
                Il pourra être renouvelé par tacite reconduction, sauf congé délivré par l'une des parties dans les conditions et délais fixés à l'article 9 ci-dessous.
              </p>

              {/* ARTICLE 4 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 4 : LOYER, MODALITÉS ET ÉCHÉANCE DE PAIEMENT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent bail est consenti et accepté moyennant un loyer mensuel de{' '}
                <input 
                  type="number" 
                  name="totalAmount" 
                  value={form.totalAmount} 
                  onChange={updateForm} 
                  required
                  style={{ display: 'inline-block', width: '120px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                /> francs CFA, payable exclusivement en numéraire ou par tout autre moyen convenu entre les parties.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le loyer est payable d'avance, c'est-à-dire avant la période d'occupation à laquelle il se rapporte, et doit impérativement être réglé au plus tard le cinq (5) de chaque mois en cours. Le paiement effectué après cette date, quel qu'en soit le motif, expose le Preneur à la pénalité prévue à l'alinéa suivant.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Passé le délai du 5 du mois, une pénalité de retard de dix pour cent (10 %) du montant du loyer mensuel s'applique de plein droit, sans qu'une mise en demeure soit nécessaire pour la faire courir. Cette pénalité est due de manière obligatoire et cumulative avec le loyer principal ; elle ne peut faire l'objet d'aucune remise, réduction ou renonciation, et son paiement conditionne la régularisation de la situation locative du Preneur.
              </p>

              {/* ARTICLE 5 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 5 : DÉPÔT DE GARANTIE (CAUTION) ET AVANCE SUR LOYER
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                À la signature du présent contrat, le Preneur verse au Bailleur, à titre de dépôt de garantie (caution), une somme 
                équivalente à <span style={{ fontWeight: 'bold' }}>deux (2) mois</span> de loyer, soit :{' '}
                <input 
                  type="number" 
                  name="cautionAmount" 
                  value={form.cautionAmount || (form.totalAmount ? Number(form.totalAmount) * 2 : '')} 
                  onChange={updateForm}
                  placeholder="Montant caution"
                  style={{ display: 'inline-block', width: '120px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                /> francs CFA.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Preneur verse en outre, à la signature du contrat et concomitamment à la caution, une avance sur loyer équivalente 
                à <span style={{ fontWeight: 'bold' }}>deux (2) mois</span> de loyer, soit :{' '}
                <input 
                  type="number" 
                  name="advanceAmount" 
                  value={form.advanceAmount || (form.totalAmount ? Number(form.totalAmount) * 2 : '')} 
                  onChange={updateForm}
                  placeholder="Montant avance"
                  style={{ display: 'inline-block', width: '120px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                /> francs CFA. Le montant total exigible à la signature s'élève ainsi à quatre (4) mois de loyer (deux mois de caution et deux mois d'avance).
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Cette avance sur loyer est distincte de la caution : elle est imputée par anticipation sur les loyers dus au titre des deux premiers mois d'occupation et se trouve donc consommée au fur et à mesure de l'écoulement de ces deux mois. À l'expiration de la période couverte par l'avance, le loyer redevient exigible mensuellement dans les conditions de l'article 4.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                La caution, elle, n'est pas consommable en cours de bail : elle ne peut en aucun cas être utilisée par le Preneur, de sa propre initiative, pour s'acquitter d'un ou plusieurs mois de loyer, y compris le dernier mois d'occupation. Elle a pour unique vocation de garantir la bonne exécution des obligations locatives et la remise en état des lieux.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Si, au terme du bail, le Preneur a intégralement exécuté les réparations et travaux de remise en état mis à sa charge et que l'état des lieux de sortie ne révèle aucune dégradation imputable au Preneur, la caution lui est restituée en totalité, déduction faite, le cas échéant, des sommes légitimement dues au Bailleur (loyers, charges ou pénalités impayés), selon les délais suivants :
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                • lorsque le déménagement a été régulièrement signalé au Bailleur dans le respect du préavis prévu à l'article 9, la caution est restituée dans un délai d'une (1) à deux (2) semaines maximum suivant la restitution des clés ;<br/>
                • lorsque le déménagement intervient de manière imprévue, c'est-à-dire sans respect du préavis contractuel, la caution est restituée dans un délai d'un (1) à deux (2) mois maximum suivant la restitution des clés.
              </p>

              {/* ARTICLE 6 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 6 : FRAIS DE PRESTATION DE SERVICES DE L'AGENCE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                En contrepartie des prestations de services rendues par l'agence SIGB dans le cadre de la mise en location du local (recherche, mise en relation, rédaction du contrat et suivi du dossier locatif), le Preneur verse à l'agence des frais de prestation de services équivalents à un (1) mois de loyer. Ces frais sont exigibles à la signature du présent contrat, en sus de la caution et de l'avance sur loyer prévues à l'article 5, et ne sont pas remboursables.
              </p>

              {/* ARTICLE 7 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 7 : OBLIGATIONS DU PRENEUR
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                En occupant le local, le Preneur s'engage naturellement à en prendre soin et à respecter les règles suivantes :<br/>
                • Payer le loyer et les charges aux échéances convenues à l'article 4 ;<br/>
                • User paisiblement des lieux loués, suivant la destination prévue au contrat ;<br/>
                • Entretenir le local en bon état et y effectuer les réparations locatives courantes ;<br/>
                • En cas de dégâts causés au local, à ses équipements ou à ses accessoires (autres que l'usure normale résultant d'un usage raisonnable), procéder à leur réparation intégrale et à ses frais exclusifs, dans un délai raisonnable et sur diligence du Bailleur ;<br/>
                • Ne procéder à aucune modification, transformation ou construction dans le local sans l'accord écrit préalable du Bailleur ;<br/>
                • Ne pas sous-louer ni céder son droit au bail, en tout ou partie, sans l'accord écrit préalable du Bailleur ;<br/>
                • Souscrire, s'il y a lieu, une assurance couvrant les risques locatifs (incendie, dégâts des eaux, responsabilité civile) ;<br/>
                • Permettre l'accès au local au Bailleur ou à son représentant, sur rendez-vous raisonnable, aux fins de visite, contrôle ou réalisation de travaux.
              </p>

              {/* ARTICLE 8 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 8 : OBLIGATIONS DU BAILLEUR
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                De son côté, le Bailleur s'engage à offrir au Preneur un cadre d'occupation serein, notamment en veillant à :<br/>
                • Délivrer le local en bon état d'usage et de réparation, ainsi que les équipements mentionnés à l'état des lieux d'entrée ;<br/>
                • Assurer au Preneur une jouissance paisible des lieux loués pendant toute la durée du bail ;<br/>
                • Prendre en charge les grosses réparations et celles rendues nécessaires par la vétusté ou la force majeure, sauf dégradations imputables au Preneur.
              </p>

              {/* ARTICLE 9 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 9 : PRÉAVIS DE DÉPART (CONGÉ)
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Toute partie souhaitant mettre fin au présent contrat doit notifier son intention à l'autre partie par écrit (lettre recommandée avec accusé de réception, exploit d'huissier, ou tout autre moyen laissant trace écrite et date certaine), moyennant un préavis de :
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                • Trois (3) mois, lorsque le local est à usage de magasin ou de bureau ;<br/>
                • Deux (2) mois, lorsque le local est à usage d'habitation.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le délai de préavis court à compter de la date de réception effective de la notification par son destinataire. À défaut de respect de ce préavis, la partie défaillante reste redevable du loyer correspondant à la période de préavis non respectée.
              </p>

              {/* ARTICLE 10 - RÉSILIATION POUR DÉFAUT DE PAIEMENT DU LOYER */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 10 : RÉSILIATION POUR DÉFAUT DE PAIEMENT DU LOYER
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                À défaut de paiement du loyer, en tout ou partie, pendant une durée de deux (2) mois consécutifs, et après mise en demeure de payer restée infructueuse pendant un délai de huit (8) jours, le présent contrat sera considéré comme résilié de plein droit. Le Preneur sera alors tenu de libérer immédiatement les lieux et de restituer les clés au Bailleur, sans préjudice du paiement des loyers, charges et pénalités restant dus.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Si le Preneur n'a pas volontairement libéré les lieux dans les conditions ci-dessus, le Bailleur fera constater la résiliation et procédera à la reprise du local dans le respect strict de la procédure légale d'expulsion en vigueur en Côte d'Ivoire (mise en demeure, constat d'huissier, saisine du juge compétent), à l'exclusion de toute voie de fait.
              </p>

              {/* ARTICLE 11 - RÉSILIATION EN CAS DE LITIGE ENTRE LES PARTIES */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 11 : RÉSILIATION EN CAS DE LITIGE ENTRE LES PARTIES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                En cas de litige, de mésentente grave ou de manquement du Preneur à l'une quelconque de ses obligations contractuelles compromettant la poursuite normale de la relation locative, le Bailleur se réserve le droit de mettre fin au présent contrat, moyennant un préavis de deux (2) mois notifié par écrit au Preneur (lettre recommandée avec accusé de réception, exploit d'huissier, ou tout autre moyen laissant trace écrite et date certaine).
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                À l'expiration de ce délai de deux (2) mois, le Preneur est tenu de libérer le local, c'est-à-dire de quitter le bien qu'il occupe et d'en restituer les clés au Bailleur, sans préjudice du règlement de toute somme restant due au titre des loyers, charges ou pénalités.
              </p>

              {/* ARTICLE 12 - IMPAYÉS PROLONGÉS, INJOIGNABILITÉ OU ABANDON DES LIEUX */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 12 : IMPAYÉS PROLONGÉS, INJOIGNABILITÉ OU ABANDON DES LIEUX
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Lorsque le loyer demeure impayé pendant une durée de deux (2) mois et que le Preneur devient injoignable (absence de réponse aux convocations, disparition, fuite constatée), le Bailleur fera dresser, par voie d'huissier de justice, un procès-verbal de constat de la situation (impayés, injoignabilité, éventuel abandon du local). Sur la base de ce constat, le Bailleur saisira, si nécessaire, la juridiction compétente aux fins d'obtenir l'autorisation de reprendre possession du local et de faire procéder, le cas échéant, à l'ouverture des lieux par un officier ministériel habilité.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Conformément à la loi, le Bailleur ne peut se faire justice à lui-même : toute reprise de possession du local, y compris l'ouverture forcée d'un accès, s'effectue exclusivement par l'entremise d'un huissier de justice ou d'un officier ministériel habilité, muni au besoin d'une décision de justice. Le Bailleur s'interdit toute intervention personnelle par la force sur le local en dehors de ce cadre légal.
              </p>

              {/* ARTICLE 13 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 13 : ÉTAT DES LIEUX
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Un état des lieux contradictoire est établi entre les parties, ou leurs mandataires, à l'entrée dans les lieux et lors de la restitution du local en fin de bail. Ces états des lieux, signés des deux parties, sont annexés au présent contrat et en font partie intégrante.
              </p>

              {/* ARTICLE 14 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 14 : DÉLAI DE SIGNALEMENT DES ANOMALIES APRÈS EMMÉNAGEMENT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                À compter de son entrée dans les lieux, le Preneur dispose d'un délai d'une (1) semaine pour signaler par écrit au 
                Bailleur toute anomalie, défectuosité ou dégradation existante non mentionnée à l'état des lieux d'entrée. Pendant ce 
                délai d'une semaine, les réparations relatives aux anomalies ainsi signalées sont prises en charge par le Bailleur.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Passé ce délai d'une semaine, toute réparation, quelle qu'en soit la nature, est à la charge exclusive du Preneur, 
                sous réserve des réparations relevant du Bailleur en application de l'article 15 ci-après.
              </p>

              {/* ARTICLE 15 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 15 : REMISE EN ÉTAT DES LIEUX EN FIN DE BAIL
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                En cas de déménagement ou de résiliation du bail, le Preneur est tenu de remettre le local (habitation ou magasin) dans son état initial tel que constaté à l'état des lieux d'entrée, déduction faite de la vétusté normale. Tous travaux, réparations ou remises en état rendus nécessaires par le fait du Preneur sont exécutés à ses frais exclusifs, avant la restitution des clés.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Preneur est tenu de faire refaire l'intégralité de la peinture du local avant son départ, c'est-à-dire du plafond 
                jusqu'au portail, grilles comprises.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>  Même lorsque le Preneur conserve ou restitue les clés initialement remises, l'ensemble des clés et serrures du local
                doit être remplacé à ses frais avant son départ.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Sont exclusivement à la charge du Bailleur les réparations rendues nécessaires par des dégâts d'origine naturelle ou structurelle non imputables au Preneur, notamment : effondrement de murs, toiture laissant infiltrer l'eau, dégâts causés par des termites ayant détérioré des portes ou des placards, ou plafond endommagé par vétusté.
              </p>

              {/* ARTICLE 16 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 16 : EAU ET ÉLECTRICITÉ (SODECI ET CIE)
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Bailleur n'intervient pas dans les litiges ou incidents relevant exclusivement de la SODECI ou de la CIE, ces sociétés étant seules compétentes pour le règlement des problèmes liés à leurs services respectifs (facturation, coupures, pannes techniques et assimilés).
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Par exception, le Bailleur intervient dans les cas suivants :<br/>
                • concernant la CIE, en cas de branchement pris à crédit ;<br/>
                • concernant la SODECI, en cas de facture d'eau impayée laissée par un précédent locataire.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Une caution SODECI de quinze mille (15 000) francs CFA est exigible auprès du Preneur en cas de déménagement sans règlement préalable de la facture d'eau en cours.
              </p>

              {/* ARTICLE 17 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 17 : CHARGES ET TAXES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Sauf convention contraire expresse, les charges locatives (eau, électricité, éclairage des parties communes, entretien courant) sont à la charge du Preneur ; les impôts fonciers et taxes assimilées demeurent à la charge du Bailleur.
              </p>

              {/* ARTICLE 18 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 18 : RÈGLEMENT DES LITIGES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Tout différend né de l'interprétation ou de l'exécution du présent contrat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.
              </p>

              {/* ARTICLE 19 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 19 : DISPOSITIONS FINALES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.
              </p>

              {/* SIGNATURES */}
              <div style={{ marginTop: '25px', textAlign: 'center', fontSize: '11px' }}>
                <p>
                  Fait à{' '}
                  <input 
                    type="text" 
                    name="signaturePlace" 
                    value={form.signaturePlace || ''} 
                    onChange={updateForm}
                    style={{ 
                      display: 'inline-block', 
                      width: '120px', 
                      border: '1px solid #ccc', 
                      borderRadius: '4px',
                      fontSize: '10px', 
                      padding: '4px 8px', 
                      background: '#fff',
                      textAlign: 'center',
                      margin: '0 4px'
                    }} 
                  /> le{' '}
                  <input 
                    type="date" 
                    name="startDate" 
                    value={form.startDate} 
                    onChange={updateForm}
                    style={{ 
                      display: 'inline-block', 
                      width: '130px', 
                      border: '1px solid #ccc', 
                      borderRadius: '4px',
                      fontSize: '10px', 
                      padding: '4px 8px', 
                      background: '#fff',
                      textAlign: 'center',
                      margin: '0 4px'
                    }} 
                  />
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px' }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>LE BAILLEUR</strong></p>
                    <p style={{ fontSize: '10px' }}>SIGB, représentée par M. {COMPANY_INFO.director}</p>
                    <p style={{ fontSize: '10px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature :</p>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>LE PRENEUR</strong></p>
                    <p style={{ fontSize: '10px' }}>Nom, prénoms : {displayName(tenants.find(t => t.id === form.tenantId))}</p>
                    <p style={{ fontSize: '10px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature :</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              VENTE - MANDAT DE VENTE IMMOBILIÈRE
              ============================================================ */}
          {form.type === 'vente' && (
            <div className="contract-document">
              
              {/* EN-TÊTE AVEC LOGO */}
              <div className="contract-header-logo">
                <img src={COMPANY_INFO.logo} alt="SIGB Logo" className="contract-logo" onError={(e) => { e.target.style.display = 'none'; }} />
                <div className="contract-header-info">
                  <p className="contract-company-name">SOCIÉTÉ IMMOBILIÈRE ET DE GESTION DE BIENS (SIGB)</p>
                  <p className="contract-company-detail">Société à Responsabilité Limitée (SARL)</p>
                  <p className="contract-company-detail">RCCM N° {COMPANY_INFO.rccm}</p>
                  <p className="contract-company-detail">Siège social : {COMPANY_INFO.address}</p>
                </div>
              </div>

              <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', margin: '15px 0' }}>
                MANDAT DE VENTE IMMOBILIÈRE<br/>
                <span style={{ fontSize: '8px' }}>(Mandat conforme aux dispositions du Code civil relatives au contrat de mandat, à la loi n° 75-352 du 23 mai 1975 relative aux agents d'affaires et à son décret d'application n° 79-781 du 2 octobre 1979, applicables en République de Côte d'Ivoire)</span>
              </p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent mandat est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.
              </p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', marginTop: '15px' }}>Entre les soussignés :</p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                La société <strong>SIGB (Société Immobilière et de Gestion de Biens)</strong>, SARL immatriculée au Registre du Commerce et du Crédit Mobilier sous le n° <strong>{COMPANY_INFO.rccm}</strong>, ayant son siège social à {COMPANY_INFO.address}, représentée aux présentes par son Directeur Général, Monsieur <strong>{COMPANY_INFO.director}</strong>, dûment habilité aux fins des présentes.
              </p>
              <p style={{ fontSize: '10px' }}><em>Ci-après dénommée « le Mandataire » ou « SIGB », d'une part,</em></p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', lineHeight: '1.7' }}>Et</p>

              {/* LE MANDANT */}
              <div className="inline-fields">
                <label className="inline-label">Nom et prénoms ou dénomination sociale :
                  <select name="ownerId" value={form.ownerId} onChange={updateForm} required>
                    <option value="">Sélectionner le propriétaire</option>
                    {(owners || []).map((owner) => <option key={owner.id} value={owner.id}>{displayName(owner)}</option>)}
                  </select>
                </label>
                <label className="inline-label">Né(e) le :
                  <input type="date" value={owners.find(o => o.id === form.ownerId)?.birth_date?.slice(0, 10) || ''} disabled />
                </label>
                <label className="inline-label">à :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.birth_place || ''} disabled />
                </label>
                <label className="inline-label">Nationalité :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.nationality || ''} disabled />
                </label>
                <label className="inline-label">Profession :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.profession || ''} disabled />
                </label>
                <label className="inline-label">Titulaire de la CNI / Passeport / RCCM n° :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.id_card_number || ''} disabled />
                </label>
                <label className="inline-label">Domicilié(e) ou siège social à :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.address || ''} disabled />
                </label>
                <label className="inline-label">Téléphone :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.phone || ''} disabled />
                </label>
                <label className="inline-label">Email :
                  <input type="text" value={owners.find(o => o.id === form.ownerId)?.email || ''} disabled />
                </label>
              </div>
              <p style={{ fontSize: '10px' }}><em>Ci-après dénommé(e) « le Mandant » ou « le Propriétaire », d'autre part,</em></p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', lineHeight: '1.7' }}>Il a été convenu et arrêté ce qui suit :</p>

              {/* ARTICLE 1 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 1 : OBJET DU MANDAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Mandant confie à SIGB, qui l'accepte, un mandat de recherche d'acquéreur en vue de la vente du bien immobilier ci-après désigné, selon le type de mandat suivant (cocher la case correspondante) :
              </p>
              <div className="inline-fields" style={{ marginLeft: '10px' }}>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="mandateSimple" checked={form.mandateType === 'simple'} onChange={() => updateForm({ target: { name: 'mandateType', value: 'simple' } })} />
                  Mandat simple (non exclusif)
                </label>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="mandateExclusif" checked={form.mandateType === 'exclusif'} onChange={() => updateForm({ target: { name: 'mandateType', value: 'exclusif' } })} />
                  Mandat exclusif
                </label>
              </div>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le type de mandat retenu conditionne les obligations respectives des parties telles que précisées aux articles ci-après, notamment en matière d'exclusivité et d'indemnisation.
              </p>

              {/* ARTICLE 2 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 2 : DÉSIGNATION DU BIEN
              </p>
              <div className="inline-fields">
                <label className="inline-label">Bien concerné :
                  <select name="propertyId" value={form.propertyId} onChange={selectProperty} required>
                    <option value="">Sélectionner le bien</option>
                    {(properties || []).map((property) => <option key={property.id} value={property.id}>{property.reference || property.address}</option>)}
                  </select>
                </label>
                <label className="inline-label">Adresse du bien :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.address || ''} disabled />
                </label>
                <label className="inline-label">Nature (villa, terrain, appartement, immeuble, magasin...) :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.property_type || ''} disabled />
                </label>
                <label className="inline-label">Superficie :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.surface || ''} disabled />
                </label>
                <label className="inline-label">Références foncières (titre foncier, ACD, lettre d'attribution...) :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.cadastral_number || properties.find(p => p.id === form.propertyId)?.ilot || properties.find(p => p.id === form.propertyId)?.lot || ''} disabled />
                </label>
              </div>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Mandant déclare et garantit être seul propriétaire du bien désigné ci-dessus et disposer du plein pouvoir d'en disposer, sous réserve des inscriptions ou servitudes déclarées ci-dessous.
              </p>
              <label className="inline-label">Servitudes, hypothèques ou litiges éventuels déclarés :
                <input type="text" name="servitudes" value={form.servitudes || ''} onChange={updateForm} placeholder="Néant ou préciser" />
              </label>

              {/* ARTICLE 3 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 3 : PRIX DE VENTE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le bien est mis en vente au prix de{' '}
                <input 
                  type="number" 
                  name="totalAmount" 
                  value={form.totalAmount} 
                  onChange={updateForm} 
                  required
                  style={{ display: 'inline-block', width: '130px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                /> francs CFA, fixé par le Mandant. SIGB ne peut conclure une vente à un prix inférieur sans l'accord écrit préalable du Mandant, sauf marge de négociation expressément consentie ci-dessous.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Marge de négociation éventuellement consentie :{' '}
                <input 
                  type="number" 
                  name="negotiationMargin" 
                  value={form.negotiationMargin || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '120px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                /> francs CFA.
              </p>

              {/* ARTICLE 4 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 4 : DURÉE DU MANDAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Conformément aux exigences légales relatives à la limitation dans le temps du mandat de vente immobilière, le présent mandat est consenti pour une durée de{' '}
                <input 
                  type="text" 
                  name="duration" 
                  value={form.duration} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '60px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> mois à compter de sa signature. Il peut être renouvelé par accord exprès et écrit des deux parties.
              </p>

              {/* ARTICLE 5 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 5 : EXCLUSIVITÉ
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Si le mandat est exclusif (case cochée à l'article 1), le Mandant s'interdit, pendant toute la durée du mandat, de confier la vente du bien à un autre professionnel ou de le vendre par ses propres moyens sans le concours de SIGB. Tout manquement à cette exclusivité expose le Mandant au paiement, à titre d'indemnité compensatrice, d'une somme égale au montant de la commission prévue à l'article 7.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Si le mandat est simple, le Mandant conserve la faculté de vendre le bien par ses propres moyens ou de confier sa vente à d'autres professionnels, sous réserve d'en informer SIGB conformément à l'article 9.
              </p>

              {/* ARTICLE 6 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 6 : OBLIGATIONS DE SIGB (MANDATAIRE)
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                Dans le cadre de sa mission, SIGB s'engage à :<br/>
                • Rechercher activement un acquéreur par tout moyen utile (publicité, visites, mise en relation, réseau professionnel) ;<br/>
                • Tenir le Mandant régulièrement informé des démarches entreprises et de leur évolution ;<br/>
                • Transmettre au Mandant, dans les meilleurs délais, toute offre d'achat reçue, sans en apprécier seule l'opportunité ;<br/>
                • Vérifier, dans la mesure du possible, le sérieux des acquéreurs potentiels présentés ;<br/>
                • Ne recevoir aucun fonds pour le compte du Mandant en dehors d'un mandat exprès d'encaissement distinct du présent contrat.
              </p>

              {/* ARTICLE 7 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 7 : COMMISSION DE SIGB
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                En rémunération de sa mission, SIGB perçoit, lorsque la vente est effectivement conclue par son entremise, des honoraires fixés à :{' '}
                <input 
                  type="number" 
                  name="commissionRate" 
                  value={form.commissionRate || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '60px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> % du prix de vente définitivement arrêté, à la charge de :
              </p>
              <div className="inline-fields" style={{ marginLeft: '10px' }}>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="commissionVendeur" checked={form.commissionPaidBy === 'vendeur'} onChange={() => updateForm({ target: { name: 'commissionPaidBy', value: 'vendeur' } })} />
                  le Mandant (Vendeur)
                </label>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="commissionAcquereur" checked={form.commissionPaidBy === 'acquereur'} onChange={() => updateForm({ target: { name: 'commissionPaidBy', value: 'acquereur' } })} />
                  l'Acquéreur
                </label>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="commissionPartagee" checked={form.commissionPaidBy === 'partagee'} onChange={() => updateForm({ target: { name: 'commissionPaidBy', value: 'partagee' } })} />
                  partagée entre les deux parties
                </label>
              </div>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Ces honoraires sont exigibles à la signature de l'acte authentique de vente devant notaire. Aucune commission n'est due si aucune vente n'est conclue pendant la durée du mandat. Toutefois, si une vente est conclue dans un délai de :{' '}
                <input 
                  type="text" 
                  name="commissionPeriod" 
                  value={form.commissionPeriod || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '50px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> mois suivant l'expiration ou la révocation du mandat, avec un acquéreur présenté par SIGB pendant sa durée, la commission reste due à SIGB.
              </p>

              {/* ARTICLE 8 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 8 : OBLIGATIONS DU MANDANT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                Le Mandant s'engage à :<br/>
                • Garantir être propriétaire du bien et disposer du droit d'en disposer librement ;<br/>
                • Remettre à SIGB l'ensemble des documents nécessaires à la vente (titre de propriété, plans, autorisations, etc.) ;<br/>
                • Signaler à SIGB tout élément substantiel relatif au bien (vice, litige, servitude, procédure en cours) ;<br/>
                • Informer SIGB, dans les meilleurs délais, de toute vente conclue par ses propres moyens ou par l'intermédiaire d'un tiers pendant la durée du mandat.
              </p>

              {/* ARTICLE 9 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 9 : ACTE DE VENTE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                La vente définitive est constatée par acte authentique dressé par un notaire au choix du Mandant. SIGB n'intervient pas dans la rédaction de cet acte, cette mission relevant exclusivement du notaire instrumentaire.
              </p>

              {/* ARTICLE 10 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 10 : RÉVOCATION DU MANDAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Mandant peut révoquer le présent mandat à tout moment, moyennant un préavis de trente (30) jours notifié par écrit à SIGB. Toutefois, si un acquéreur a déjà été présenté par SIGB au moment de la révocation et qu'une vente est conclue avec cet acquéreur dans les conditions de l'article 7, la commission reste due à SIGB.
              </p>

              {/* ARTICLE 11 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 11 : RESPONSABILITÉ
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB est tenue à une obligation de moyens dans la recherche d'un acquéreur. Sa responsabilité ne saurait être engagée au titre de la validité des titres de propriété du bien, de la solvabilité de l'acquéreur ou de la régularité de l'acte de vente, ces aspects relevant respectivement du Mandant, de l'acquéreur et du notaire instrumentaire.
              </p>

              {/* ARTICLE 12 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 12 : CONFIDENTIALITÉ
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Les informations échangées dans le cadre du présent mandat sont traitées confidentiellement par les parties et ne sont communiquées qu'aux personnes strictement nécessaires à la réalisation de la vente.
              </p>

              {/* ARTICLE 13 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 13 : RÈGLEMENT DES LITIGES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Tout différend né de l'interprétation ou de l'exécution du présent mandat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.
              </p>

              {/* ARTICLE 14 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 14 : DISPOSITIONS FINALES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent mandat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.
              </p>

              {/* SIGNATURES */}
              <div style={{ marginTop: '25px', textAlign: 'center', fontSize: '11px' }}>
                <p>
                  Fait à{' '}
                  <input 
                    type="text" 
                    name="signaturePlace" 
                    value={form.signaturePlace || ''} 
                    onChange={updateForm}
                    style={{ display: 'inline-block', width: '120px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', textAlign: 'center', margin: '0 4px' }}
                  /> le{' '}
                  <input 
                    type="date" 
                    name="startDate" 
                    value={form.startDate} 
                    onChange={updateForm}
                    style={{ display: 'inline-block', width: '130px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', textAlign: 'center', margin: '0 4px' }}
                  />
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px' }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>LE MANDATAIRE</strong></p>
                    <p style={{ fontSize: '10px' }}>SIGB, représentée par M. {COMPANY_INFO.director}</p>
                    <p style={{ fontSize: '10px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature</p>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>LE MANDANT</strong></p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginTop: '5px' }}>
                      <span style={{ fontSize: '10px' }}>Nom, prénoms :</span>
                      <input 
                        type="text" 
                        value={displayName(owners.find(o => o.id === form.ownerId))} 
                        disabled
                        style={{ 
                          display: 'inline-block', 
                          width: '180px', 
                          border: '1px solid #ccc', 
                          borderRadius: '4px',
                          fontSize: '10px', 
                          padding: '4px 8px', 
                          background: '#f8f9fa',
                          textAlign: 'center'
                        }} 
                      />
                    </div>
                    <p style={{ fontSize: '10px', marginTop: '5px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              CONSTRUCTION - CONTRAT DE MAÎTRISE D'ŒUVRE ET DE SUIVI DE CHANTIER
              ============================================================ */}
          {form.type === 'construction' && (
            <div className="contract-document">
              
              {/* EN-TÊTE AVEC LOGO */}
              <div className="contract-header-logo">
                <img src={COMPANY_INFO.logo} alt="SIGB Logo" className="contract-logo" onError={(e) => { e.target.style.display = 'none'; }} />
                <div className="contract-header-info">
                  <p className="contract-company-name">SOCIÉTÉ IMMOBILIÈRE ET DE GESTION DE BIENS (SIGB)</p>
                  <p className="contract-company-detail">Société à Responsabilité Limitée (SARL)</p>
                  <p className="contract-company-detail">RCCM N° {COMPANY_INFO.rccm}</p>
                  <p className="contract-company-detail">Siège social : {COMPANY_INFO.address}</p>
                </div>
              </div>

              <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', margin: '15px 0' }}>
                CONTRAT DE MAÎTRISE D'ŒUVRE ET DE SUIVI DE CHANTIER<br/>
                <span style={{ fontSize: '8px' }}>(Contrat conforme aux dispositions du Code civil relatives au contrat d'entreprise et de mandat, à la loi n° 2019-576 du 26 juin 2019 instituant le Code de la Construction et de l'Habitat, et à la réglementation applicable en matière de responsabilité décennale des constructeurs en République de Côte d'Ivoire)</span>
              </p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.
              </p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', marginTop: '15px' }}>Entre les soussignés :</p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                La société <strong>SIGB (Société Immobilière et de Gestion de Biens)</strong>, SARL immatriculée au Registre du Commerce et du Crédit Mobilier sous le n° <strong>{COMPANY_INFO.rccm}</strong>, ayant son siège social à {COMPANY_INFO.address}, représentée aux présentes par son Directeur Général, Monsieur <strong>{COMPANY_INFO.director}</strong>, dûment habilité aux fins des présentes.
              </p>
              <p style={{ fontSize: '10px' }}><em>Ci-après dénommée « SIGB » ou « le Maître d'œuvre », d'une part,</em></p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', lineHeight: '1.7' }}>Et</p>

              {/* LE MAÎTRE D'OUVRAGE */}
              <div className="inline-fields">
                <label className="inline-label">Nom et prénoms ou dénomination sociale :
                  <select name="clientId" value={form.clientId} onChange={updateForm} required>
                    <option value="">Sélectionner le maître d'ouvrage</option>
                    {(clients || []).map((client) => <option key={client.id} value={client.id}>{displayName(client)}</option>)}
                  </select>
                </label>
                <label className="inline-label">Né(e) le :
                  <input type="date" value={clients.find(c => c.id === form.clientId)?.birth_date?.slice(0, 10) || ''} disabled />
                </label>
                <label className="inline-label">à :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.birth_place || ''} disabled />
                </label>
                <label className="inline-label">Nationalité :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.nationality || ''} disabled />
                </label>
                <label className="inline-label">RCCM / CNI n° :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.id_card_number || ''} disabled />
                </label>
                <label className="inline-label">Domicilié(e) ou siège social à :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.address || ''} disabled />
                </label>
                <label className="inline-label">Téléphone :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.phone || ''} disabled />
                </label>
                <label className="inline-label">Email :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.email || ''} disabled />
                </label>
              </div>
              <p style={{ fontSize: '10px' }}><em>Ci-après dénommé(e) « le Maître d'ouvrage », d'autre part,</em></p>

              <hr style={{ border: '1px solid #ccc', margin: '15px 0' }} />
              <p style={{ fontWeight: 'bold', textAlign: 'center' }}>Il a été convenu et arrêté ce qui suit :</p>

              {/* ARTICLE 1 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 1 : OBJET DU CONTRAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB est chargée d'assurer, pour le compte du Maître d'ouvrage, la prestation suivante (cocher la case correspondante) :
              </p>
              <div className="inline-fields" style={{ marginLeft: '10px' }}>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="constructionComplete" checked={form.constructionType === 'complete'} onChange={() => updateForm({ target: { name: 'constructionType', value: 'complete' } })} />
                  Construction complète (maîtrise d'œuvre intégrale, incluant la sélection et la coordination des entreprises)
                </label>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="constructionSuivi" checked={form.constructionType === 'suivi'} onChange={() => updateForm({ target: { name: 'constructionType', value: 'suivi' } })} />
                  Suivi et supervision de chantier uniquement (contrôle des travaux réalisés par des entreprises choisies par le Maître d'ouvrage)
                </label>
              </div>

              {/* ARTICLE 2 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 2 : DÉSIGNATION DU PROJET
              </p>
              <div className="inline-fields">
                <label className="inline-label">Bien concerné :
                  <select name="propertyId" value={form.propertyId} onChange={selectProperty} required>
                    <option value="">Sélectionner le bien</option>
                    {(properties || []).map((property) => <option key={property.id} value={property.id}>{property.reference || property.address}</option>)}
                  </select>
                </label>
                <label className="inline-label">Adresse ou localisation du terrain :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.address || ''} disabled />
                </label>
                <label className="inline-label">Nature du projet (villa, immeuble, magasin, etc.) :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.property_type || ''} disabled />
                </label>
                <label className="inline-label">Superficie du terrain :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.surface || ''} disabled />
                </label>
                <label className="inline-label">Référence foncière :
                  <input type="text" value={properties.find(p => p.id === form.propertyId)?.cadastral_number || properties.find(p => p.id === form.propertyId)?.ilot || properties.find(p => p.id === form.propertyId)?.lot || ''} disabled />
                </label>
                <label className="inline-label">Permis de construire n° :
                  <input type="text" name="buildingPermit" value={form.buildingPermit || ''} onChange={updateForm} />
                </label>
                <label className="inline-label">Date de délivrance :
                  <input type="date" name="permitDate" value={form.permitDate || ''} onChange={updateForm} />
                </label>
              </div>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Si le permis de construire n'est pas encore délivré à la signature du présent contrat, son obtention incombe au Maître d'ouvrage, sauf si cette prestation est confiée à SIGB moyennant des honoraires complémentaires convenus entre les parties.
              </p>

              {/* ARTICLE 3 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 3 : MISSION DE SIGB
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                Selon l'option retenue à l'article 1, la mission de SIGB comprend notamment :<br/>
                • L'assistance au choix des entreprises et artisans intervenant sur le chantier ;<br/>
                • Le contrôle de la conformité des travaux réalisés aux plans, devis et normes en vigueur ;<br/>
                • Le suivi de l'avancement du chantier et l'établissement de rapports périodiques ;<br/>
                • Le contrôle du respect des délais et du budget prévisionnel ;<br/>
                • La coordination des différents corps de métier intervenant sur le chantier ;<br/>
                • L'assistance aux opérations de réception des travaux.
              </p>

              {/* ARTICLE 4 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 4 : DOCUMENTS ET PLANS
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le Maître d'ouvrage fournit ou fait établir les plans architecturaux, le permis de construire et tout autre document technique nécessaire à l'exécution des travaux, sauf si l'établissement de ces documents est confié à SIGB moyennant des honoraires complémentaires.
              </p>

              {/* ARTICLE 5 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 5 : DURÉE DU CONTRAT
              </p>
              <div className="inline-fields">
                <label className="inline-label">La durée prévisionnelle des travaux est fixée à :
                  <input type="text" name="duration" value={form.duration} onChange={updateForm} />
                </label>
                <label className="inline-label">mois, à compter du :
                  <input type="date" name="startDate" value={form.startDate} onChange={updateForm} required />
                </label>
              </div>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Ce délai peut être prorogé en cas de force majeure, d'intempéries exceptionnelles, ou de retard non imputable à SIGB (retard de livraison de matériaux, fait du Maître d'ouvrage, décision administrative, etc.).
              </p>

              {/* ARTICLE 6 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 6 : BUDGET DES TRAVAUX
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le budget prévisionnel des travaux est fixé à{' '}
                <input 
                  type="number" 
                  name="totalAmount" 
                  value={form.totalAmount} 
                  onChange={updateForm} 
                  required
                  style={{ display: 'inline-block', width: '130px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                /> francs CFA. Tout dépassement de ce budget doit faire l'objet d'un accord écrit préalable du Maître d'ouvrage, sur présentation d'un devis complémentaire motivé par SIGB.
              </p>

              {/* ARTICLE 7 - RÉMUNÉRATION DE SIGB */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 7 : RÉMUNÉRATION DE SIGB
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Les honoraires de SIGB au titre du présent contrat sont fixés à{' '}
                <input 
                  type="number" 
                  name="commissionRate" 
                  value={form.commissionRate || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '60px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> % du montant total des travaux, ou forfaitairement à{' '}
                <input 
                  type="number" 
                  name="commissionAmount" 
                  value={form.commissionAmount || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '130px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                /> francs CFA, payables selon l'échéancier suivant :
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                • Avance à la signature :{' '}
                <input 
                  type="text" 
                  name="advancePercent" 
                  value={form.advancePercent || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '60px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> % ;<br/>
                • À mi-parcours des travaux :{' '}
                <input 
                  type="text" 
                  name="midPercent" 
                  value={form.midPercent || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '60px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> % ;<br/>
                • À la réception des travaux :{' '}
                <input 
                  type="text" 
                  name="finalPercent" 
                  value={form.finalPercent || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '60px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> %.
              </p>

              {/* ARTICLE 8 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 8 : OBLIGATIONS DE SIGB
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                SIGB s'engage à :<br/>
                • Assurer un suivi régulier du chantier et transmettre au Maître d'ouvrage des rapports périodiques (avancement, photos, dépenses engagées) ;<br/>
                • Veiller au respect des normes de construction en vigueur en Côte d'Ivoire ;<br/>
                • Alerter sans délai le Maître d'ouvrage de tout incident, malfaçon ou dépassement de budget constaté ;<br/>
                • Assister aux opérations de réception des travaux et à la levée des réserves éventuelles.
              </p>

              {/* ARTICLE 9 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 9 : OBLIGATIONS DU MAÎTRE D'OUVRAGE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                Le Maître d'ouvrage s'engage à :<br/>
                • Assurer le financement des travaux selon l'échéancier convenu à l'article 7 ;<br/>
                • Fournir dans les délais utiles les autorisations administratives nécessaires à l'exécution des travaux ;<br/>
                • Se prononcer dans un délai raisonnable sur toute demande de validation ou de modification soumise par SIGB ;<br/>
                • Décider en dernier ressort de toute modification substantielle du projet initial.
              </p>

              {/* ARTICLE 10 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 10 : RÉCEPTION DES TRAVAUX
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Une réception provisoire des travaux est organisée contradictoirement entre les parties à l'achèvement du chantier. Les réserves éventuellement formulées doivent être levées dans un délai de{' '}
                <input 
                  type="text" 
                  name="reservePeriod" 
                  value={form.reservePeriod || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '50px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> mois, à l'issue duquel une réception définitive est prononcée. La date de réception définitive fait courir le délai des garanties légales prévues à l'article 11.
              </p>

              {/* ARTICLE 11 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 11 : GARANTIES LÉGALES DE CONSTRUCTION
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Conformément aux dispositions applicables en République de Côte d'Ivoire en matière de responsabilité des constructeurs, les entreprises intervenant sur le chantier demeurent tenues, à compter de la réception des travaux, de la garantie de parfait achèvement (un an), de la garantie de bon fonctionnement (deux ans) et de la garantie décennale (dix ans) pour les désordres compromettant la solidité de l'ouvrage ou le rendant impropre à sa destination.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB veille à ce que les entreprises retenues justifient d'une assurance de responsabilité civile décennale et, le cas échéant, d'une assurance tous risques chantier, conformément à la réglementation en vigueur.
              </p>

              {/* ARTICLE 12 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 12 : RESPONSABILITÉ DE SIGB
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB est tenue à une obligation de moyens dans l'exécution de sa mission de suivi et de supervision. Sa responsabilité ne saurait être engagée pour les malfaçons ou désordres imputables exclusivement aux entreprises exécutantes, sous réserve d'un manquement démontré de SIGB à son devoir de contrôle et d'alerte.
              </p>

              {/* ARTICLE 13 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 13 : RÉSILIATION
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Chaque partie peut résilier le présent contrat en cas de manquement grave de l'autre partie à ses obligations, après mise en demeure restée infructueuse pendant quinze (15) jours. En cas de résiliation, les honoraires dus au titre des prestations déjà exécutées par SIGB restent acquis à cette dernière.
              </p>

              {/* ARTICLE 14 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 14 : RÈGLEMENT DES LITIGES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Tout différend né de l'interprétation ou de l'exécution du présent contrat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.
              </p>

              {/* ARTICLE 15 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 15 : DISPOSITIONS FINALES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.
              </p>

              {/* SIGNATURES */}
              <div style={{ marginTop: '25px', textAlign: 'center', fontSize: '11px' }}>
                <p>
                  Fait à{' '}
                  <input 
                    type="text" 
                    name="signaturePlace" 
                    value={form.signaturePlace || ''} 
                    onChange={updateForm}
                    placeholder="Lieu"
                    style={{ display: 'inline-block', width: '120px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', textAlign: 'center', margin: '0 4px' }}
                  /> le{' '}
                  <input 
                    type="date" 
                    name="startDate" 
                    value={form.startDate} 
                    onChange={updateForm}
                    style={{ display: 'inline-block', width: '130px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', textAlign: 'center', margin: '0 4px' }}
                  />
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px' }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>SIGB (MAÎTRE D'ŒUVRE)</strong></p>
                    <p style={{ fontSize: '10px' }}>SIGB, représentée par M. {COMPANY_INFO.director}</p>
                    <p style={{ fontSize: '10px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature</p>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>LE MAÎTRE D'OUVRAGE</strong></p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginTop: '5px' }}>
                      <span style={{ fontSize: '10px' }}>Nom, prénoms / dénomination :</span>
                      <input 
                        type="text" 
                        value={displayName(clients.find(c => c.id === form.clientId))} 
                        disabled
                        style={{ display: 'inline-block', width: '150px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#f8f9fa', textAlign: 'center' }}
                      />
                    </div>
                    <p style={{ fontSize: '10px', marginTop: '5px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              APPORT D'AFFAIRES - CONTRAT D'APPORT D'AFFAIRES
              ============================================================ */}
          {form.type === 'apport_affaires' && (
            <div className="contract-document">
              
              {/* EN-TÊTE AVEC LOGO */}
              <div className="contract-header-logo">
                <img src={COMPANY_INFO.logo} alt="SIGB Logo" className="contract-logo" onError={(e) => { e.target.style.display = 'none'; }} />
                <div className="contract-header-info">
                  <p className="contract-company-name">SOCIÉTÉ IMMOBILIÈRE ET DE GESTION DE BIENS (SIGB)</p>
                  <p className="contract-company-detail">Société à Responsabilité Limitée (SARL)</p>
                  <p className="contract-company-detail">RCCM N° {COMPANY_INFO.rccm}</p>
                  <p className="contract-company-detail">Siège social : {COMPANY_INFO.address}</p>
                </div>
              </div>

              <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', margin: '15px 0' }}>
                CONTRAT D'APPORT D'AFFAIRES<br/>
                <span style={{ fontSize: '8px' }}>(Convention fondée sur la liberté contractuelle consacrée par le Code civil, distincte des contrats d'intermédiaires de commerce régis par l'Acte uniforme OHADA relatif au Droit Commercial Général, et exclusive de tout lien de subordination au sens du droit du travail en République de Côte d'Ivoire)</span>
              </p>

              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.
              </p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', marginTop: '15px' }}>Entre les soussignés :</p>

              {/* SIGB */}
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                La société <strong>SIGB (Société Immobilière et de Gestion de Biens)</strong>, SARL immatriculée au Registre du Commerce
                 et du Crédit Mobilier sous le n° <strong>{COMPANY_INFO.rccm}</strong>, ayant son siège social à {COMPANY_INFO.address}, représentée aux présentes par son Directeur Général, Monsieur <strong>{COMPANY_INFO.director}</strong>, dûment habilité aux fins des présentes.
              </p>
              <p style={{ fontSize: '10px' }}><em>Ci-après dénommée « SIGB », d'une part,</em></p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', lineHeight: '1.7' }}>Et</p>

              {/* L'APPORTEUR */}
              <div className="inline-fields">
                <label className="inline-label">Nom et prénoms ou dénomination sociale :
                  <select name="clientId" value={form.clientId} onChange={updateForm} required>
                    <option value="">Sélectionner l'apporteur</option>
                    {(clients || []).map((client) => <option key={client.id} value={client.id}>{displayName(client)}</option>)}
                  </select>
                </label>
                <label className="inline-label">Né(e) le :
                  <input type="date" value={clients.find(c => c.id === form.clientId)?.birth_date?.slice(0, 10) || ''} disabled />
                </label>
                <label className="inline-label">à :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.birth_place || ''} disabled />
                </label>
                <label className="inline-label">Nationalité :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.nationality || ''} disabled />
                </label>
                <label className="inline-label">Profession :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.profession || ''} disabled />
                </label>
                <label className="inline-label">CNI / RCCM n° :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.id_card_number || ''} disabled />
                </label>
                <label className="inline-label">Domicilié(e) ou siège social à :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.address || ''} disabled />
                </label>
                <label className="inline-label">Téléphone :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.phone || ''} disabled />
                </label>
                <label className="inline-label">Email :
                  <input type="text" value={clients.find(c => c.id === form.clientId)?.email || ''} disabled />
                </label>
              </div>
              <p style={{ fontSize: '10px' }}><em>Ci-après dénommé(e) « l'Apporteur d'affaires » ou « l'Apporteur », d'autre part,</em></p>

              <p style={{ fontWeight: 'bold', fontSize: '10px', lineHeight: '1.7' }}>Il a été convenu et arrêté ce qui suit :</p>

              {/* ARTICLE 1 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 1 : OBJET DU CONTRAT
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                L'Apporteur s'engage à mettre en relation SIGB avec des personnes physiques ou morales susceptibles de conclure avec elle des opérations relevant de son activité (vente, location, gestion immobilière, construction ou suivi de chantier), en contrepartie d'une commission d'apport d'affaires dans les conditions fixées par le présent contrat, selon le type d'apport suivant (cocher la case correspondante) :
              </p>
              <div className="inline-fields" style={{ marginLeft: '10px' }}>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="apportNonExclusif" checked={form.apportType === 'non_exclusif'} onChange={() => updateForm({ target: { name: 'apportType', value: 'non_exclusif' } })} />
                  Apport non exclusif
                </label>
                <label className="inline-label" style={{ flexDirection: 'row', alignItems: 'center', gap: '5px' }}>
                  <input type="checkbox" name="apportExclusif" checked={form.apportType === 'exclusif'} onChange={() => updateForm({ target: { name: 'apportType', value: 'exclusif' } })} />
                  Apport exclusif
                </label>
              </div>

              {/* ARTICLE 2 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 2 : NATURE DE LA RELATION
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                L'Apporteur agit en toute indépendance et sans lien de subordination avec SIGB. Il n'est ni salarié, ni mandataire habilité à engager SIGB, ni représentant autorisé à signer un quelconque contrat au nom et pour le compte de SIGB. Son rôle se limite strictement à la mise en relation entre SIGB et les prospects qu'il présente.
              </p>

              {/* ARTICLE 3 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 3 : MODALITÉS DE L'APPORT D'AFFAIRES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                L'Apporteur informe SIGB de toute opportunité identifiée au moyen d'une fiche d'apport écrite précisant l'identité du prospect, la nature de l'opération envisagée et la date du premier contact. Seules les opportunités ayant fait l'objet d'une fiche d'apport validée par SIGB ouvrent droit à la commission prévue à l'article 5.
              </p>

              {/* ARTICLE 4 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 4 : EXCLUSIVITÉ TERRITORIALE OU SECTORIELLE
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Si l'apport est exclusif (case cochée à l'article 1), cette exclusivité est limitée au périmètre suivant :
              </p>
              <label className="inline-label" style={{ fontSize: '10px' }}>
                Secteur géographique ou type d'opérations concernées :
                <input type="text" name="exclusivityScope" value={form.exclusivityScope || ''} onChange={updateForm} />
              </label>

              {/* ARTICLE 5 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 5 : COMMISSION D'APPORT D'AFFAIRES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                SIGB verse à l'Apporteur une commission égale à{' '}
                <input 
                  type="number" 
                  name="commissionRate" 
                  value={form.commissionRate || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '60px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> % du montant hors taxes effectivement encaissé par SIGB au titre de l'opération conclue grâce à son apport, dans un délai de{' '}
                <input 
                  type="text" 
                  name="paymentPeriod" 
                  value={form.paymentPeriod || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '50px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> jours suivant l'encaissement effectif des sommes dues par le prospect apporté.
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Aucune commission n'est due si l'opération n'aboutit pas ou si les sommes dues par le prospect ne sont pas intégralement recouvrées par SIGB.
              </p>

              {/* ARTICLE 6 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 6 : OBLIGATIONS DE L'APPORTEUR
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                L'Apporteur s'engage à :<br/>
                • Agir de bonne foi et ne fournir que des informations exactes sur les prospects présentés ;<br/>
                • Ne procéder à aucune démarche trompeuse, ni formuler de promesse au nom de SIGB ;<br/>
                • Respecter la confidentialité des informations commerciales de SIGB ;<br/>
                • Ne pas se prévaloir d'un titre ou d'une qualité (agent, représentant, salarié) qu'il ne détient pas.
              </p>

              {/* ARTICLE 7 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 7 : OBLIGATIONS DE SIGB
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7', marginLeft: '10px' }}>
                SIGB s'engage à :<br/>
                • Informer l'Apporteur, dans un délai raisonnable, de la suite réservée à chaque opportunité présentée ;<br/>
                • Verser la commission due dans les conditions et délais prévus à l'article 5 ;<br/>
                • Ne pas contourner l'Apporteur en traitant directement, sans compensation, une opportunité qu'il a régulièrement présentée.
              </p>

              {/* ARTICLE 8 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 8 : CONFIDENTIALITÉ
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Chaque partie s'engage à garder confidentielles les informations échangées dans le cadre de l'exécution du présent contrat, pendant toute sa durée et pendant deux (2) années après son terme.
              </p>

              {/* ARTICLE 9 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 9 : DURÉE ET RÉSILIATION
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat est conclu pour une durée de{' '}
                <input 
                  type="text" 
                  name="duration" 
                  value={form.duration} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '80px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px' }}
                />, renouvelable par tacite reconduction, sauf dénonciation par l'une des parties moyennant un préavis de{' '}
                <input 
                  type="text" 
                  name="noticePeriod" 
                  value={form.noticePeriod || ''} 
                  onChange={updateForm}
                  style={{ display: 'inline-block', width: '50px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', margin: '0 4px', textAlign: 'center' }}
                /> jours notifié par écrit. La résiliation du contrat ne remet pas en cause les commissions déjà dues au titre d'opérations conclues antérieurement à la date de résiliation.
              </p>

              {/* ARTICLE 10 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 10 : ABSENCE DE REQUALIFICATION
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Les parties conviennent expressément que le présent contrat ne saurait être requalifié en contrat de travail, de représentation commerciale ou d'agence commerciale, en l'absence de tout lien de subordination et de toute exclusivité imposée à l'Apporteur en dehors du périmètre défini à l'article 4.
              </p>

              {/* ARTICLE 11 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 11 : RÈGLEMENT DES LITIGES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Tout différend né de l'interprétation ou de l'exécution du présent contrat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.
              </p>

              {/* ARTICLE 12 */}
              <p style={{ fontWeight: 'bold', marginTop: '15px', borderBottom: '1px solid #000', paddingBottom: '5px' }}>
                ARTICLE 12 : DISPOSITIONS FINALES
              </p>
              <p style={{ fontSize: '10px', lineHeight: '1.7' }}>
                Le présent contrat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.
              </p>

              {/* SIGNATURES */}
              <div style={{ marginTop: '25px', textAlign: 'center', fontSize: '11px' }}>
                <p>
                  Fait à{' '}
                  <input 
                    type="text" 
                    name="signaturePlace" 
                    value={form.signaturePlace || ''} 
                    onChange={updateForm}
                    placeholder="Lieu"
                    style={{ display: 'inline-block', width: '120px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', textAlign: 'center', margin: '0 4px' }}
                  /> le{' '}
                  <input 
                    type="date" 
                    name="startDate" 
                    value={form.startDate} 
                    onChange={updateForm}
                    style={{ display: 'inline-block', width: '130px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#fff', textAlign: 'center', margin: '0 4px' }}
                  />
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px' }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>SIGB</strong></p>
                    <p style={{ fontSize: '10px' }}>SIGB, représentée par M. {COMPANY_INFO.director}</p>
                    <p style={{ fontSize: '10px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature</p>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p><strong>L'APPORTEUR D'AFFAIRES</strong></p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginTop: '5px' }}>
                      <span style={{ fontSize: '10px' }}>Nom, prénoms / dénomination :</span>
                      <input 
                        type="text" 
                        value={displayName(clients.find(c => c.id === form.clientId))} 
                        disabled
                        style={{ display: 'inline-block', width: '150px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '10px', padding: '4px 8px', background: '#f8f9fa', textAlign: 'center' }}
                      />
                    </div>
                    <p style={{ fontSize: '10px', marginTop: '5px' }}>« Lu et approuvé, bon pour accord »</p>
                    <p style={{ marginTop: '30px' }}>Signature</p>
                  </div>
                </div>
              </div>
                        </div>
          )}
          <div className="contract-create-actions">
            <button type="button" className="secondary" onClick={() => setOpen(false)}>Annuler</button>
            <button className="primary" disabled={saving}>{saving ? 'Création...' : 'Créer le contrat'}</button>
          </div>
        </form>
      )}

      {/* LISTE DES CONTRATS */}
      <div className="contract-list-panel">
        <div className="contract-list-head">
          <h3>Registre des contrats</h3>
          <p>{visibleContracts.length} contrat(s)</p>
        </div>
        {visibleContracts.length ? (
          <div className="table-scroll">
            <table className="contracts-table">
              <thead>
                <tr>
                  <th>Contrat</th><th>Bien</th><th>Partie concernée</th><th>Période</th><th>Montant</th><th>Statut</th><th aria-label="Actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleContracts.map((contract) => (
                  <tr key={contract.id}>
                    <td><div className="contract-primary-cell"><strong>{contract.reference || contract.id}</strong><small>{contractTypes.find(([v]) => v === contract.contract_type)?.[1] || contract.contract_type}</small></div></td>
                    <td><span className="contract-property-ref">{contract.properties?.reference || 'Bien non renseigné'}</span><small className="contract-secondary-text">{contract.properties?.address || '—'}</small></td>
                    <td><strong className="contract-party-name">{contract.tenants ? displayName(contract.tenants) : contract.clients ? displayName(contract.clients) : displayName(contract.owners)}</strong><small className="contract-secondary-text">{contract.tenants ? 'Locataire' : contract.clients ? 'Client' : 'Propriétaire'}</small></td>
                    <td><span className="contract-period">{formatDate(contract.start_date)}</span><small className="contract-secondary-text">au {formatDate(contract.end_date)}</small></td>
                    <td><strong className="contract-amount">{formatAmount(contract.total_amount)}</strong></td>
                    <td><span className={`contract-status ${contract.status || 'draft'}`}>{getContractStatusLabel(contract)}</span></td>
                    <td>
                      <div className="contract-row-actions">
                        <button className="btn-preview" onClick={() => downloadUnsignedContract(contract)} title="Télécharger le contrat" aria-label={`Télécharger ${contract.reference || 'le contrat'}`}>
                          Télécharger
                        </button>
                        <button className="btn-print" onClick={() => openContractPdf(contract, 'print')} title="Imprimer le contrat" aria-label={`Imprimer ${contract.reference || 'le contrat'}`}>
                          Imprimer
                        </button>
                        {contract.status !== 'signed' && (
                          <button className="btn-send" onClick={() => sendContractToClient(contract)} title="Envoyer au client pour signature">
                            Envoyer au client
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty text="Aucun contrat enregistré." />}
      </div>

      {signatureContract && (
        <div className="signature-overlay" onClick={() => !signatureSaving && setSignatureContract(null)}>
          <div className="signature-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="signature-dialog-head">
              <div>
                <p className="eyebrow">SIGNATURE NUMÉRIQUE</p>
                <h3>{signatureContract.reference || 'Contrat'}</h3>
                <p className="muted">Signez avec la souris ou le doigt. La signature sera intégrée au PDF.</p>
              </div>
              <button className="secondary" type="button" onClick={() => setSignatureContract(null)} disabled={signatureSaving}>Fermer</button>
            </div>
            <SignaturePad key={signaturePadKey} onChange={setSignatureImage} />
            <div className="signature-dialog-actions">
              <button className="secondary" type="button" onClick={() => { setSignatureImage(''); setSignaturePadKey((key) => key + 1); }} disabled={signatureSaving}>Effacer</button>
              <div>
                <button className="btn-print" type="button" onClick={() => exportContract('print')} disabled={signatureSaving}>{signatureSaving ? 'Préparation...' : 'Signer et imprimer'}</button>
                <button className="primary" type="button" onClick={() => exportContract('download')} disabled={signatureSaving}>{signatureSaving ? 'Préparation...' : 'Signer et télécharger le PDF'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STYLES */}
      <style>{`
        .contract-toolbar { align-items: end; gap: 10px; margin-bottom: 20px; }
        .contract-search { display: grid; gap: 5px; color: #59666b; font-size: 10px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }
        .search-input { min-width: 270px; padding: 9px 12px; border: 1px solid #d9d5ce; border-radius: 5px; background: #fff; color: #17212b; font-size: 12px; outline: 0; }
        .search-input:focus { border-color: #6a91a5; box-shadow: 0 0 0 3px #e2eef1; }
        .contract-new-button { min-height: 42px; }
        .contract-metric-total { border-top-color: #65879b !important; }
        .contract-metric-active { border-top-color: #63a17c !important; }
        .contract-metric-amount { border-top-color: #e27459 !important; }
        .contract-metrics small { display: block; margin-top: 7px; color: #899398; font-size: 11px; }
        .contract-list-panel { box-shadow: 0 8px 24px rgba(23, 59, 86, .05); }
        .contract-list-head { background: #fffdfb; }
        .contracts-table { min-width: 860px; }
        .contracts-table th { position: sticky; top: 0; z-index: 1; background: #f7f5f1; color: #6f7d82; }
        .contracts-table th, .contracts-table td { padding: 9px 7px; vertical-align: middle; }
        .contracts-table td:first-child { min-width: 135px; }
        .contracts-table td:nth-child(2) { min-width: 125px; max-width: 175px; white-space: normal; }
        .contracts-table td:nth-child(3) { min-width: 125px; white-space: normal; }
        .contracts-table td:nth-child(4) { min-width: 105px; }
        .contract-primary-cell, .contract-primary-cell small, .contract-secondary-text { display: block; }
        .contract-primary-cell strong { color: #173b56; font-size: 11px; }
        .contract-primary-cell small { color: #78838a; font-size: 9px; margin-top: 2px; }
        .contract-secondary-text { overflow: hidden; color: #899398; font-size: 9px; margin-top: 2px; max-width: 165px; text-overflow: ellipsis; white-space: nowrap; }
        .contract-property-ref, .contract-party-name, .contract-period, .contract-amount { color: #445158; font-size: 11px; }
        .contract-party-name { display: block; }
        .contract-amount { color: #173b56; white-space: nowrap; }
        .contract-period { display: block; white-space: nowrap; }
        .contracts-table .contract-status { display: inline-flex; align-items: center; border-radius: 999px; font-size: 9px; font-weight: 700; padding: 5px 7px; white-space: nowrap; }
        .contracts-table .contract-status::before { width: 5px; height: 5px; border-radius: 50%; content: ''; margin-right: 6px; background: currentColor; }
        .contracts-table .contract-status.active { background: #e8f5ed; color: #28714e; }
        .contracts-table .contract-status.signed { background: #e8f0f7; color: #285c6d; }
        .contracts-table .contract-status.pending_signature { background: #fff4df; color: #9a681b; }
        .contracts-table .contract-status.expired, .contracts-table .contract-status.draft { background: #f1efec; color: #78838a; }
        .contracts-table tbody tr { transition: background .16s ease; }
        .contracts-table tbody tr:hover { background: #fffaf6; }
        .contract-row-actions { display: flex; flex-wrap: wrap; gap: 4px; min-width: 210px; }
        .quick-select-bar { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
        .quick-select-bar label { flex: 1; min-width: 150px; }
        .contract-document { background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 25px; margin-bottom: 20px; font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.7; max-height: 600px; overflow-y: auto; }
        .contract-header-logo { display: flex; align-items: center; gap: 15px; border-bottom: 2px solid #1a5276; padding-bottom: 10px; margin-bottom: 15px; }
        .contract-logo { width: 60px; height: 60px; object-fit: contain; border-radius: 50%; border: 2px solid #1a5276; padding: 3px; background: #fff; }
        .contract-header-info { flex: 1; }
        .contract-company-name { font-size: 13px; font-weight: bold; color: #1a5276; margin: 0; }
        .contract-company-detail { font-size: 10px; color: #59666b; margin: 1px 0; }
        .inline-fields { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
        .inline-label { display: flex; flex-direction: column; gap: 3px; font-size: 11px; flex: 1; min-width: 180px; }
        .inline-label select, .inline-label input { padding: 5px 8px; border: 1px solid #ccc; border-radius: 4px; font-size: 11px; }
        .btn-download { background: #e8f5ed; border: 1px solid #63a17c; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 10px; color: #28714e; white-space: nowrap; }
        .btn-download:hover { background: #d0e8d8; }
        .btn-print { background: #f0f4f8; border: 1px solid #d0d8e0; border-radius: 4px; padding: 3px 6px; cursor: pointer; font-size: 9px; color: #285c6d; white-space: nowrap; }
        .btn-print:hover { background: #e0e8f0; }
        .btn-preview { background: #edf4f5; border: 1px solid #c8dadd; border-radius: 4px; padding: 3px 6px; cursor: pointer; font-size: 9px; color: #285c6d; white-space: nowrap; }
        .btn-preview:hover { background: #dcebee; }
        .btn-send { background: #edf4f5; border: 1px solid #c8dadd; border-radius: 4px; padding: 3px 6px; cursor: pointer; font-size: 9px; color: #285c6d; white-space: nowrap; }
        .btn-send:hover { background: #dcebee; }
        .signature-overlay { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 18px; background: rgba(23, 59, 86, .42); }
        .signature-dialog { width: min(100%, 680px); max-height: calc(100vh - 36px); overflow: auto; background: #fff; border: 1px solid #e5e1db; border-radius: 8px; padding: 22px; box-shadow: 0 18px 50px rgba(23, 59, 86, .2); }
        .signature-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; border-bottom: 1px solid #eeeae4; padding-bottom: 15px; margin-bottom: 18px; }
        .signature-dialog-head h3 { margin: 0 0 5px; }
        .signature-dialog-head .muted { margin: 0; font-size: 12px; }
        .signature-pad { display: block; width: 100%; height: 190px; touch-action: none; border: 1px dashed #9aabb1; border-radius: 6px; background: #fff; cursor: crosshair; }
        .signature-dialog-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 18px; }
        .signature-dialog-actions > div { display: flex; gap: 8px; }
        @media (max-width: 768px) {
          .contract-toolbar { align-items: stretch; display: grid; grid-template-columns: 1fr; }
          .contract-search, .search-input, .contract-new-button { width: 100%; min-width: 0; }
          .contract-row-actions { min-width: 0; }
          .contracts-table { min-width: 820px; }
          .quick-select-bar { flex-direction: column; }
          .inline-fields { flex-direction: column; }
          .contract-document { padding: 15px; }
          .contract-header-logo { flex-direction: column; text-align: center; }
          .signature-dialog { padding: 16px; }
          .signature-dialog-head, .signature-dialog-actions { align-items: stretch; flex-direction: column; }
          .signature-dialog-actions > div { flex-direction: column; }
          .signature-dialog-actions button { width: 100%; }
        }
      `}</style>
    </section>
  );
}

function SignaturePad({ onChange }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext('2d');
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.scale(ratio, ratio);
    context.lineWidth = 2;
    context.lineCap = 'round';
    context.strokeStyle = '#173b56';
    return undefined;
  }, []);

  function point(event) {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function start(event) {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drawingRef.current = true;
    const context = canvasRef.current.getContext('2d');
    const { x, y } = point(event);
    context.beginPath();
    context.moveTo(x, y);
  }

  function move(event) {
    if (!drawingRef.current) return;
    const context = canvasRef.current.getContext('2d');
    const { x, y } = point(event);
    context.lineTo(x, y);
    context.stroke();
  }

  function end() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    onChange(canvasRef.current.toDataURL('image/png'));
  }

  return <canvas ref={canvasRef} className="signature-pad" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} aria-label="Zone de signature manuscrite" />;
}