import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';
import Loading from '../../components/common/Loading.jsx';

const methods = [
  ['especes', 'Espèces'],
  ['mobile_money', 'Mobile Money'],
  ['virement', 'Virement bancaire'],
  ['cheque', 'Chèque']
];

const feeItems = [
  { id: 'droit_visite', label: 'Droit de visite', defaultAmount: 5000, requiresClient: true },
  { id: 'frais_agence', label: "Frais d'agence", defaultAmount: 0 },
  { id: 'caution', label: 'Caution (2 mois)', defaultAmount: 0, requiresTenant: true, requiresContract: true },
  { id: 'avance_loyer', label: 'Avance sur loyer', defaultAmount: 0, requiresTenant: true, requiresMonths: true, requiresContract: true },
  { id: 'frais_dossier', label: 'Frais de dossier', defaultAmount: 5000 },
  { id: 'loyer', label: 'Loyer mensuel', defaultAmount: 0, requiresTenant: true, requiresMonths: true, requiresContract: true },
  { id: 'penalite', label: 'Pénalité de retard', defaultAmount: 0, requiresTenant: true, requiresContract: true },
  { id: 'commission', label: 'Commission', defaultAmount: 0 }
];

const COMPANY_INFO = {
  name: 'SIGB',
  fullName: 'Société Immobilière de Gestion de Biens',
  logo: '/images/logo.png',
  phones: '(+225) 05 95 81 33 91 / 01 60 81 78 03 / 27 23 58 44 03',
  email: 'sigbcisecretariat@gmail.com',
  website: 'www.sigb-ci.com',
  address: 'Abidjan, Côte d\'Ivoire',
  expertises: 'Construction • Gestion de biens • Location & Vente • Aménagement foncier • Entretien'
};

const money = (value) => `${Number(value || 0).toLocaleString('fr-FR')} F CFA`;
const date = (value) => value ? new Intl.DateTimeFormat('fr-FR').format(new Date(value)) : '—';

const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

function getPersonName(person) {
  if (!person) return '—';
  if (person.fullName) return person.fullName;
  if (person.name) return person.name;
  const firstName = person.first_name || person.firstName || '';
  const lastName = person.last_name || person.lastName || '';
  return `${firstName} ${lastName}`.trim() || '—';
}

function getPaymentPersonName(payment) {
  if (payment.tenantName) return payment.tenantName;
  if (payment.clientName) return payment.clientName;
  if (payment.ownerName) return payment.ownerName;
  if (payment.tenants) return getPersonName(payment.tenants);
  if (payment.clients) return getPersonName(payment.clients);
  if (payment.owners) return getPersonName(payment.owners);
  return '—';
}

