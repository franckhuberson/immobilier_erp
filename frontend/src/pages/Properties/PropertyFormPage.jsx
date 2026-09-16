import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';

// ✅ COMPOSITIONS PAR TYPE DE BIEN
const COMPOSITIONS_BY_TYPE = {
  appartement: [
    { value: 'studio', label: 'Studio' },
    { value: 'une_chambre_salon', label: '1 chambre-salon' },
    { value: 'deux_chambres_salon', label: '2 chambres-salon' },
    { value: 'trois_chambres_salon', label: '3 chambres-salon' }
  ],
  villa: [
    { value: 'villa', label: 'Villa entière' },
    { value: 'trois_chambres_salon', label: '3 chambres-salon' },
    { value: 'quatre_chambres_salon', label: '4 chambres-salon' },
    { value: 'maison_entiere', label: 'Maison entière' }
  ],
  immeuble: [
    { value: 'studio', label: 'Studio' },
    { value: 'une_chambre_salon', label: '1 chambre-salon' },
    { value: 'deux_chambres_salon', label: '2 chambres-salon' },
    { value: 'trois_chambres_salon', label: '3 chambres-salon' },
    { value: 'quatre_chambres_salon', label: '4 chambres-salon' },
    { value: 'magasin', label: 'Magasin' },
    { value: 'bureau', label: 'Bureau' }
  ],
  terrain: [
    { value: 'terrain_nu', label: 'Terrain nu' }
  ],
  magasin: [
    { value: 'magasin', label: 'Magasin' }
  ],
  bureau: [
    { value: 'bureau', label: 'Bureau' }
  ]
};

