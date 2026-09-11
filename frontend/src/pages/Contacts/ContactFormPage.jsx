import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';

export default function ContactFormPage({ kind, onResult, onNavigate, autoOpen = false }) {
  const isOwner = kind === 'owner';
  const endpoint = isOwner ? '/owners' : '/clients';
  const title = isOwner ? 'Propriétaires' : 'Clients et prospects';
  const [items, setItems] = useState([]);
  
  // ✅ État pour le mode de contact : physique ou en_ligne
  const [contactMode, setContactMode] = useState('physique');
  
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    address: '',
    profession: '',
    documentType: '',
    documentNumber: '',
    birthDate: '',
    birthPlace: '',
    nationality: '',
    clientType: 'particulier',
    status: isOwner ? 'actif' : 'prospect',
    emergencyContact: ''
  });
  
  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [open, setOpen] = useState(autoOpen);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  async function load() {
    try { 
      console.log(`📡 [load] Chargement depuis: ${endpoint}`);
      const response = await api.get(endpoint);
      console.log('📊 [load] Données reçues:', response.data);
      
      // ✅ Gérer le nouveau format de réponse
      if (response.data && response.data.success) {
        setItems(response.data.data || []);
      } 
      else if (Array.isArray(response.data)) {
        setItems(response.data);
      }
      else if (response.data && Array.isArray(response.data.items)) {
        setItems(response.data.items);
      }
      else {
        console.warn('[load] Format de réponse inattendu:', response.data);
        setItems([]);
      }
    } catch (error) { 
      console.error('❌ [load] Erreur:', error);
      onResult(error.response?.data?.error || `${title} indisponibles`); 
    }
  }

  useEffect(() => { 
    load(); 
  }, [endpoint]);

  async function submit(event) {
    event.preventDefault();
    
    console.log('═══════════════════════════════════════');
    console.log('🚀 [submit] DÉBUT DE LA SOUMISSION');
    console.log('═══════════════════════════════════════');
    console.log('📋 [submit] Formulaire:', {
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      email: form.email,
      contactMode: contactMode,
      isOwner: isOwner
    });
    
    setSaving(true);
    
    try {
      const payload = new FormData();
      
      // ✅ Champs communs
      payload.append('firstName', form.firstName);
      payload.append('lastName', form.lastName);
      payload.append('fullName', `${form.firstName} ${form.lastName}`.trim());
      payload.append('phone', form.phone);
      
      // ✅ Si mode physique : envoyer tous les champs
      if (contactMode === 'physique') {
        payload.append('email', form.email || '');
        payload.append('address', form.address || '');
        payload.append('profession', form.profession || '');
        payload.append('documentType', form.documentType);
        payload.append('documentNumber', form.documentNumber);
        payload.append('birthDate', form.birthDate || '');
        payload.append('birthPlace', form.birthPlace || '');
        payload.append('nationality', form.nationality || '');
        payload.append('emergencyContact', form.emergencyContact || '');
        
        if (front) payload.append('documentFront', front);
        if (back) payload.append('documentBack', back);
      }
      
      // ✅ Champs spécifiques
      if (!isOwner) {
        payload.append('clientType', form.clientType);
        payload.append('status', form.status);
        payload.append('contactMode', contactMode);
      }
      
      console.log('📤 [submit] Envoi POST vers:', endpoint);
      console.log('📤 [submit] Payload:', {
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
        email: form.email
      });
      
      const response = await api.post(endpoint, payload, { 
        headers: { 'Content-Type': 'multipart/form-data' } 
      });
      
      console.log('✅ [submit] Réponse reçue !');
      console.log('✅ [submit] Status HTTP:', response.status);
      console.log('✅ [submit] Données complètes:', JSON.stringify(response.data, null, 2));
      
      // ✅ Analyse détaillée de la réponse
      const notificationResults = response.data?.data?.notificationResults;
      console.log('🔍 [submit] notificationResults:', notificationResults);
      
      const whatsappResult = notificationResults?.find((item) => item.channel === 'whatsapp');
      console.log('🔍 [submit] whatsappResult:', whatsappResult);
      
      const whatsappLink = whatsappResult?.manualLink;
      console.log('🔗 [submit] whatsappLink:', whatsappLink);
      console.log('📊 [submit] Type:', typeof whatsappLink);
      console.log('📏 [submit] Longueur:', whatsappLink?.length);
      
      if (!whatsappLink) {
        console.warn('⚠️ [submit] ═══ AUCUN LIEN WHATSAPP ═══');
        console.warn('   Vérifier:');
        console.warn('   1. Numéro téléphone:', form.phone);
        console.warn('   2. Statut whatsapp:', whatsappResult?.status);
        console.warn('   3. Erreur:', whatsappResult?.error);
        console.warn('   4. Tous les résultats:', notificationResults);
      }
      
      // Réinitialiser le formulaire
      setForm({
        firstName: '', lastName: '', phone: '', email: '', address: '', profession: '',
        documentType: '', documentNumber: '', birthDate: '', birthPlace: '',
        nationality: '', clientType: 'particulier', status: isOwner ? 'actif' : 'prospect',
        emergencyContact: ''
      });
      setFront(null); setBack(null); setOpen(false);
      setContactMode('physique');
      onResult(`${isOwner ? 'Propriétaire' : 'Client'} enregistré`, 'success');
      
      console.log('🔄 [submit] Rechargement de la liste...');
      await load();
      console.log('✅ [submit] Liste rechargée');
      
      // ✅ CORRECTION : Ouvrir WhatsApp
      if (whatsappLink) {
        console.log('═══════════════════════════════════════');
        console.log('📱 [submit] OUVERTURE WHATSAPP');
        console.log('═══════════════════════════════════════');
        console.log('🔗 [submit] URL:', whatsappLink);
        console.log('⏱️ [submit] Délai de 300ms pour laisser les logs s\'afficher...');
        
        // ✅ Délai pour laisser les logs s'afficher AVANT la redirection
        setTimeout(() => {
          console.log('🚀 [submit] OUVERTURE MAINTENANT');
          console.log('🚀 [submit] window.location.href =', whatsappLink);
          
          // ✅ Test 1 : Essayer window.open en priorité (comme dans la console)
          try {
            const newWin = window.open(whatsappLink, '_blank');
            console.log('📱 [submit] window.open résultat:', newWin);
            
            if (!newWin || newWin.closed || typeof newWin.closed === 'undefined') {
              console.warn('⚠️ [submit] window.open BLOQUÉ par le navigateur');
              console.warn('⚠️ [submit] Redirection dans le même onglet...');
              window.location.href = whatsappLink;
            } else {
              console.log('✅ [submit] Nouvel onglet ouvert avec succès');
            }
          } catch (err) {
            console.error('❌ [submit] Erreur window.open:', err);
            console.log('🔄 [submit] Fallback: redirection même onglet');
            window.location.href = whatsappLink;
          }
        }, 300);
        
        return; // ✅ Empêcher la suite
      } else {
        console.warn('⚠️ [submit] Pas de redirection (pas de lien WhatsApp)');
      }
    } catch (error) { 
      console.error('═══════════════════════════════════════');
      console.error('❌ [submit] ERREUR');
      console.error('═══════════════════════════════════════');
      console.error('❌ Message:', error.message);
      console.error('❌ Status:', error.response?.status);
      console.error('❌ Réponse backend:', error.response?.data);
      console.error('❌ Stack:', error.stack);
      onResult(error.response?.data?.error || 'Enregistrement impossible'); 
    } finally {
      setSaving(false);
      console.log('🏁 [submit] FIN DE LA SOUMISSION');
      console.log('═══════════════════════════════════════');
    }
  }

  // Fonction de suppression
  async function handleDeleteItem() {
    if (!itemToDelete) return;
    setDeleting(itemToDelete.id);
    try {
      await api.delete(`${endpoint}/${itemToDelete.id}`);
      onResult(`${isOwner ? 'Propriétaire' : 'Client'} supprimé avec succès`, 'success');
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      load();
    } catch (error) {
      console.error('❌ [handleDeleteItem] ERREUR:', error);
      onResult(error.response?.data?.error || 'Impossible de supprimer');
    } finally {
      setDeleting(null);
    }
  }

  // Navigation vers les détails
  function handleRowClick(item) {
    if (onNavigate && item.id) {
      if (isOwner) {
        onNavigate(`owners/${item.id}`);
      } else {
        onNavigate(`clients/${item.id}`);
      }
    }
  }

  // Colonnes du tableau
  const columns = [
    ['fullName', 'Nom complet'], 
    ['phone', 'Téléphone'], 
    ['email', 'Adresse e-mail'], 
    [isOwner ? 'address' : 'profession', isOwner ? 'Adresse' : 'Profession'], 
    ['documentNumber', 'N° pièce'],
    ['action', 'Action']
  ];

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">RÉFÉRENTIEL</p>
          <h2>{title}</h2>
          <p className="muted">Ajoutez une pièce d'identité à la fiche.</p>
        </div>
        <button className="primary" onClick={() => setOpen(!open)}>
          {open ? 'Fermer' : 'Ajouter'}
        </button>
      </div>

      {open && (
        <form className="form-panel" onSubmit={submit}>
          {/* ✅ Sélection du mode de contact (uniquement pour les clients) */}
          {!isOwner && (
            <div className="contact-mode-selector">
              <label className="contact-mode-label">
                <input 
                  type="radio" 
                  name="contactMode" 
                  value="physique" 
                  checked={contactMode === 'physique'} 
                  onChange={() => setContactMode('physique')} 
                />
                Client physique
              </label>
              <label className="contact-mode-label">
                <input 
                  type="radio" 
                  name="contactMode" 
                  value="en_ligne" 
                  checked={contactMode === 'en_ligne'} 
                  onChange={() => setContactMode('en_ligne')} 
                />
                Client en ligne
              </label>
            </div>
          )}

          {/* ✅ Formulaire pour client en ligne */}
          {contactMode === 'en_ligne' && !isOwner ? (
            <div className="form-grid online-form">
              <label>
                <span className="label-text">Nom complet <b>*</b></span>
                <input 
                  name="lastName" 
                  required 
                  value={form.lastName} 
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })} 
                  placeholder="Nom complet du client" 
                />
              </label>
              <label>
                <span className="label-text">Téléphone <b>*</b></span>
                <input 
                  name="phone" 
                  required 
                  value={form.phone} 
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} 
                  placeholder="Numéro de téléphone" 
                />
              </label>
            </div>
          ) : (
            /* ✅ Formulaire complet pour client physique */
            <>
              <div className="form-grid">
                {/* Identité */}
                <label><span className="label-text">Prénom <b>*</b></span>
                  <input name="firstName" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="Prénom" />
                </label>
                <label><span className="label-text">Nom <b>*</b></span>
                  <input name="lastName" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Nom" />
                </label>
                <label><span className="label-text">Date de naissance</span>
                  <input type="date" name="birthDate" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
                </label>
                <label><span className="label-text">Lieu de naissance</span>
                  <input name="birthPlace" value={form.birthPlace} onChange={(e) => setForm({ ...form, birthPlace: e.target.value })} placeholder="Lieu de naissance" />
                </label>
                <label><span className="label-text">Nationalité</span>
                  <input name="nationality" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} placeholder="Ex: Ivoirienne" />
                </label>
                <label><span className="label-text">Profession</span>
                  <input name="profession" value={form.profession} onChange={(e) => setForm({ ...form, profession: e.target.value })} placeholder="Profession" />
                </label>
                
                {/* Contact */}
                <label><span className="label-text">Téléphone <b>*</b></span>
                  <input name="phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Téléphone" />
                </label>
                <label><span className="label-text">Email</span>
                  <input type="email" name="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" />
                </label>
                <label><span className="label-text">Adresse / Domicile</span>
                  <input name="address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Adresse" />
                </label>
                
                {/* Type et statut */}
                {!isOwner && (
                  <label><span className="label-text">Type de client</span>
                    <select name="clientType" value={form.clientType} onChange={(e) => setForm({ ...form, clientType: e.target.value })}>
                      <option value="particulier">Particulier</option>
                      <option value="entreprise">Entreprise</option>
                      <option value="agence">Agence</option>
                    </select>
                  </label>
                )}
                {!isOwner && (
                  <label><span className="label-text">Statut</span>
                    <select name="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="prospect">Prospect</option>
                      <option value="client">Client</option>
                    </select>
                  </label>
                )}
                
                {/* Pièce d'identité */}
                <label><span className="label-text">Type de pièce</span>
                  <select name="documentType" value={form.documentType} onChange={(e) => setForm({ ...form, documentType: e.target.value })}>
                    <option value="">Sélectionner</option>
                    <option value="cni">CNI</option>
                    <option value="passport">Passeport</option>
                    <option value="permis">Permis de conduire</option>
                    {!isOwner && <option value="rccm">RCCM</option>}
                  </select>
                </label>
                <label><span className="label-text">N° de pièce</span>
                  <input name="documentNumber" value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} placeholder="N° de la pièce" />
                </label>
                
                {/* Contact d'urgence pour clients */}
                {!isOwner && (
                  <label><span className="label-text">Contact d'urgence</span>
                    <input name="emergencyContact" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} placeholder="Téléphone d'urgence" />
                  </label>
                )}
              </div>
              
              {/* Upload documents - uniquement pour physique */}
              <div className="identity-upload-grid">
                <label><span className="label-text">Pièce recto {isOwner && <b>*</b>}</span>
                  <input type="file" name="documentFront" required={isOwner} accept="image/jpeg,image/png,image/webp" onChange={(e) => setFront(e.target.files?.[0] || null)} />
                </label>
                <label><span className="label-text">Pièce verso {isOwner && <b>*</b>}</span>
                  <input type="file" name="documentBack" required={isOwner} accept="image/jpeg,image/png,image/webp" onChange={(e) => setBack(e.target.files?.[0] || null)} />
                </label>
              </div>
              <small>JPG, PNG ou WebP · 5 Mo maximum par fichier</small>
            </>
          )}
          
          <button className="primary" disabled={saving}>
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </form>
      )}

      {/* Tableau */}
      <div className="table-panel">
        {items.length > 0 ? (
          <div className="table-scroll">
            <table className="contacts-table">
              <thead>
                <tr>
                  {columns.map(([key, label]) => (
                    <th key={key}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const fullName = item.fullName || 
                    `${item.first_name || item.firstName || ''} ${item.last_name || item.lastName || ''}`.trim();
                  const phone = item.phone || '—';
                  const email = item.email || '—';
                  const profession = item.profession || '—';
                  const address = item.address || '—';
                  const documentNumber = item.documentNumber || item.id_card_number || '—';
                  
                  return (
                    <tr key={item.id} className="clickable-row" style={{ cursor: 'pointer' }}>
                      <td onClick={() => handleRowClick(item)}>{fullName || '—'}</td>
                      <td onClick={() => handleRowClick(item)}>{phone}</td>
                      <td onClick={() => handleRowClick(item)}>{email}</td>
                      <td onClick={() => handleRowClick(item)}>{isOwner ? address : profession}</td>
                      <td onClick={() => handleRowClick(item)}>{documentNumber}</td>
                      <td>
                        <button 
                          className="btn-delete" 
                          onClick={() => { setItemToDelete(item); setShowDeleteConfirm(true); }}
                          title="Supprimer"
                        >
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text={`Aucun ${isOwner ? 'propriétaire' : 'client'} enregistré.`} />
        )}
      </div>

      {/* Modal de confirmation de suppression */}
      {showDeleteConfirm && itemToDelete && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirmer la suppression</h3>
              <button className="modal-close" onClick={() => setShowDeleteConfirm(false)}>Fermer</button>
            </div>
            <div className="modal-body">
              <p>
                Êtes-vous sûr de vouloir supprimer{' '}
                <strong>
                  {itemToDelete.fullName || 
                    `${itemToDelete.first_name || itemToDelete.firstName || ''} ${itemToDelete.last_name || itemToDelete.lastName || ''}`.trim()}
                </strong> ?
              </p>
              <p className="warning-text">
                Cette action est irréversible. Tous les contrats associés seront également supprimés.
              </p>
            </div>
            <div className="modal-footer">
              <button className="secondary" onClick={() => setShowDeleteConfirm(false)}>
                Annuler
              </button>
              <button className="delete-confirm-button" onClick={handleDeleteItem} disabled={deleting === itemToDelete.id}>
                {deleting === itemToDelete.id ? 'Suppression...' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .contacts-table {
          width: 100%;
          border-collapse: collapse;
        }
        .contacts-table th {
          text-align: left;
          padding: 12px 14px;
          border-bottom: 2px solid #e5e1db;
          color: #899398;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 700;
        }
        .contacts-table td {
          padding: 12px 14px;
          border-bottom: 1px solid #f0ede8;
          font-size: 13px;
        }
        .clickable-row:hover td {
          background: #f5f3ef;
          cursor: pointer;
        }
        .clickable-row:active td {
          background: #e8e4de;
        }
        .btn-delete {
          background: #fff0ed;
          border: 1px solid #f5c6c0;
          border-radius: 4px;
          padding: 4px 8px;
          cursor: pointer;
          font-size: 12px;
        }
        .btn-delete:hover {
          background: #fde8e5;
        }
        
        .contact-mode-selector {
          display: flex;
          gap: 16px;
          width: 100%;
          margin-bottom: 10px;
          padding: 10px;
          background: #f8f9fa;
          border-radius: 6px;
        }
        .contact-mode-label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          padding: 8px 12px;
          border: 1px solid #d9d5ce;
          border-radius: 6px;
          background: #fff;
        }
        .contact-mode-label input[type="radio"] {
          cursor: pointer;
        }
        .online-form {
          width: 100%;
          max-width: 400px;
        }
        
        .form-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 14px;
          flex: 1;
        }
        .form-grid label {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 11px;
          font-weight: 700;
          color: #59666b;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .form-grid input,
        .form-grid select {
          padding: 10px 12px;
          border: 1px solid #d9d5ce;
          border-radius: 5px;
          font-size: 13px;
          background: #fbfaf8;
        }
        .form-grid input:focus,
        .form-grid select:focus {
          border-color: #6a91a5;
          outline: none;
          box-shadow: 0 0 0 3px #e2eef1;
        }
        .form-panel {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          align-items: flex-end;
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 18px;
          margin-bottom: 18px;
        }
        .identity-upload-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
          width: 100%;
        }
        .identity-upload-grid label {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 11px;
          font-weight: 700;
          color: #59666b;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .identity-upload-grid input[type="file"] {
          padding: 8px;
          border: 1px dashed #d9d5ce;
          border-radius: 5px;
          background: #fbfaf8;
        }
        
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
        .modal-content {
          background: #fff;
          border-radius: 8px;
          width: 90%;
          max-width: 450px;
          max-height: 80vh;
          overflow-y: auto;
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid #e5e1db;
        }
        .modal-header h3 {
          margin: 0;
          color: #a44231;
        }
        .modal-close {
          background: none;
          border: none;
          font-size: 20px;
          cursor: pointer;
        }
        .modal-body {
          padding: 20px;
        }
        .warning-text {
          color: #a44231;
          font-size: 12px;
          margin-top: 10px;
        }
        .modal-footer {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
          padding: 16px 20px;
          border-top: 1px solid #e5e1db;
        }
        .delete-confirm-button {
          background: #a44231;
          border: none;
          border-radius: 6px;
          padding: 8px 16px;
          cursor: pointer;
          font-size: 13px;
          color: #fff;
          font-weight: 600;
        }
        .delete-confirm-button:hover {
          background: #8b3628;
        }
        
        @media (max-width: 768px) {
          .form-grid {
            grid-template-columns: 1fr;
          }
          .identity-upload-grid {
            grid-template-columns: 1fr;
          }
          .form-panel {
            flex-direction: column;
          }
          .contact-mode-selector {
            flex-direction: column;
          }
        }
      `}</style>
    </section>
  );
}