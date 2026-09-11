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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <p style={{ margin: 0, fontSize: '12px', color: '#899398' }}>RÉFÉRENTIEL</p>
          <h2 style={{ margin: '5px 0' }}>Biens</h2>
          <p style={{ margin: 0, color: '#899398' }}>Liste des biens enregistrés. Cliquez sur une ligne pour voir les détails.</p>
        </div>
        <button 
          onClick={() => setOpen(!open)}
          style={{
            background: '#e27459',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            padding: '10px 20px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600'
          }}
        >
          {open ? 'Fermer' : 'Nouveau'}
        </button>
      </div>

      {open && (
        <form 
          onSubmit={submit}
          style={{
            background: '#fff',
            border: '1px solid #e5e1db',
            borderRadius: '7px',
            padding: '20px',
            marginBottom: '20px'
          }}
        >
          <h3 style={{ marginTop: 0 }}>Ajouter un bien</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Propriétaire *</label>
              <select
                required
                value={form.ownerId}
                onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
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
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Adresse / Quartier *</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Ex: Cocody"
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '14px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Type de bien *</label>
              <select
                required
                value={form.propertyType}
                onChange={handleTypeChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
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
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Superficie (m²)</label>
              <input
                type="number"
                value={form.surface}
                onChange={(e) => setForm({ ...form, surface: e.target.value })}
                placeholder="Ex: 250"
                min="0"
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Objectif *</label>
              <select
                required
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
              >
                <option value="loue">À louer</option>
                <option value="en_vente">À vendre</option>
                <option value="en_travaux">En travaux</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '14px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Îlot</label>
              <input
                value={form.ilot}
                onChange={(e) => setForm({ ...form, ilot: e.target.value })}
                placeholder="Ex: 123"
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Lot</label>
              <input
                value={form.lot}
                onChange={(e) => setForm({ ...form, lot: e.target.value })}
                placeholder="Ex: 456"
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b' }}>Statut</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                style={{ width: '100%', padding: '10px', border: '1px solid #d9d5ce', borderRadius: '5px', marginTop: '4px' }}
              >
                <option value="disponible">Disponible</option>
                <option value="non_disponible">Non disponible</option>
              </select>
            </div>
          </div>

          {/* ✅ COMPOSITIONS DYNAMIQUES SELON LE TYPE */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b', display: 'block', marginBottom: '8px' }}>
              Compositions pour {form.propertyType} * <span style={{ color: '#899398', fontWeight: '400' }}>(cochez)</span>
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {availableCompositions.map((comp) => {
                const selected = form.compositions.find((c) => c.type === comp.value);
                return (
                  <label 
                    key={comp.value}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 12px',
                      border: selected ? '2px solid #e27459' : '1px solid #d9d5ce',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      background: selected ? '#fff5f2' : '#fff',
                      fontSize: '13px'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={!!selected}
                      onChange={() => toggleComposition(comp.value)}
                      style={{ cursor: 'pointer' }}
                    />
                    {comp.label}
                  </label>
                );
              })}
            </div>
          </div>

          {/* ✅ SI LOCATION : Quantité et prix pour chaque composition */}
          {isRental && form.compositions.length > 0 && (
            <div style={{ marginBottom: '14px', background: '#f8f9fa', padding: '14px', borderRadius: '6px' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#59666b', display: 'block', marginBottom: '10px' }}>
                Quantité et prix unitaire (location)
              </label>
              {form.compositions.map((comp) => {
                const compLabel = availableCompositions.find((c) => c.value === comp.type)?.label || comp.type;
                return (
                  <div key={comp.type} style={{ display: 'grid', gridTemplateColumns: '1fr 100px 150px', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '600' }}>{compLabel}</span>
                    <div>
                      <label style={{ fontSize: '10px', color: '#899398', display: 'block' }}>Quantité</label>
                      <input
                        type="number"
                        min="1"
                        value={comp.quantity}
                        onChange={(e) => updateCompositionQuantity(comp.type, e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid #d9d5ce', borderRadius: '4px', fontSize: '13px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '10px', color: '#899398', display: 'block' }}>Prix unitaire (F CFA)</label>
                      <input
                        type="number"
                        min="0"
                        value={comp.unitAmount}
                        onChange={(e) => updateCompositionPrice(comp.type, e.target.value)}
                        placeholder="Ex: 150000"
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid #d9d5ce', borderRadius: '4px', fontSize: '13px' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button 
            type="submit" 
            disabled={saving}
            style={{
              background: '#e27459',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '10px 20px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </form>
      )}

      {/* ✅ TABLEAU AVEC NAVIGATION AU CLIC */}
      <div>
        <h3 style={{ marginBottom: '10px' }}>Registre des biens ({items.length})</h3>
        {items.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', border: '1px solid #e5e1db', borderRadius: '7px' }}>
              <thead>
                <tr style={{ background: '#f8f9fa' }}>
                  <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '2px solid #e5e1db', fontSize: '10px', textTransform: 'uppercase', color: '#899398' }}>Référence</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '2px solid #e5e1db', fontSize: '10px', textTransform: 'uppercase', color: '#899398' }}>Adresse</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '2px solid #e5e1db', fontSize: '10px', textTransform: 'uppercase', color: '#899398' }}>Propriétaire</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '2px solid #e5e1db', fontSize: '10px', textTransform: 'uppercase', color: '#899398' }}>Objectif</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '2px solid #e5e1db', fontSize: '10px', textTransform: 'uppercase', color: '#899398' }}>Statut</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px', borderBottom: '2px solid #e5e1db', fontSize: '10px', textTransform: 'uppercase', color: '#899398' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr 
                    key={item.id} 
                    style={{ borderBottom: '1px solid #f0ede8', cursor: 'pointer' }}
                    onClick={() => handleRowClick(item)}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f3ef'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <td style={{ padding: '12px 14px', fontSize: '13px' }}>{item.reference || item.id?.slice(0, 8) || '—'}</td>
                    <td style={{ padding: '12px 14px', fontSize: '13px' }}>{item.address || '—'}</td>
                    <td style={{ padding: '12px 14px', fontSize: '13px' }}>{getOwnerName(item)}</td>
                    <td style={{ padding: '12px 14px', fontSize: '13px' }}>{item.objective || '—'}</td>
                    <td style={{ padding: '12px 14px', fontSize: '13px' }}>
                      <span style={{
                        background: item.status === 'disponible' ? '#e8f5ed' : '#fff0ed',
                        color: item.status === 'disponible' ? '#28714e' : '#a44231',
                        borderRadius: '12px',
                        padding: '4px 12px',
                        fontSize: '10px',
                        fontWeight: '700'
                      }}>
                        {item.status === 'disponible' ? 'Disponible' : 'Non disponible'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); // ✅ Empêche la navigation
                          setItemToDelete(item); 
                          setShowDeleteConfirm(true); 
                        }}
                        style={{
                          background: '#fff0ed',
                          border: '1px solid #f5c6c0',
                          borderRadius: '4px',
                          padding: '6px 10px',
                          cursor: 'pointer',
                          fontSize: '12px'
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
        <div 
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999
          }}
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div 
            style={{
              background: '#fff', borderRadius: '8px', width: '90%', maxWidth: '450px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e5e1db' }}>
              <h3 style={{ margin: 0, color: '#a44231' }}>Confirmer la suppression</h3>
              <button onClick={() => setShowDeleteConfirm(false)} className="modal-close">Fermer</button>
            </div>
            <div style={{ padding: '20px' }}>
              <p>Êtes-vous sûr de vouloir supprimer le bien <strong>{itemToDelete.reference || itemToDelete.address}</strong> ?</p>
              <p style={{ color: '#a44231', fontSize: '12px' }}>Cette action est irréversible.</p>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', padding: '16px 20px', borderTop: '1px solid #e5e1db' }}>
              <button onClick={() => setShowDeleteConfirm(false)} style={{ padding: '8px 16px', cursor: 'pointer', background: '#fff', border: '1px solid #d9d5ce', borderRadius: '6px' }}>Annuler</button>
              <button 
                onClick={handleDeleteItem} 
                disabled={deleting === itemToDelete.id}
                style={{ background: '#a44231', border: 'none', borderRadius: '6px', padding: '8px 16px', cursor: 'pointer', color: '#fff', fontWeight: '600' }}
              >
                {deleting === itemToDelete.id ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}