export default function PropertyFormPage({ onResult, onNavigate }) {
  const [items, setItems] = useState([]);
  const [owners, setOwners] = useState([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(null);
  
  const [form, setForm] = useState({ 
    ownerId: '',
    address: '',
    propertyType: 'appartement',
    surface: '',
    ilot: '',
    lot: '',
    status: 'disponible', 
    objective: 'loue',
    compositions: []
  });

  async function load() {
    try {
      const [propertiesRes, ownersRes] = await Promise.all([
        api.get('/properties'),
        api.get('/owners')
      ]);
      
      let props = propertiesRes.data;
      if (props && props.success) props = props.data;
      if (!Array.isArray(props)) props = [];
      
      let owns = ownersRes.data;
      if (owns && owns.success) owns = owns.data;
      if (!Array.isArray(owns)) owns = [];
      
      setItems(props);
      setOwners(owns);
    } catch (error) {
      console.error('❌ Erreur load:', error);
      onResult('Biens indisponibles');
    }
  }

  useEffect(() => {
    load();
  }, []);

  // ✅ Navigation vers le détail du bien
  function handleRowClick(item) {
    if (onNavigate && item.id) {
      onNavigate(`properties/${item.id}`);
    }
  }

  // ✅ Quand le type change, réinitialiser les compositions
  function handleTypeChange(e) {
    const newType = e.target.value;
    setForm((prev) => ({ ...prev, propertyType: newType, compositions: [] }));
  }

  // ✅ Toggle une composition
  function toggleComposition(type) {
    setForm((prev) => {
      const exists = prev.compositions.find((c) => c.type === type);
      if (exists) {
        return { ...prev, compositions: prev.compositions.filter((c) => c.type !== type) };
      } else {
        return { ...prev, compositions: [...prev.compositions, { type, quantity: 1, unitAmount: 0 }] };
      }
    });
  }

  // ✅ Mettre à jour quantité
  function updateCompositionQuantity(type, quantity) {
    setForm((prev) => ({
      ...prev,
      compositions: prev.compositions.map((c) => 
        c.type === type ? { ...c, quantity: parseInt(quantity) || 1 } : c
      )
    }));
  }

  // ✅ Mettre à jour prix unitaire
  function updateCompositionPrice(type, unitAmount) {
    setForm((prev) => ({
      ...prev,
      compositions: prev.compositions.map((c) => 
        c.type === type ? { ...c, unitAmount: parseFloat(unitAmount) || 0 } : c
      )
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (form.compositions.length === 0) {
        onResult('Veuillez sélectionner au moins une composition');
        setSaving(false);
        return;
      }

      const payload = {
        ownerId: form.ownerId,
        address: form.address,
        propertyType: form.propertyType,
        surface: form.surface ? parseFloat(form.surface) : null,
        ilot: form.ilot || null,
        lot: form.lot || null,
        status: form.status,
        objective: form.objective,
        compositions: form.compositions
      };

      console.log('📤 Envoi:', payload);

      await api.post('/properties', payload, {
        headers: { 'Content-Type': 'application/json' }
      });

      setForm({ 
        ownerId: '', address: '', propertyType: 'appartement', surface: '', 
        ilot: '', lot: '', status: 'disponible', objective: 'loue', compositions: [] 
      });
      setOpen(false);
      onResult('Bien enregistré', 'success');
      load();
    } catch (error) {
      console.error('❌ Erreur submit:', error);
      onResult(error.response?.data?.error || 'Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteItem() {
    if (!itemToDelete) return;
    setDeleting(itemToDelete.id);
    try {
      await api.delete(`/properties/${itemToDelete.id}`);
      onResult('Bien supprimé', 'success');
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      load();
    } catch (error) {
      console.error('❌ Erreur suppression:', error);
      onResult(error.response?.data?.error || 'Impossible de supprimer');
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      load();
    } finally {
      setDeleting(null);
    }
  }

  function getOwnerName(item) {
    const owner = owners.find(o => o.id === item.owner_id || o.id === item.ownerId);
    if (owner) {
      return owner.fullName || `${owner.first_name || ''} ${owner.last_name || ''}`.trim() || '—';
    }
    return '—';
  }

  // ✅ Obtenir les compositions disponibles selon le type
  const availableCompositions = COMPOSITIONS_BY_TYPE[form.propertyType] || [];
  const isRental = form.objective === 'loue';

  return (
    <section>
      <div className="section-actions page-tools">
        <button className="primary" onClick={() => setOpen(!open)}>
          {open ? 'Fermer' : 'Nouveau'}
        </button>
      </div>

      {open && (
        <form onSubmit={submit} className="form-panel pf-form">
          <div className="pf-form-heading">
            <p className="eyebrow">NOUVEAU BIEN</p>
            <h3>Ajouter un bien</h3>
          </div>
          
          <div className="pf-grid-2">
            <div>
              <label>Propriétaire *</label>
              <select
                required
                value={form.ownerId}
                onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
              >
                <option value="">Sélectionner</option>
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.fullName || `${owner.first_name || ''} ${owner.last_name || ''}`.trim()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Adresse / Quartier *</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Ex: Cocody"
              />
            </div>
          </div>

          <div className="pf-grid-3">
            <div>
              <label>Type de bien *</label>
              <select
                required
                value={form.propertyType}
                onChange={handleTypeChange}
              >
                <option value="appartement">Appartement</option>
                <option value="villa">Villa</option>
                <option value="immeuble">Immeuble</option>
                <option value="terrain">Terrain</option>
                <option value="magasin">Magasin</option>
                <option value="bureau">Bureau</option>
              </select>
            </div>

            <div>
              <label>Superficie (m²)</label>
              <input
                type="number"
                value={form.surface}
                onChange={(e) => setForm({ ...form, surface: e.target.value })}
                placeholder="Ex: 250"
                min="0"
              />
            </div>

            <div>
              <label>Objectif *</label>
              <select
                required
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value })}
              >
                <option value="loue">À louer</option>
                <option value="en_vente">À vendre</option>
                <option value="en_travaux">En travaux</option>
              </select>
            </div>
          </div>

          <div className="pf-grid-3">
            <div>
              <label>Îlot</label>
              <input
                value={form.ilot}
                onChange={(e) => setForm({ ...form, ilot: e.target.value })}
                placeholder="Ex: 123"
              />
            </div>

            <div>
              <label>Lot</label>
              <input
                value={form.lot}
                onChange={(e) => setForm({ ...form, lot: e.target.value })}
                placeholder="Ex: 456"
              />
            </div>

            <div>
              <label>Statut</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="disponible">Disponible</option>
                <option value="non_disponible">Non disponible</option>
              </select>
            </div>
          </div>

          {/* ✅ COMPOSITIONS DYNAMIQUES SELON LE TYPE */}
          <div className="pf-block">
            <label className="pf-block-label">
              Compositions pour {form.propertyType} * <span className="pf-block-hint">(cochez)</span>
            </label>
            <div className="pf-composition-list">
              {availableCompositions.map((comp) => {
                const selected = form.compositions.find((c) => c.type === comp.value);
                return (
                  <label
                    key={comp.value}
                    className={`pf-composition-option${selected ? ' selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={!!selected}
                      onChange={() => toggleComposition(comp.value)}
                    />
                    {comp.label}
                  </label>
                );
              })}
            </div>
          </div>

          {/* ✅ SI LOCATION : Quantité et prix pour chaque composition */}
          {isRental && form.compositions.length > 0 && (
            <div className="pf-block pf-block-shaded">
              <label className="pf-block-label">Quantité et prix unitaire (location)</label>
              {form.compositions.map((comp) => {
                const compLabel = availableCompositions.find((c) => c.value === comp.type)?.label || comp.type;
                return (
                  <div key={comp.type} className="pf-comp-row">
                    <span className="pf-comp-name">{compLabel}</span>
                    <div>
                      <label className="pf-comp-sublabel">Quantité</label>
                      <input
                        type="number"
                        min="1"
                        value={comp.quantity}
                        onChange={(e) => updateCompositionQuantity(comp.type, e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="pf-comp-sublabel">Prix unitaire (F CFA)</label>
                      <input
                        type="number"
                        min="0"
                        value={comp.unitAmount}
                        onChange={(e) => updateCompositionPrice(comp.type, e.target.value)}
                        placeholder="Ex: 150000"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button type="submit" disabled={saving} className="primary">
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </form>
      )}

      <div className="table-panel">
        <div className="table-title">
          <div>
            <h3>Registre des biens</h3>
            <p className="table-caption">{items.length} bien(s) enregistré(s)</p>
          </div>
        </div>
        {items.length > 0 ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Adresse</th>
                  <th>Propriétaire</th>
                  <th>Objectif</th>
                  <th>Statut</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="pf-row" onClick={() => handleRowClick(item)}>
                    <td>{item.reference || item.id?.slice(0, 8) || '—'}</td>
                    <td>{item.address || '—'}</td>
                    <td>{getOwnerName(item)}</td>
                    <td>{item.objective || '—'}</td>
                    <td>
                      <span className={`status-badge ${item.status}`}>
                        {item.status === 'disponible' ? 'Disponible' : 'Non disponible'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="danger"
                        onClick={(e) => {
                          e.stopPropagation(); // ✅ Empêche la navigation
                          setItemToDelete(item);
                          setShowDeleteConfirm(true);
                        }}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="Aucun bien enregistré." />
        )}
      </div>

      {showDeleteConfirm && itemToDelete && (
        <div className="pf-modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pf-modal-head">
              <h3>Confirmer la suppression</h3>
              <button onClick={() => setShowDeleteConfirm(false)} className="modal-close">Fermer</button>
            </div>
            <div className="pf-modal-body">
              <p>Êtes-vous sûr de vouloir supprimer le bien <strong>{itemToDelete.reference || itemToDelete.address}</strong> ?</p>
              <p className="pf-modal-warning">Cette action est irréversible.</p>
            </div>
            <div className="pf-modal-foot">
              <button onClick={() => setShowDeleteConfirm(false)} className="secondary">Annuler</button>
              <button onClick={handleDeleteItem} disabled={deleting === itemToDelete.id} className="danger-confirm">
                {deleting === itemToDelete.id ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .status-badge { border-radius: 12px; display: inline-block; font-size: 10px; font-weight: 700; padding: 4px 12px; }
        .status-badge.disponible { background: #e8f5ed; color: #28714e; }
        .status-badge.non_disponible { background: #fff0ed; color: #a44231; }
        .pf-form-heading { margin-bottom: 18px; }
        .pf-form-heading h3 { margin-top: 4px; }
        .pf-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
        .pf-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 14px; }
        .pf-grid-2 label, .pf-grid-3 label { display: grid; gap: 6px; color: #59666b; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
        .pf-grid-2 input, .pf-grid-2 select, .pf-grid-3 input, .pf-grid-3 select { background: #fbfaf8; border: 1px solid #d9d5ce; border-radius: 5px; color: #17212b; outline: 0; padding: 10px 11px; text-transform: none; }
        .pf-grid-2 input:focus, .pf-grid-2 select:focus, .pf-grid-3 input:focus, .pf-grid-3 select:focus { border-color: #6a91a5; box-shadow: 0 0 0 3px #e2eef1; }
        .pf-block { margin-bottom: 16px; }
        .pf-block-label { display: block; margin-bottom: 8px; color: #59666b; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
        .pf-block-hint { color: #899398; font-weight: 400; text-transform: none; }
        .pf-block-shaded { background: #fbfaf8; border: 1px solid #eeeae4; border-radius: 6px; padding: 14px; }
        .pf-composition-list { display: flex; flex-wrap: wrap; gap: 10px; }
        .pf-composition-option { display: flex; align-items: center; gap: 6px; padding: 8px 12px; border: 1px solid #d9d5ce; border-radius: 6px; cursor: pointer; background: #fff; font-size: 13px; }
        .pf-composition-option.selected { border: 2px solid #e27459; background: #fff5f2; }
        .pf-comp-row { display: grid; grid-template-columns: 1fr 100px 150px; gap: 10px; align-items: center; margin-bottom: 8px; }
        .pf-comp-name { font-size: 13px; font-weight: 600; }
        .pf-comp-sublabel { display: block; font-size: 10px; color: #899398; }
        .pf-comp-row input { width: 100%; padding: 6px 8px; border: 1px solid #d9d5ce; border-radius: 4px; font-size: 13px; }
        .pf-row { cursor: pointer; }
        .pf-row:hover { background: #f5f3ef; }
        .pf-modal-overlay { position: fixed; inset: 0; background: rgba(23, 33, 43, .5); display: flex; align-items: center; justify-content: center; z-index: 9999; }
        .pf-modal { background: #fff; border-radius: 8px; width: 90%; max-width: 450px; }
        .pf-modal-head { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #e5e1db; }
        .pf-modal-head h3 { color: #a44231; margin: 0; }
        .pf-modal-body { padding: 20px; }
        .pf-modal-warning { color: #a44231; font-size: 12px; }
        .pf-modal-foot { display: flex; gap: 8px; justify-content: flex-end; padding: 16px 20px; border-top: 1px solid #e5e1db; }

        @media (max-width: 720px) {
          .pf-grid-2, .pf-grid-3 { grid-template-columns: 1fr; }
          .pf-comp-row { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
}