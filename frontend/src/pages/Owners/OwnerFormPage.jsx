import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import CompositionPicker from '../../components/Form/CompositionPicker.jsx';
import Empty from '../../components/common/Empty.jsx';

const propertyTypes = [
  ['appartement', 'Appartement'],
  ['villa', 'Villa'],
  ['terrain', 'Terrain'],
  ['immeuble', 'Immeuble'],
  ['magasin', 'Magasin'],
  ['bureau', 'Bureau'],
  ['local_commercial', 'Local commercial'],
  ['autre', 'Autre']
];

const statusOptions = [
  ['disponible', 'Disponible'],
  ['non_disponible', 'Non disponible']
];

const objectiveOptions = [
  ['loue', 'À louer'],
  ['en_vente', 'À vendre'],
  ['en_travaux', 'En travaux']
];

const columns = [
  ['reference', 'Référence'],
  ['ownerName', 'Propriétaire'],
  ['propertyType', 'Type'],
  ['address', 'Adresse'],
  ['status', 'Statut'],
  ['objective', 'Objectif'],
  ['action', 'Action']
];

export default function PropertyFormPage({ onResult, onNavigate }) {
  const [items, setItems] = useState([]);
  const [owners, setOwners] = useState([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // ✅ États pour la suppression de bien
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(null);
  
  // ✅ États pour la suppression de propriétaire
  const [showDeleteOwnerConfirm, setShowDeleteOwnerConfirm] = useState(false);
  const [ownerToDelete, setOwnerToDelete] = useState(null);
  const [deletingOwner, setDeletingOwner] = useState(null);
  
  const [form, setForm] = useState({
    ownerId: '',
    address: '',
    ilot: '',
    lot: '',
    propertyType: 'appartement',
    surface: '',
    description: '',
    compositions: [],
    status: 'disponible',
    objective: '',
    monthlyRent: '',
    salePrice: '',
    mapsUrl: ''
  });

  async function load() {
    try {
      const [propertyResponse, ownerResponse] = await Promise.all([
        api.get('/properties'),
        api.get('/owners')
      ]);
      
      const normalizeArray = (response, key) => {
        const data = response.data || response;
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.data)) return data.data;
        if (Array.isArray(data?.[key])) return data[key];
        return [];
      };
      
      setItems(normalizeArray(propertyResponse, 'properties'));
      setOwners(normalizeArray(ownerResponse, 'owners'));
    } catch (error) {
      console.error('❌ [load] Erreur:', error);
      onResult(error.response?.data?.error || 'Biens indisponibles');
    }
  }

  useEffect(() => {
    load();
  }, []);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    
    try {
      if (!form.ownerId) {
        onResult('Veuillez sélectionner un propriétaire');
        setSaving(false);
        return;
      }
      if (!form.address.trim()) {
        onResult('L\'adresse est obligatoire');
        setSaving(false);
        return;
      }
      if (!form.objective) {
        onResult('L\'objectif est obligatoire');
        setSaving(false);
        return;
      }

      const payload = {
        ownerId: form.ownerId,
        address: form.address,
        ilot: form.ilot || null,
        lot: form.lot || null,
        propertyType: form.propertyType,
        surface: form.surface ? parseFloat(form.surface) : null,
        description: form.description || null,
        compositions: form.compositions,
        status: form.status,
        objective: form.objective,
        monthlyRent: form.monthlyRent ? parseFloat(form.monthlyRent) : null,
        salePrice: form.salePrice ? parseFloat(form.salePrice) : null,
        mapsUrl: form.mapsUrl || null
      };

      console.log('📤 [submit] Payload:', payload);

      await api.post('/properties', payload, {
        headers: { 'Content-Type': 'application/json' }
      });

      setForm({
        ownerId: '', address: '', ilot: '', lot: '', propertyType: 'appartement',
        surface: '', description: '', compositions: [], status: 'disponible',
        objective: '', monthlyRent: '', salePrice: '', mapsUrl: ''
      });
      setOpen(false);
      onResult('Bien enregistré avec succès', 'success');
      load();
    } catch (error) {
      console.error('❌ [submit] Erreur:', error);
      onResult(error.response?.data?.error || 'Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  }

  // ✅ Suppression d'un bien
  async function handleDeleteItem() {
    if (!itemToDelete) return;
    setDeleting(itemToDelete.id);
    try {
      await api.delete(`/properties/${itemToDelete.id}`);
      onResult('Bien supprimé avec succès', 'success');
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      load();
    } catch (error) {
      console.error('❌ [handleDeleteItem] ERREUR:', error);
      if (error.response?.status === 404) {
        onResult('Bien introuvable');
        setShowDeleteConfirm(false);
        setItemToDelete(null);
        load();
      } else if (error.response?.status === 400) {
        onResult(error.response?.data?.error || 'Impossible de supprimer ce bien (contrats associés)');
        setShowDeleteConfirm(false);
        setItemToDelete(null);
      } else {
        onResult(error.response?.data?.error || 'Impossible de supprimer le bien');
      }
    } finally {
      setDeleting(null);
    }
  }

  // ✅ Suppression d'un propriétaire
  async function handleDeleteOwner() {
    if (!ownerToDelete) return;
    setDeletingOwner(ownerToDelete.id);
    try {
      console.log('[handleDeleteOwner] Suppression du propriétaire:', ownerToDelete.id);
      await api.delete(`/owners/${ownerToDelete.id}`);
      onResult('Propriétaire supprimé avec succès', 'success');
      setShowDeleteOwnerConfirm(false);
      setOwnerToDelete(null);
      load();
    } catch (error) {
      console.error('❌ [handleDeleteOwner] ERREUR:', error);
      if (error.response?.status === 404) {
        onResult('Propriétaire introuvable');
        setShowDeleteOwnerConfirm(false);
        setOwnerToDelete(null);
        load();
      } else if (error.response?.status === 400) {
        onResult(error.response?.data?.error || 'Impossible de supprimer ce propriétaire (biens associés)');
        setShowDeleteOwnerConfirm(false);
        setOwnerToDelete(null);
      } else {
        onResult(error.response?.data?.error || 'Impossible de supprimer le propriétaire');
      }
    } finally {
      setDeletingOwner(null);
    }
  }

  function getOwnerName(property) {
    if (property.ownerName) return property.ownerName;
    if (property.owners) {
      return `${property.owners.first_name || ''} ${property.owners.last_name || ''}`.trim() || '—';
    }
    const owner = owners.find(o => o.id === property.owner_id);
    if (owner) {
      return owner.fullName || `${owner.first_name || ''} ${owner.last_name || ''}`.trim();
    }
    return '—';
  }

  function getOwnerObject(property) {
    if (property.owners && property.owners.id) return property.owners;
    const owner = owners.find(o => o.id === property.owner_id);
    return owner || null;
  }

  function getPropertyTypeLabel(type) {
    const found = propertyTypes.find(([value]) => value === type);
    return found ? found[1] : type || '—';
  }

  const visibleItems = items.filter((item) => {
    if (filter !== 'all' && item.status !== filter) return false;
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      return (
        (item.reference || '').toLowerCase().includes(search) ||
        (item.address || '').toLowerCase().includes(search) ||
        (item.property_type || '').toLowerCase().includes(search)
      );
    }
    return true;
  });

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">RÉFÉRENTIEL</p>
          <h2>Biens immobiliers</h2>
          <p className="muted">Gérez votre parc immobilier</p>
        </div>
        <div className="section-actions">
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <select
            className="status-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">Tous les biens</option>
            {statusOptions.map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
          <button className="primary" onClick={() => setOpen(!open)}>
            {open ? 'Fermer' : 'Ajouter'}
          </button>
        </div>
      </div>

      {open && (
        <form className="form-panel property-form" onSubmit={submit}>
          <div className="form-grid">
            <label className="form-group">
              <span className="label-text">Propriétaire <b>*</b></span>
              <select required value={form.ownerId} onChange={updateForm} name="ownerId">
                <option value="">Sélectionner</option>
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.fullName || `${owner.first_name || ''} ${owner.last_name || ''}`.trim()}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-group">
              <span className="label-text">Type de bien <b>*</b></span>
              <select required value={form.propertyType} onChange={updateForm} name="propertyType">
                {propertyTypes.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label className="form-group">
              <span className="label-text">Adresse / Quartier <b>*</b></span>
              <input required value={form.address} onChange={updateForm} name="address" placeholder="Ex: Cocody, Abidjan" />
            </label>

            <label className="form-group">
              <span className="label-text">Îlot</span>
              <input value={form.ilot} onChange={updateForm} name="ilot" placeholder="Ex: 123" />
            </label>

            <label className="form-group">
              <span className="label-text">Lot</span>
              <input value={form.lot} onChange={updateForm} name="lot" placeholder="Ex: 456" />
            </label>

            <label className="form-group">
              <span className="label-text">Superficie (m²)</span>
              <input type="number" value={form.surface} onChange={updateForm} name="surface" placeholder="Ex: 250" min="0" />
            </label>

            <label className="form-group">
              <span className="label-text">Statut</span>
              <select value={form.status} onChange={updateForm} name="status">
                {statusOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label className="form-group">
              <span className="label-text">Objectif <b>*</b></span>
              <select required value={form.objective} onChange={updateForm} name="objective">
                <option value="">Sélectionner</option>
                {objectiveOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label className="form-group">
              <span className="label-text">Loyer mensuel (F CFA)</span>
              <input type="number" value={form.monthlyRent} onChange={updateForm} name="monthlyRent" placeholder="Ex: 150000" min="0" />
            </label>

            <label className="form-group">
              <span className="label-text">Prix de vente (F CFA)</span>
              <input type="number" value={form.salePrice} onChange={updateForm} name="salePrice" placeholder="Ex: 25000000" min="0" />
            </label>
          </div>

          <div className="form-group full-width">
            <span className="label-text">Compositions</span>
            <CompositionPicker
              value={form.compositions}
              onChange={(compositions) => setForm({ ...form, compositions })}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="secondary" onClick={() => setOpen(false)}>Annuler</button>
            <button className="primary" disabled={saving}>
              {saving ? 'Enregistrement...' : 'Enregistrer le bien'}
            </button>
          </div>
        </form>
      )}

      {/* ✅ Tableau des biens */}
      <div className="table-panel">
        {visibleItems.length > 0 ? (
          <div className="table-scroll">
            <table className="properties-table">
              <thead>
                <tr>
                  {columns.map(([key, label]) => (
                    <th key={key}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => {
                  const ownerObj = getOwnerObject(item);
                  return (
                    <tr key={item.id} className="clickable-row">
                      <td onClick={() => onNavigate && onNavigate(`properties/${item.id}`)}>
                        {item.reference || item.id?.slice(0, 8) || '—'}
                      </td>
                      <td onClick={(e) => { e.stopPropagation(); onNavigate && onNavigate(`properties/${item.id}`); }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span>{getOwnerName(item)}</span>
                          {ownerObj && (
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation();
                                setOwnerToDelete(ownerObj); 
                                setShowDeleteOwnerConfirm(true); 
                              }}
                              title="Supprimer ce propriétaire"
                              style={{
                                background: '#fff0ed',
                                border: '1px solid #f5c6c0',
                                borderRadius: '4px',
                                padding: '4px 10px',
                                cursor: 'pointer',
                                fontSize: '11px',
                                whiteSpace: 'nowrap',
                                color: '#a44231',
                                fontWeight: '600'
                              }}
                            >
                              Supprimer
                            </button>
                          )}
                        </div>
                      </td>
                      <td onClick={() => onNavigate && onNavigate(`properties/${item.id}`)}>
                        {getPropertyTypeLabel(item.property_type)}
                      </td>
                      <td onClick={() => onNavigate && onNavigate(`properties/${item.id}`)}>
                        {item.address || '—'}
                      </td>
                      <td onClick={() => onNavigate && onNavigate(`properties/${item.id}`)}>
                        <span className={`status-badge ${item.status}`}>
                          {item.status === 'disponible' ? 'Disponible' : 
                           item.status === 'non_disponible' ? 'Non disponible' : 
                           item.status || '—'}
                        </span>
                      </td>
                      <td onClick={() => onNavigate && onNavigate(`properties/${item.id}`)}>
                        {item.objective === 'loue' ? 'À louer' :
                         item.objective === 'en_vente' ? 'À vendre' :
                         item.objective === 'en_travaux' ? 'En travaux' :
                         item.objective || '—'}
                      </td>
                      <td>
                        <button 
                          className="btn-delete" 
                          onClick={(e) => { 
                            e.stopPropagation();
                            setItemToDelete(item); 
                            setShowDeleteConfirm(true); 
                          }}
                          title="Supprimer ce bien"
                          style={{
                            background: '#fff0ed',
                            border: '1px solid #f5c6c0',
                            borderRadius: '4px',
                            padding: '6px 10px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            whiteSpace: 'nowrap'
                          }}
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
          <Empty text="Aucun bien enregistré." />
        )}
      </div>

      {/* ✅ Modal suppression bien */}
      {showDeleteConfirm && itemToDelete && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirmer la suppression du bien</h3>
              <button className="modal-close" onClick={() => setShowDeleteConfirm(false)}>Fermer</button>
            </div>
            <div className="modal-body">
              <p>Êtes-vous sûr de vouloir supprimer le bien <strong>{itemToDelete.reference || itemToDelete.address}</strong> ?</p>
              <p className="warning-text">Cette action est irréversible.</p>
            </div>
            <div className="modal-footer">
              <button className="secondary" onClick={() => setShowDeleteConfirm(false)}>Annuler</button>
              <button className="delete-confirm-button" onClick={handleDeleteItem} disabled={deleting === itemToDelete.id}>
                {deleting === itemToDelete.id ? 'Suppression...' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Modal suppression propriétaire */}
      {showDeleteOwnerConfirm && ownerToDelete && (
        <div className="modal-overlay" onClick={() => setShowDeleteOwnerConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirmer la suppression du propriétaire</h3>
              <button className="modal-close" onClick={() => setShowDeleteOwnerConfirm(false)}>Fermer</button>
            </div>
            <div className="modal-body">
              <p>
                Êtes-vous sûr de vouloir supprimer le propriétaire{' '}
                <strong>{ownerToDelete.fullName || `${ownerToDelete.first_name || ''} ${ownerToDelete.last_name || ''}`.trim()}</strong> ?
              </p>
              <p className="warning-text">Cette action est irréversible. Tous les biens associés seront également affectés.</p>
            </div>
            <div className="modal-footer">
              <button className="secondary" onClick={() => setShowDeleteOwnerConfirm(false)}>Annuler</button>
              <button className="delete-confirm-button" onClick={handleDeleteOwner} disabled={deletingOwner === ownerToDelete.id}>
                {deletingOwner === ownerToDelete.id ? 'Suppression...' : 'Supprimer le propriétaire'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .search-input { padding: 8px 12px; border: 1px solid #e5e1db; border-radius: 6px; font-size: 13px; }
        .section-actions { display: flex; gap: 10px; align-items: center; }
        .status-filter { padding: 8px 12px; border: 1px solid #e5e1db; border-radius: 6px; font-size: 13px; }
        .form-panel { background: #fff; border: 1px solid #e5e1db; border-radius: 7px; padding: 18px; margin-bottom: 18px; }
        .form-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; margin-bottom: 14px; }
        .form-group { display: flex; flex-direction: column; gap: 4px; }
        .form-group.full-width { grid-column: 1 / -1; }
        .label-text { font-size: 11px; font-weight: 700; color: #59666b; text-transform: uppercase; }
        .form-group input, .form-group select { padding: 10px 12px; border: 1px solid #d9d5ce; border-radius: 5px; font-size: 13px; background: #fbfaf8; }
        .form-actions { display: flex; gap: 10px; margin-top: 10px; }
        .properties-table { width: 100%; border-collapse: collapse; }
        .properties-table th { text-align: left; padding: 12px 14px; border-bottom: 2px solid #e5e1db; color: #899398; font-size: 10px; text-transform: uppercase; }
        .properties-table td { padding: 12px 14px; border-bottom: 1px solid #f0ede8; font-size: 13px; }
        .clickable-row:hover td { background: #f5f3ef; cursor: pointer; }
        .status-badge { border-radius: 12px; display: inline-block; font-size: 10px; font-weight: 700; padding: 4px 12px; }
        .status-badge.disponible { background: #e8f5ed; color: #28714e; }
        .status-badge.non_disponible { background: #fff0ed; color: #a44231; }
        .btn-delete { background: #fff0ed; border: 1px solid #f5c6c0; border-radius: 4px; padding: 6px 10px; cursor: pointer; font-size: 12px; white-space: nowrap; }
        .btn-delete:hover { background: #fde8e5; }
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; }
        .modal-content { background: #fff; border-radius: 8px; width: 90%; max-width: 450px; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #e5e1db; }
        .modal-header h3 { margin: 0; color: #a44231; }
        .modal-close { background: none; border: none; font-size: 20px; cursor: pointer; }
        .modal-body { padding: 20px; }
        .warning-text { color: #a44231; font-size: 12px; margin-top: 10px; }
        .modal-footer { display: flex; gap: 8px; justify-content: flex-end; padding: 16px 20px; border-top: 1px solid #e5e1db; }
        .delete-confirm-button { background: #a44231; border: none; border-radius: 6px; padding: 8px 16px; cursor: pointer; color: #fff; font-weight: 600; }
        .delete-confirm-button:disabled { opacity: 0.5; cursor: not-allowed; }
        @media (max-width: 768px) {
          .form-grid { grid-template-columns: 1fr; }
          .form-actions { flex-direction: column; }
          .section-actions { flex-direction: column; }
        }
      `}</style>
    </section>
  );
}