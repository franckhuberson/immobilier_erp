import { useEffect, useState, useRef } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function ClientDetailPage({ onResult, onNavigate, page }) {
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ✅ État pour le mode édition
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    address: '',
    profession: '',
    clientType: 'particulier',
    status: 'prospect',
    documentType: '',
    documentNumber: '',
    birthDate: '',
    birthPlace: '',
    nationality: '',
    emergencyContact: ''
  });
  const [newPhoto, setNewPhoto] = useState(null);
  const [newFront, setNewFront] = useState(null);
  const [newBack, setNewBack] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [frontPreview, setFrontPreview] = useState(null);
  const [backPreview, setBackPreview] = useState(null);
  const photoInputRef = useRef(null);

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

        // ✅ Initialiser le formulaire avec les données du client
        setForm({
          firstName: clientData.first_name || '',
          lastName: clientData.last_name || '',
          phone: clientData.phone || '',
          email: clientData.email || '',
          address: clientData.address || '',
          profession: clientData.profession || '',
          clientType: clientData.client_type || 'particulier',
          status: clientData.status || 'prospect',
          documentType: clientData.id_document_type || '',
          documentNumber: clientData.id_card_number || '',
          birthDate: clientData.birth_date?.slice(0, 10) || '',
          birthPlace: clientData.birth_place || '',
          nationality: clientData.nationality || '',
          emergencyContact: clientData.emergency_contact || ''
        });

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

  // ============================================================
  // GESTION DES CHAMPS DU FORMULAIRE
  // ============================================================
  function updateForm(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNewPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleFrontChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNewFront(file);
    setFrontPreview(URL.createObjectURL(file));
  }

  function handleBackChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNewBack(file);
    setBackPreview(URL.createObjectURL(file));
  }

  function cancelEdit() {
    setEditMode(false);
    setNewPhoto(null);
    setNewFront(null);
    setNewBack(null);
    setPhotoPreview(null);
    setFrontPreview(null);
    setBackPreview(null);

    // Réinitialiser le formulaire
    if (client) {
      setForm({
        firstName: client.first_name || '',
        lastName: client.last_name || '',
        phone: client.phone || '',
        email: client.email || '',
        address: client.address || '',
        profession: client.profession || '',
        clientType: client.client_type || 'particulier',
        status: client.status || 'prospect',
        documentType: client.id_document_type || '',
        documentNumber: client.id_card_number || '',
        birthDate: client.birth_date?.slice(0, 10) || '',
        birthPlace: client.birth_place || '',
        nationality: client.nationality || '',
        emergencyContact: client.emergency_contact || ''
      });
    }
  }

  // ============================================================
  // SAUVEGARDE DES MODIFICATIONS
  // ============================================================
  async function handleSave(event) {
    event.preventDefault();
    if (!form.firstName || !form.lastName || !form.phone) {
      return onResult?.('Le prénom, le nom et le téléphone sont obligatoires', 'error');
    }

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('firstName', form.firstName);
      payload.append('lastName', form.lastName);
      payload.append('fullName', `${form.firstName} ${form.lastName}`.trim());
      payload.append('phone', form.phone);
      payload.append('email', form.email || '');
      payload.append('address', form.address || '');
      payload.append('profession', form.profession || '');
      payload.append('clientType', form.clientType);
      payload.append('status', form.status);
      payload.append('documentType', form.documentType || '');
      payload.append('documentNumber', form.documentNumber || '');
      payload.append('birthDate', form.birthDate || '');
      payload.append('birthPlace', form.birthPlace || '');
      payload.append('nationality', form.nationality || '');
      payload.append('emergencyContact', form.emergencyContact || '');

      if (newPhoto) payload.append('photo', newPhoto);
      if (newFront) payload.append('documentFront', newFront);
      if (newBack) payload.append('documentBack', newBack);

      await api.put(`/clients/${id}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      onResult?.('Client mis à jour avec succès', 'success');

      // Recharger les données
      const response = await api.get(`/clients/${id}`);
      const clientData = response.data?.data || response.data;
      setClient(clientData);

      // Réinitialiser les fichiers
      setNewPhoto(null);
      setNewFront(null);
      setNewBack(null);
      setPhotoPreview(null);
      setFrontPreview(null);
      setBackPreview(null);
      setEditMode(false);
    } catch (error) {
      console.error("❌ [handleSave] ERREUR:", error);
      const errorMsg = error.response?.data?.error || 'Impossible de mettre à jour le client';
      onResult?.(errorMsg, 'error');
    } finally {
      setSaving(false);
    }
  }

  // ============================================================
  // FORMATTERS
  // ============================================================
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
    if (path.startsWith('blob:')) return path; // Pour les previews
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const backendOrigin = baseUrl.replace(/\/api\/?$/, '');
    return `${backendOrigin}${path}`;
  };

  if (loading) return <Loading text="Chargement des données..." />;
  if (error) return <Empty text={error} />;
  if (!client) return <Empty text="Client non trouvé" />;

  const totalContracts = client.contracts?.length || 0;
  const activeContracts = client.contracts?.filter(c => c.status === 'active' || c.status === 'signed').length || 0;
  const displayPhoto = photoPreview || getImageUrl(client.photo_url);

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

          {/* ✅ BOUTON MODIFIER / ANNULER */}
          {!editMode ? (
            <button
              className="edit-button"
              onClick={() => setEditMode(true)}
            >
              ✏️ Modifier
            </button>
          ) : (
            <button
              className="cancel-button"
              onClick={cancelEdit}
              disabled={saving}
            >
              ✖ Annuler
            </button>
          )}
        </div>

        {!editMode ? (
          // ============================================================
          // MODE LECTURE
          // ============================================================
          <>
            <div className="client-header-info">
              <div className="client-avatar">
                {displayPhoto ? (
                  <img
                    src={displayPhoto}
                    alt={`${client.first_name} ${client.last_name}`}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML = `<span class="avatar-placeholder">${client.first_name?.[0] || ''}${client.last_name?.[0] || ''}</span>`;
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
          </>
        ) : (
          // ============================================================
          // MODE ÉDITION
          // ============================================================
          <form className="edit-form" onSubmit={handleSave}>
            <div className="edit-header">
              <div className="edit-avatar-section">
                <div className="client-avatar">
                  {displayPhoto ? (
                    <img
                      src={displayPhoto}
                      alt="Photo"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <span className="avatar-placeholder">
                      {form.firstName?.[0] || '?'}{form.lastName?.[0] || ''}
                    </span>
                  )}
                </div>
                <label className="photo-upload-btn">
                  📷 Changer la photo
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    hidden
                  />
                </label>
              </div>

              <div className="edit-fields-primary">
                <label>
                  <span className="label-text">Prénom <b>*</b></span>
                  <input
                    name="firstName"
                    required
                    value={form.firstName}
                    onChange={updateForm}
                    placeholder="Prénom"
                  />
                </label>
                <label>
                  <span className="label-text">Nom <b>*</b></span>
                  <input
                    name="lastName"
                    required
                    value={form.lastName}
                    onChange={updateForm}
                    placeholder="Nom"
                  />
                </label>
                <label>
                  <span className="label-text">Téléphone <b>*</b></span>
                  <input
                    name="phone"
                    required
                    value={form.phone}
                    onChange={updateForm}
                    placeholder="Téléphone"
                  />
                </label>
                <label>
                  <span className="label-text">Email</span>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={updateForm}
                    placeholder="Email"
                  />
                </label>
              </div>
            </div>

            <div className="edit-grid">
              <label>
                <span className="label-text">Adresse / Domicile</span>
                <input
                  name="address"
                  value={form.address}
                  onChange={updateForm}
                  placeholder="Adresse"
                />
              </label>
              <label>
                <span className="label-text">Profession</span>
                <input
                  name="profession"
                  value={form.profession}
                  onChange={updateForm}
                  placeholder="Profession"
                />
              </label>
              <label>
                <span className="label-text">Date de naissance</span>
                <input
                  type="date"
                  name="birthDate"
                  value={form.birthDate}
                  onChange={updateForm}
                />
              </label>
              <label>
                <span className="label-text">Lieu de naissance</span>
                <input
                  name="birthPlace"
                  value={form.birthPlace}
                  onChange={updateForm}
                  placeholder="Lieu de naissance"
                />
              </label>
              <label>
                <span className="label-text">Nationalité</span>
                <input
                  name="nationality"
                  value={form.nationality}
                  onChange={updateForm}
                  placeholder="Nationalité"
                />
              </label>
              <label>
                <span className="label-text">Contact d'urgence</span>
                <input
                  name="emergencyContact"
                  value={form.emergencyContact}
                  onChange={updateForm}
                  placeholder="Téléphone d'urgence"
                />
              </label>
              <label>
                <span className="label-text">Type de client</span>
                <select name="clientType" value={form.clientType} onChange={updateForm}>
                  <option value="particulier">Particulier</option>
                  <option value="entreprise">Entreprise</option>
                  <option value="agence">Agence</option>
                </select>
              </label>
              <label>
                <span className="label-text">Statut</span>
                <select name="status" value={form.status} onChange={updateForm}>
                  <option value="prospect">Prospect</option>
                  <option value="en_visite">En visite</option>
                  <option value="en_negociation">En négociation</option>
                  <option value="client">Client</option>
                  <option value="inactif">Inactif</option>
                </select>
              </label>
              <label>
                <span className="label-text">Type de pièce</span>
                <select name="documentType" value={form.documentType} onChange={updateForm}>
                  <option value="">Sélectionner</option>
                  <option value="cni">CNI</option>
                  <option value="passport">Passeport</option>
                  <option value="permis">Permis de conduire</option>
                  <option value="rccm">RCCM</option>
                </select>
              </label>
              <label>
                <span className="label-text">N° de pièce</span>
                <input
                  name="documentNumber"
                  value={form.documentNumber}
                  onChange={updateForm}
                  placeholder="N° de la pièce"
                />
              </label>
            </div>

            {/* Upload pièces d'identité */}
            <div className="edit-documents">
              <h4>Pièces d'identité</h4>
              <div className="documents-upload-grid">
                <div className="upload-item">
                  <span className="label-text">Pièce recto</span>
                  {(frontPreview || client.id_card_front_url) && (
                    <img
                      src={frontPreview || getImageUrl(client.id_card_front_url)}
                      alt="Recto"
                      className="upload-preview"
                    />
                  )}
                  <label className="upload-btn">
                    📁 {frontPreview ? 'Changer' : 'Ajouter'} recto
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFrontChange}
                      hidden
                    />
                  </label>
                </div>
                <div className="upload-item">
                  <span className="label-text">Pièce verso</span>
                  {(backPreview || client.id_card_back_url) && (
                    <img
                      src={backPreview || getImageUrl(client.id_card_back_url)}
                      alt="Verso"
                      className="upload-preview"
                    />
                  )}
                  <label className="upload-btn">
                    📁 {backPreview ? 'Changer' : 'Ajouter'} verso
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleBackChange}
                      hidden
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="edit-actions">
              <button
                type="button"
                className="secondary"
                onClick={cancelEdit}
                disabled={saving}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="primary"
                disabled={saving}
              >
                {saving ? '💾 Enregistrement...' : '💾 Enregistrer les modifications'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Métriques et contrats (uniquement en mode lecture) */}
      {!editMode && (
        <>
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
                client.contracts?.reduce((sum, c) => sum + (Number(c.total_amount) || 0), 0)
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
        </>
      )}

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
        .edit-button {
          background: #173b56;
          color: #fff;
          border: none;
          padding: 10px 18px;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
          font-size: 13px;
        }
        .edit-button:hover {
          background: #0f2a3f;
        }
        .cancel-button {
          background: #fff0ed;
          color: #a44231;
          border: 1px solid #f5c6c0;
          padding: 10px 18px;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
          font-size: 13px;
        }
        .cancel-button:hover:not(:disabled) {
          background: #fde8e5;
        }
        .cancel-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* ============================================================
           MODE LECTURE
           ============================================================ */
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

        /* ============================================================
           MODE ÉDITION
           ============================================================ */
        .edit-form {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 8px;
          padding: 22px;
          margin-top: 10px;
        }
        .edit-header {
          display: flex;
          gap: 24px;
          margin-bottom: 24px;
          align-items: flex-start;
        }
        .edit-avatar-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .photo-upload-btn {
          background: #edf4f5;
          border: 1px solid #c8dadd;
          border-radius: 6px;
          padding: 8px 12px;
          cursor: pointer;
          font-size: 12px;
          color: #285c6d;
          font-weight: 600;
          text-align: center;
          white-space: nowrap;
        }
        .photo-upload-btn:hover {
          background: #dcebee;
        }
        .edit-fields-primary {
          flex: 1;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 14px;
        }
        .edit-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 14px;
          margin-bottom: 20px;
        }
        .edit-form label,
        .edit-grid label,
        .edit-fields-primary label {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .edit-form .label-text {
          font-size: 11px;
          font-weight: 700;
          color: #59666b;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .edit-form input,
        .edit-form select,
        .edit-grid input,
        .edit-grid select {
          padding: 10px 12px;
          border: 1px solid #d9d5ce;
          border-radius: 5px;
          font-size: 13px;
          background: #fbfaf8;
        }
        .edit-form input:focus,
        .edit-form select:focus {
          border-color: #6a91a5;
          outline: none;
          box-shadow: 0 0 0 3px #e2eef1;
        }

        .edit-documents {
          margin-bottom: 20px;
          padding-top: 16px;
          border-top: 1px solid #eeeae4;
        }
        .edit-documents h4 {
          margin: 0 0 12px 0;
          font-size: 13px;
          color: #59666b;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .documents-upload-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        .upload-item {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .upload-preview {
          width: 100%;
          height: 140px;
          object-fit: cover;
          border-radius: 6px;
          border: 1px solid #ddd;
        }
        .upload-btn {
          background: #f8f9fa;
          border: 1px dashed #d9d5ce;
          border-radius: 6px;
          padding: 10px;
          text-align: center;
          cursor: pointer;
          font-size: 12px;
          color: #52656b;
          font-weight: 600;
        }
        .upload-btn:hover {
          background: #eef2f3;
          border-color: #9aabb1;
        }

        .edit-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          padding-top: 16px;
          border-top: 1px solid #eeeae4;
        }
        .edit-actions button {
          padding: 10px 20px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          border: none;
        }
        .edit-actions .secondary {
          background: #f8f9fa;
          color: #52656b;
          border: 1px solid #d9d5ce;
        }
        .edit-actions .secondary:hover:not(:disabled) {
          background: #eef2f3;
        }
        .edit-actions .primary {
          background: #173b56;
          color: #fff;
        }
        .edit-actions .primary:hover:not(:disabled) {
          background: #0f2a3f;
        }
        .edit-actions button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* ============================================================
           BADGES
           ============================================================ */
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

        /* ============================================================
           MÉTRIQUES
           ============================================================ */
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

        /* ============================================================
           CONTRATS
           ============================================================ */
        .detail-contracts h2 {
          margin: 0 0 16px 0;
          font-size: 18px;
        }
        .contracts-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 14px;
        }
        .contract-card {
          background: #fff;
          border: 1px solid #e5e1db;
          border-radius: 7px;
          padding: 16px 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .contract-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
        }
        .contract-header h3 {
          margin: 0;
          font-size: 15px;
        }
        .contract-property {
          font-size: 12px;
          color: #78838a;
        }
        .contract-details {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 13px;
          color: #52656b;
        }
        .contract-amount {
          font-weight: 700;
          color: #173b56;
        }
        .contract-tenant,
        .contract-owner {
          font-size: 12px;
          color: #59666b;
          border-top: 1px solid #eeeae4;
          padding-top: 8px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .tenant-phone {
          color: #78838a;
        }

        @media (max-width: 720px) {
          .client-detail-page { padding: 14px; }
          .detail-nav { flex-wrap: wrap; gap: 10px; }
          .client-header-info { flex-direction: column; align-items: flex-start; text-align: left; }
          .edit-header { flex-direction: column; }
          .edit-fields-primary { grid-template-columns: 1fr; }
          .documents-upload-grid { grid-template-columns: 1fr; }
          .detail-metrics { grid-template-columns: 1fr; }
          .contracts-grid { grid-template-columns: 1fr; }
          .documents-grid { flex-direction: column; }
          .edit-actions { flex-direction: column-reverse; }
          .edit-actions button { width: 100%; }
        }
      `}</style>
    </section>
  );
}