export default function PaymentPage({ onResult }) {
  const [payments, setPayments] = useState([]);
  const [clients, setClients] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [owners, setOwners] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [rentDashboard, setRentDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [form, setForm] = useState({
    method: 'especes',
    paymentDate: new Date().toISOString().slice(0, 10),
    clientId: '',
    tenantId: '',
    ownerId: '',
    contractId: '',
    selectedFees: {},
    months: {}
  });

  async function load() {
    try {
      console.log('🔄 [DEBUG] Chargement des données...');
      
      const [payRes, cliRes, tenRes, ownRes, conRes, rentRes] = await Promise.all([
        api.get('/payments'),
        api.get('/clients'),
        api.get('/tenants'),
        api.get('/owners'),
        api.get('/contracts'),
        api.get('/payments/rent-dashboard')
      ]);
      
      console.log('📦 [DEBUG] Payments bruts:', JSON.stringify(payRes.data, null, 2));
      console.log('📦 [DEBUG] Contracts bruts:', JSON.stringify(conRes.data, null, 2));
      
      const norm = (res) => {
        const d = res.data || res;
        if (Array.isArray(d)) return d;
        if (Array.isArray(d?.data)) return d.data;
        if (Array.isArray(d?.payments)) return d.payments;
        return [];
      };
      
      const paymentsData = norm(payRes);
      const contractsData = norm(conRes);
      
      console.log('✅ [DEBUG] Payments normalisés:', paymentsData.length, 'éléments');
      console.log('✅ [DEBUG] Contracts normalisés:', contractsData.length, 'éléments');
      
      // Vérifier si les paiements ont la relation contracts
      paymentsData.forEach((p, i) => {
        console.log(`🔍 [DEBUG] Payment ${i}:`, {
          id: p.id,
          receipt: p.receipt_number || p.reference,
          contract_id: p.contract_id,
          contracts: p.contracts || null,
          contractRef: p.contracts?.reference || p.contract_reference || 'AUCUN'
        });
      });
      
      setPayments(paymentsData);
      setClients(norm(cliRes));
      setTenants(norm(tenRes));
      setOwners(norm(ownRes));
      setContracts(contractsData);
      setRentDashboard(rentRes.data?.data || rentRes.data || null);
    } catch (e) {
      console.error('❌ [DEBUG] Erreur load:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function update(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function selectPerson(e) {
    const { name: fieldName, value } = e.target;
    console.log('🔍 [DEBUG] selectPerson:', fieldName, value);
    
    if (fieldName === 'clientId' && value) {
      setForm({ ...form, clientId: value, tenantId: '', ownerId: '', contractId: '' });
    } else if (fieldName === 'tenantId' && value) {
      setForm({ ...form, tenantId: value, clientId: '', ownerId: '', contractId: '' });
    } else if (fieldName === 'ownerId' && value) {
      setForm({ ...form, ownerId: value, clientId: '', tenantId: '', contractId: '' });
    } else {
      setForm({ ...form, [fieldName]: value });
    }
  }

  const personContracts = contracts.filter(c => {
    if (form.tenantId) return String(c.tenant_id) === String(form.tenantId);
    if (form.ownerId) return String(c.owner_id) === String(form.ownerId);
    return false;
  });
  
  console.log('🔍 [DEBUG] personContracts pour', form.tenantId || form.ownerId, ':', personContracts.length, 'contrats');

  function selectContract(e) {
    console.log('🔍 [DEBUG] selectContract:', e.target.value);
    setForm({ ...form, contractId: e.target.value });
  }

  function toggleFee(feeId) {
    const selectedFees = { ...form.selectedFees };
    if (selectedFees[feeId] !== undefined) {
      delete selectedFees[feeId];
    } else {
      const fee = feeItems.find(f => f.id === feeId);
      selectedFees[feeId] = fee?.defaultAmount || 0;
    }
    setForm({ ...form, selectedFees });
  }

  function updateFeeAmount(feeId, amount) {
    const selectedFees = { ...form.selectedFees };
    selectedFees[feeId] = Number(amount) || 0;
    setForm({ ...form, selectedFees });
  }

  function addMonth(feeId) {
    const months = { ...form.months };
    if (!months[feeId]) months[feeId] = [];
    months[feeId].push({ month: new Date().getMonth() + 1, year: new Date().getFullYear() });
    setForm({ ...form, months });
  }

  function removeMonth(feeId, index) {
    const months = { ...form.months };
    if (months[feeId]) {
      months[feeId].splice(index, 1);
      if (months[feeId].length === 0) delete months[feeId];
    }
    setForm({ ...form, months });
  }

  function updateMonth(feeId, index, field, value) {
    const months = { ...form.months };
    if (months[feeId] && months[feeId][index]) {
      months[feeId][index][field] = Number(value);
    }
    setForm({ ...form, months });
  }

  const totalAmount = Object.values(form.selectedFees).reduce((sum, amount) => sum + (Number(amount) || 0), 0);
  const totalCollected = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthCollected = payments
    .filter((payment) => {
      const paymentDate = new Date(payment.payment_date || payment.paymentDate);
      return paymentDate.getMonth() === currentMonth && paymentDate.getFullYear() === currentYear;
    })
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const visiblePayments = payments.filter((payment) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    return [
      payment.receipt_number,
      payment.receiptNumber,
      payment.reference,
      payment.contracts?.reference,
      getPaymentPersonName(payment),
      payment.payment_type
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(term));
  });

  function feeNeedsMonths(feeId) {
    const fee = feeItems.find(f => f.id === feeId);
    return fee?.requiresMonths || false;
  }

  function getContractRef(payment) {
    console.log('🔍 [DEBUG] getContractRef pour payment:', {
      id: payment?.id,
      contracts: payment?.contracts,
      contract_reference: payment?.contract_reference,
      contractReference: payment?.contractReference,
      contract_id: payment?.contract_id
    });
    
    if (!payment) return '';
    if (payment.contracts?.reference) return payment.contracts.reference;
    if (payment.contract_reference) return payment.contract_reference;
    if (payment.contractReference) return payment.contractReference;
    return '';
  }

  function generateReceiptHTML(payment) {
    const receiptNumber = payment.receipt_number || payment.receiptNumber || payment.reference || payment.id;
    const personName = getPaymentPersonName(payment);
    const methodLabel = payment.payment_method || payment.paymentMethod || '—';
    const paymentTypeLabel = payment.payment_type || payment.paymentType || 'Paiement';
    const amountFormatted = money(payment.amount);
    const dateFormatted = date(payment.payment_date || payment.paymentDate);
    
    const contractRef = getContractRef(payment);
    console.log('🔍 [DEBUG] contractRef récupéré:', contractRef);
    
    const periodMonth = payment.period_month || null;
    const periodYear = payment.period_year || null;
    
    let periodLabel = '';
    if (periodMonth && periodYear) {
      periodLabel = `${monthNames[periodMonth - 1]} ${periodYear}`;
    }
    
    const descriptionLabel = periodLabel ? `${paymentTypeLabel} - ${periodLabel}` : paymentTypeLabel;
    
    const contractRow = contractRef 
      ? `<div class="info-row"><span class="info-label">N° Contrat :</span><span class="info-value">${contractRef}</span></div>` 
      : '';
    
    const periodRow = periodLabel 
      ? `<div class="info-row"><span class="info-label">Période :</span><span class="info-value">${periodLabel}</span></div>` 
      : '';
    
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reçu ${receiptNumber} - SIGB</title><style>
      @page { size: A4 landscape; margin: 8mm; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; display: flex; min-height: 100vh; background: #f5f5f5; }
      .receipt-container { display: flex; width: 100%; gap: 0; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
      .receipt-part { flex: 1; padding: 25px; font-size: 11px; position: relative; }
      .receipt-part.client { border-right: 2px dashed #1a5276; background: #fff; }
      .receipt-part.souche { background: #f8f9fa; }
      .watermark { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); font-size: 60px; color: rgba(26,82,118,0.06); font-weight: bold; pointer-events: none; text-transform: uppercase; letter-spacing: 5px; }
      .header { text-align: center; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px solid #1a5276; }
      .header-top { display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 8px; }
      .logo { width: 55px; height: 55px; object-fit: contain; border-radius: 50%; border: 2px solid #1a5276; padding: 3px; background: #fff; }
      .company-name { font-size: 20px; font-weight: bold; color: #1a5276; letter-spacing: 2px; }
      .company-full-name { font-size: 10px; color: #1a5276; font-weight: 600; }
      .company-contact { font-size: 8px; color: #666; margin-top: 3px; }
      .company-expertises { font-size: 7px; color: #888; margin-top: 2px; font-style: italic; }
      .title { text-align: center; font-size: 13px; font-weight: bold; margin: 15px 0; text-transform: uppercase; color: #1a5276; background: #eaf2f8; padding: 8px; border-radius: 4px; letter-spacing: 1px; }
      .info { margin: 15px 0; background: #fff; border: 1px solid #e0e0e0; border-radius: 6px; padding: 12px; }
      .info-row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 10px; }
      .info-label { color: #666; font-weight: 600; }
      .info-value { color: #1a5276; font-weight: bold; }
      table { width: 100%; border-collapse: collapse; margin: 15px 0; border-radius: 6px; overflow: hidden; }
      th { background: #1a5276; color: #fff; padding: 8px; text-align: left; font-size: 9px; text-transform: uppercase; }
      td { padding: 8px; font-size: 10px; border-bottom: 1px solid #e0e0e0; }
      .total-row { font-weight: bold; font-size: 12px; background: #eaf2f8; color: #1a5276; }
      .footer { margin-top: 20px; text-align: center; font-size: 8px; color: #888; font-style: italic; }
      .signature { margin-top: 30px; text-align: right; font-size: 9px; }
      .signature-line { display: inline-block; width: 180px; border-top: 1px solid #1a5276; margin-top: 35px; text-align: center; padding-top: 5px; font-weight: bold; color: #1a5276; }
      .separator { width: 3px; background: repeating-linear-gradient(to bottom, #1a5276 0, #1a5276 8px, transparent 8px, transparent 16px); }
    </style></head><body>
    <div class="receipt-container">
      <div class="receipt-part client">
        <div class="header">
          <div class="header-top"><img src="${COMPANY_INFO.logo}" alt="SIGB" class="logo" onerror="this.style.display='none'"/><div><div class="company-name">${COMPANY_INFO.name}</div><div class="company-full-name">${COMPANY_INFO.fullName}</div></div></div>
          <div class="company-contact">Téléphone : ${COMPANY_INFO.phones} | E-mail : ${COMPANY_INFO.email}</div>
          <div class="company-contact">Site : ${COMPANY_INFO.website}</div>
          <div class="company-expertises">${COMPANY_INFO.expertises}</div>
        </div>
        <div class="title">REÇU DE PAIEMENT - CLIENT</div>
        <div class="info">
          <div class="info-row"><span class="info-label">N° Reçu :</span><span class="info-value">${receiptNumber}</span></div>
          <div class="info-row"><span class="info-label">Date :</span><span class="info-value">${dateFormatted}</span></div>
          <div class="info-row"><span class="info-label">Reçu de :</span><span class="info-value">${personName}</span></div>
          ${contractRow}
          ${periodRow}
          <div class="info-row"><span class="info-label">Mode de paiement :</span><span class="info-value">${methodLabel}</span></div>
        </div>
        <table>
          <thead><tr><th>Désignation</th><th style="text-align:right;">Montant</th></tr></thead>
          <tbody><tr><td>${descriptionLabel}</td><td style="text-align:right;">${amountFormatted}</td></tr></tbody>
          <tfoot><tr class="total-row"><td>TOTAL</td><td style="text-align:right;">${amountFormatted}</td></tr></tfoot>
        </table>
        <div class="footer"><p>Nous vous remercions pour votre confiance.</p><p>N'hésitez pas à repasser nous voir.</p></div>
        <div class="signature"><p>Signature et cachet de l'agence</p><div class="signature-line">SIGB</div></div>
      </div>
      <div class="separator"></div>
      <div class="receipt-part souche">
        <div class="watermark">SOUCHE</div>
        <div class="header">
          <div class="header-top"><img src="${COMPANY_INFO.logo}" alt="SIGB" class="logo" onerror="this.style.display='none'"/><div><div class="company-name">${COMPANY_INFO.name}</div><div class="company-full-name">${COMPANY_INFO.fullName}</div></div></div>
          <div class="company-contact">SOUCHE - ARCHIVE INTERNE</div>
        </div>
        <div class="title">REÇU DE PAIEMENT - SOUCHE</div>
        <div class="info">
          <div class="info-row"><span class="info-label">N° Reçu :</span><span class="info-value">${receiptNumber}</span></div>
          <div class="info-row"><span class="info-label">Date :</span><span class="info-value">${dateFormatted}</span></div>
          <div class="info-row"><span class="info-label">Reçu de :</span><span class="info-value">${personName}</span></div>
          ${contractRow}
          ${periodRow}
          <div class="info-row"><span class="info-label">Mode :</span><span class="info-value">${methodLabel}</span></div>
        </div>
        <table>
          <thead><tr><th>Désignation</th><th style="text-align:right;">Montant</th></tr></thead>
          <tbody><tr><td>${descriptionLabel}</td><td style="text-align:right;">${amountFormatted}</td></tr></tbody>
          <tfoot><tr class="total-row"><td>TOTAL</td><td style="text-align:right;">${amountFormatted}</td></tr></tfoot>
        </table>
        <div class="footer"><p>Document interne - À conserver pour la comptabilité</p></div>
        <div class="signature"><p>Signature de l'agent</p><div class="signature-line">Agent</div></div>
      </div>
    </div>
    </body></html>`;
  }

  async function downloadReceiptPDF(payment) {
    const receiptNumber = payment.receipt_number || payment.receiptNumber || payment.reference || payment.id;
    try {
      const response = await api.get(`/payments/${payment.id}/receipt`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Recu_SIGB_${receiptNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onResult?.('Reçu PDF téléchargé', 'success');
    } catch (error) {
      onResult?.(error.response?.data?.error || 'Téléchargement du reçu impossible');
    }
  }

  function printReceipt(payment) {
    const htmlContent = generateReceiptHTML(payment);
    const printWindow = window.open('', '_blank', 'width=1100,height=700');
    if (!printWindow) return;
    const htmlWithButton = htmlContent.replace('</body>', `<div style="text-align:center;margin:15px 0;position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:1000;"><button onclick="window.print()" style="padding:12px 40px;background:#1a5276;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:16px;font-weight:bold;">Imprimer le reçu</button></div></body>`);
    printWindow.document.write(htmlWithButton);
    printWindow.document.close();
  }

  async function submit(e) {
    e.preventDefault();
    
    console.log('📤 [DEBUG] Submit - form complet:', JSON.stringify(form, null, 2));
    console.log('📤 [DEBUG] contractId:', form.contractId);
    
    const hasDroitVisite = form.selectedFees['droit_visite'] !== undefined;
    const hasLoyer = form.selectedFees['loyer'] !== undefined;
    const hasAvance = form.selectedFees['avance_loyer'] !== undefined;
    const hasCaution = form.selectedFees['caution'] !== undefined;
    const hasPenalite = form.selectedFees['penalite'] !== undefined;
    
    if (hasDroitVisite && !form.clientId) {
      onResult?.('Sélectionnez un client pour le droit de visite', 'error');
      return;
    }
    
    if ((hasLoyer || hasAvance || hasCaution || hasPenalite) && !form.tenantId) {
      onResult?.('Sélectionnez un locataire', 'error');
      return;
    }
    
    if ((hasLoyer || hasAvance || hasCaution || hasPenalite) && !form.contractId) {
      onResult?.('Sélectionnez un contrat', 'error');
      return;
    }
    
    for (const feeId of ['loyer', 'avance_loyer']) {
      if (form.selectedFees[feeId] !== undefined) {
        if (!form.months[feeId] || form.months[feeId].length === 0) {
          onResult?.(`Précisez les mois pour ${feeItems.find(f => f.id === feeId)?.label}`, 'error');
          return;
        }
      }
    }
    
    if (Object.keys(form.selectedFees).length === 0) {
      onResult?.('Cochez au moins une nature', 'error');
      return;
    }
    
    if (totalAmount <= 0) {
      onResult?.('Montant total invalide', 'error');
      return;
    }
    
    setSaving(true);
    
    try {
      const paymentDateTime = new Date(form.paymentDate + 'T12:00:00.000Z').toISOString();
      
      const promises = Object.entries(form.selectedFees)
        .filter(([, amount]) => Number(amount) > 0)
        .map(async ([feeId, amount]) => {
          const base = {
            amount: Number(amount),
            paymentMethod: form.method,
            paymentDate: paymentDateTime,
            notes: ''
          };
          
          if (feeId === 'droit_visite') {
            return api.post('/payments/visit', {
              ...base,
              clientId: String(form.clientId),
              propertyId: null
            });
          } else if (feeId === 'loyer' || feeId === 'avance_loyer') {
            const months = form.months[feeId] || [];
            console.log('📤 [DEBUG] Envoi loyer avec contractId:', form.contractId);
            return Promise.all(months.map(m => 
              api.post('/payments/rent', {
                ...base,
                tenantId: String(form.tenantId),
                propertyId: null,
                propertyUnitId: null,
                contractId: String(form.contractId),
                month: m.month,
                year: m.year
              })
            ));
          } else {
            console.log('📤 [DEBUG] Envoi manuel avec contractId:', form.contractId);
            return api.post('/payments/manual', {
              ...base,
              paymentType: feeId,
              tenantId: form.tenantId || null,
              clientId: form.clientId || null,
              propertyId: null,
              contractId: form.contractId ? String(form.contractId) : null,
              reference: null
            });
          }
        });
      
      const responses = await Promise.all(promises.flat());
      console.log('✅ [DEBUG] Réponses reçues:', responses.length);
      console.log('✅ [DEBUG] Première réponse:', JSON.stringify(responses[0]?.data, null, 2));
      
      onResult?.(`${responses.length} versement(s) enregistré(s)`, 'success');
      
      setForm({
        method: 'especes',
        paymentDate: new Date().toISOString().slice(0, 10),
        clientId: '',
        tenantId: '',
        ownerId: '',
        contractId: '',
        selectedFees: {},
        months: {}
      });
      setOpen(false);
      await load();
      
      if (responses[0]?.data?.payment) {
        setTimeout(() => { printReceipt(responses[0].data.payment); }, 500);
      }
      
    } catch (error) {
      console.error('❌ [DEBUG] Erreur:', error.response?.data || error.message);
      onResult?.(error.response?.data?.error || error.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <section>
      <div className="section-actions page-tools">
        <button className="primary" onClick={() => setOpen(!open)}>
              {open ? 'Fermer' : 'Nouveau versement'}
        </button>
      </div>

      <div className="payment-metrics">
        <div className="payment-metric"><span>Total encaissé</span><strong>{money(totalCollected)}</strong><small>{payments.length} opération(s)</small></div>
        <div className="payment-metric payment-metric-current"><span>Ce mois</span><strong>{money(monthCollected)}</strong><small>Depuis le début du mois</small></div>
        <div className="payment-metric payment-metric-pending"><span>Saisie en cours</span><strong>{money(totalAmount)}</strong><small>{Object.keys(form.selectedFees).length} nature(s) sélectionnée(s)</small></div>
        <div className="payment-metric"><span>Taux de recouvrement</span><strong>{rentDashboard?.collectionRate || 0}%</strong><small>{rentDashboard?.paidSchedules || 0} échéance(s) payée(s)</small></div>
        <div className="payment-metric payment-metric-pending"><span>Impayés</span><strong>{rentDashboard?.overdueSchedules || 0}</strong><small>{money(rentDashboard?.outstandingAmount)}</small></div>
      </div>

      {open && (
        <form className="form-panel payment-entry-form" onSubmit={submit}>
          <div className="payment-form-heading">
            <div><p className="eyebrow">NOUVELLE OPÉRATION</p><h3>Saisir un encaissement</h3></div>
            <p className="muted">Associez le paiement à la personne et au contrat concernés.</p>
          </div>
          
          <div className="form-grid two-cols">
            <label>
              Client (droit de visite, frais...)
              <select name="clientId" value={form.clientId} onChange={selectPerson} disabled={!!form.tenantId || !!form.ownerId}>
                <option value="">—</option>
                {clients.map(c => <option key={c.id} value={c.id}>{getPersonName(c)}</option>)}
              </select>
            </label>
            
            <label>
              Locataire (loyer, caution...)
              <select name="tenantId" value={form.tenantId} onChange={selectPerson} disabled={!!form.clientId || !!form.ownerId}>
                <option value="">—</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{getPersonName(t)}</option>)}
              </select>
            </label>
          </div>

          <label>
            Propriétaire (reversement)
            <select name="ownerId" value={form.ownerId} onChange={selectPerson} disabled={!!form.clientId || !!form.tenantId}>
              <option value="">—</option>
              {owners.map(o => <option key={o.id} value={o.id}>{getPersonName(o)}</option>)}
            </select>
          </label>

          {/* ✅ Contrat pour locataires et propriétaires UNIQUEMENT */}
          {(form.tenantId || form.ownerId) && (
            <label>
              Contrat *
              <select name="contractId" value={form.contractId} onChange={selectContract}>
                <option value="">Sélectionner un contrat</option>
                {personContracts.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.reference || `Contrat ${c.id}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="fee-selection">
            <div className="fee-selection-heading"><div><h4>Natures de paiement</h4><p className="muted">Sélectionnez une ou plusieurs natures.</p></div><span className="required-note">Obligatoire</span></div>
            <div className="fee-grid">
              {feeItems.map(fee => (
                <div key={fee.id} className={`fee-item ${form.selectedFees[fee.id] !== undefined ? 'selected' : ''}`}>
                  <label className="fee-checkbox">
                    <input type="checkbox" checked={form.selectedFees[fee.id] !== undefined} onChange={() => toggleFee(fee.id)} />
                    <span><strong>{fee.label}</strong></span>
                  </label>
                  
                  {form.selectedFees[fee.id] !== undefined && (
                    <input type="number" min="0" value={form.selectedFees[fee.id]} onChange={(e) => updateFeeAmount(fee.id, e.target.value)} placeholder="Montant" />
                  )}
                  
                  {form.selectedFees[fee.id] !== undefined && feeNeedsMonths(fee.id) && (
                    <div className="months-selector">
                      <p className="months-label">Mois concernés :</p>
                      {(form.months[fee.id] || []).map((m, index) => (
                        <div key={index} className="month-row">
                          <select value={m.month} onChange={(e) => updateMonth(fee.id, index, 'month', e.target.value)}>
                            {monthNames.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                          </select>
                          <select value={m.year} onChange={(e) => updateMonth(fee.id, index, 'year', e.target.value)}>
                            {[2024, 2025, 2026, 2027, 2028].map(y => <option key={y} value={y}>{y}</option>)}
                          </select>
                          <button type="button" className="btn-remove-month" onClick={() => removeMonth(fee.id, index)}>Supprimer</button>
                        </div>
                      ))}
                      <button type="button" className="btn-add-month" onClick={() => addMonth(fee.id)}>Ajouter un mois</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="fee-total">
              <span>Total :</span>
              <strong>{money(totalAmount)}</strong>
            </div>
          </div>

          <div className="form-grid two-cols">
            <label>
              Mode *
              <select name="method" value={form.method} onChange={update}>
                {methods.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label>
              Date *
              <input type="date" name="paymentDate" required value={form.paymentDate} onChange={update} />
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="secondary" onClick={() => setOpen(false)}>Annuler</button>
            <button type="submit" className="primary" disabled={saving || totalAmount <= 0}>
              {saving ? 'Enregistrement...' : `✓ Valider (${money(totalAmount)})`}
            </button>
          </div>
        </form>
      )}

      <div className="table-panel payment-history-panel">
        <div className="table-title">
          <div><h3>Historique des encaissements</h3><p className="table-caption">{visiblePayments.length} opération(s) affichée(s)</p></div>
          <input className="payment-search" type="search" placeholder="Rechercher un reçu, contrat ou client" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
        </div>
        {visiblePayments.length ? (
          <table>
            <thead>
              <tr>
                <th className="receipt-column">N° Reçu</th>
                <th>Date</th>
                <th>Personne</th>
                <th>Contrat</th>
                <th>Montant</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visiblePayments.map(p => (
                <tr key={p.id}>
                  <td className="receipt-column"><strong>{p.receipt_number || p.receiptNumber || p.reference || p.id}</strong></td>
                  <td>{date(p.payment_date || p.paymentDate)}</td>
                  <td>{getPaymentPersonName(p)}</td>
                  <td>{getContractRef(p) || '—'}</td>
                  <td>{money(p.amount)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn-download" onClick={() => downloadReceiptPDF(p)}>Télécharger</button>
                      <button className="btn-print" onClick={() => printReceipt(p)}>Imprimer</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty text={searchTerm ? 'Aucun encaissement ne correspond à la recherche.' : 'Aucun encaissement enregistré.'} />}
      </div>
      
      <style>{`
        .payment-metrics { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; margin: 0 0 18px; }
        .payment-metric { background: #fff; border: 1px solid #e5e1db; border-top: 3px solid #65879b; border-radius: 7px; padding: 17px 18px; min-width: 0; }
        .payment-metric-current { border-top-color: #63a17c; }
        .payment-metric-pending { border-top-color: #e27459; }
        .payment-metric span, .payment-metric small { display: block; color: #738087; font-size: 10px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }
        .payment-metric strong { display: block; margin: 9px 0 5px; color: #173b56; font: 700 21px 'Space Grotesk', sans-serif; overflow-wrap: anywhere; }
        .payment-metric small { color: #9aa3a7; font-size: 11px; font-weight: 400; letter-spacing: 0; text-transform: none; }
        .payment-entry-form { display: block; }
        .payment-form-heading, .fee-selection-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; border-bottom: 1px solid #eeeae4; padding-bottom: 15px; margin-bottom: 18px; }
        .payment-form-heading h3, .fee-selection-heading h4 { margin: 0; }
        .payment-form-heading .muted, .fee-selection-heading .muted { margin: 5px 0 0; font-size: 12px; }
        .fee-selection { width: 100%; margin-top: 4px; }
        .fee-selection h4 { font-size: 15px; }
        .required-note { color: #a44231; font-size: 10px; font-weight: 700; text-transform: uppercase; }
        .fee-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
        .fee-item { display: flex; flex-direction: column; gap: 9px; min-width: 0; padding: 12px; background: #fbfaf8; border: 1px solid #e5e1db; border-radius: 6px; }
        .fee-item.selected { background: #f1f7f4; border-color: #80b395; box-shadow: inset 0 0 0 1px #80b395; }
        .fee-checkbox { display: flex !important; flex-direction: row !important; align-items: flex-start; gap: 8px !important; color: #34464d !important; font-size: 12px !important; line-height: 1.35; text-transform: none !important; letter-spacing: 0 !important; }
        .fee-checkbox input { flex: 0 0 auto; width: 16px !important; min-height: 16px; margin-top: 1px; }
        .fee-item > input[type='number'] { width: 100%; min-width: 0; }
        .fee-total { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 14px; padding: 14px 16px; background: #173b56; border-radius: 6px; color: #fff; }
        .fee-total span { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
        .fee-total strong { font: 700 20px 'Space Grotesk', sans-serif; }
        .payment-history-panel { overflow: hidden; }
        .payment-history-panel .table-title { align-items: center; flex-wrap: wrap; }
        .table-caption { margin: 4px 0 0; color: #899398; font-size: 11px; }
        .payment-search { width: min(100%, 310px); min-height: 40px; padding: 9px 11px; background: #fbfaf8; border: 1px solid #d9d5ce; border-radius: 5px; color: #17212b; }
        .payment-search:focus { border-color: #6a91a5; outline: 0; box-shadow: 0 0 0 3px #e2eef1; }
        .receipt-column { width: 125px; max-width: 125px; }
        .receipt-column strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .btn-download { background: #e8f5ed; border: 1px solid #63a17c; border-radius: 4px; padding: 4px 10px; cursor: pointer; font-size: 11px; color: #28714e; white-space: nowrap; }
        .btn-download:hover { background: #d0e8d8; }
        .btn-print { background: #f0f4f8; border: 1px solid #d0d8e0; border-radius: 4px; padding: 4px 10px; cursor: pointer; font-size: 11px; color: #285c6d; white-space: nowrap; }
        .btn-print:hover { background: #e0e8f0; }
        .months-selector { margin-top: 8px; padding: 8px; background: #f8f9fa; border-radius: 4px; }
        .months-label { font-size: 10px; color: #666; margin-bottom: 4px; }
        .month-row { display: flex; gap: 6px; margin-bottom: 4px; align-items: center; }
        .month-row select { padding: 4px; font-size: 10px; border: 1px solid #ddd; border-radius: 3px; }
        .btn-remove-month { background: #fff0ed; border: none; border-radius: 3px; padding: 4px 8px; cursor: pointer; color: #a44231; font-size: 10px; }
        .btn-add-month { background: #e8f5ed; border: 1px solid #63a17c; border-radius: 3px; padding: 4px 10px; cursor: pointer; color: #28714e; font-size: 10px; margin-top: 4px; }
        .btn-add-month:hover { background: #d0e8d8; }
        @media (max-width: 1000px) { .fee-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 720px) { .payment-metrics, .fee-grid { grid-template-columns: 1fr; }.payment-form-heading, .fee-selection-heading { flex-direction: column; gap: 8px; }.payment-search { width: 100%; }.payment-history-panel .table-title { align-items: stretch; } }
      `}</style>
    </section>
  );
}