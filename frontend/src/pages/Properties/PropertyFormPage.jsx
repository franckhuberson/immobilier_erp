import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import CompositionPicker from '../../components/Form/CompositionPicker.jsx';
import DataTable from '../../components/Table/DataTable.jsx';
import Empty from '../../components/common/Empty.jsx';

const statusOptions = [['disponible', 'Disponible'], ['non_disponible', 'Non disponible']];
const objectiveOptions = [['loue', 'Loué'], ['en_vente', 'En vente'], ['en_travaux', 'En travaux']];
const columns = [['ownerName', 'Propriétaire'], ['compositionSummary', 'Composition'], ['compositionAvailability', 'Disponibilité'], ['unitCount', 'Unités'], ['address', 'Quartier'], ['status', 'Statut'], ['objective', 'Objectif']];

export default function PropertyFormPage({ onResult }) {
  const [items, setItems] = useState([]);
  const [owners, setOwners] = useState([]);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ 
    status: 'disponible', 
    objective: '',
    compositions: [],
    ownerId: '',
    address: '',
    ilot: '',
    lot: ''
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const [properties, ownerResponse] = await Promise.all([
        api.get('/properties'),
        api.get('/owners')
      ]);
      setItems(properties.data || []);
      setOwners(ownerResponse.data || []);
    } catch (error) {
      onResult(error.response?.data?.error || 'Biens indisponibles');
    }
  }

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('properties:updated', refresh);
    return () => window.removeEventListener('properties:updated', refresh);
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      // ✅ Construire l'objet à envoyer
      const payload = {
        ownerId: form.ownerId,
        address: form.address,
        ilot: form.ilot || null,
        lot: form.lot || null,
        status: form.status || 'disponible',
        objective: form.objective,
        compositions: form.compositions
      };

      console.log('🔍 [submit] Payload envoyé:', payload);

      await api.post('/properties', payload, {
        headers: { 'Content-Type': 'application/json' }
      });

      setForm({ status: 'disponible', objective: '', compositions: [], ownerId: '', address: '', ilot: '', lot: '' });
      setOpen(false);
      onResult('Bien enregistré', 'success');
      load();
    } catch (error) {
      console.error('❌ [submit] Erreur:', error.response?.data);
      onResult(error.response?.data?.error || 'Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  }

  async function updateAvailability(id, value) {
    try {
      await api.patch(`/properties/compositions/${id}/availability`, {
        availableQuantity: Number(value)
      });
      onResult('Disponibilité mise à jour', 'success');
      load();
    } catch (error) {
      onResult(error.response?.data?.error || 'Mise à jour impossible');
    }
  }

  const visible = filter === 'all' ? items : items.filter((item) => item.status === filter);

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">RÉFÉRENTIEL</p>
          <h2>Biens immobiliers</h2>
        </div>
        <div className="section-actions">
          <select
            className="status-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">Tous les biens</option>
            {statusOptions.map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
          <button className="primary" onClick={() => setOpen(!open)}>
            ＋ {open ? 'Fermer' : 'Ajouter'}
          </button>
        </div>
      </div>

      {open && (
        <form className="form-panel property-form" onSubmit={submit}>
          {/* Ligne 1 : Propriétaire + Quartier */}
          <div className="form-row">
            <label className="form-group">
              <span className="label-text">Propriétaire <b>*</b></span>
              <select
                required
                value={form.ownerId}
                onChange={(event) => setForm({ ...form, ownerId: event.target.value })}
              >
                <option value="">Sélectionner</option>
                {owners.map((owner) => (
                  <option value={owner.id} key={owner.id}>{owner.fullName}</option>
                ))}
              </select>
            </label>

            <label className="form-group">
              <span className="label-text">Quartier <b>*</b></span>
              <input
                required
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
                placeholder="Ex: Cocody"
              />
            </label>
          </div>

          {/* Ligne 2 : Îlot + Lot */}
          <div className="form-row">
            <label className="form-group">
              <span className="label-text">Îlot</span>
              <input
                value={form.ilot}
                onChange={(event) => setForm({ ...form, ilot: event.target.value })}
                placeholder="Ex: 123"
              />
            </label>

            <label className="form-group">
              <span className="label-text">Lot</span>
              <input
                value={form.lot}
                onChange={(event) => setForm({ ...form, lot: event.target.value })}
                placeholder="Ex: 456"
              />
            </label>
          </div>

          {/* Ligne 3 : Statut + Objectif */}
          <div className="form-row">
            <label className="form-group">
              <span className="label-text">Statut</span>
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
              >
                {statusOptions.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>

            <label className="form-group">
              <span className="label-text">Objectif <b>*</b></span>
              <select
                required
                value={form.objective}
                onChange={(event) => setForm({ ...form, objective: event.target.value })}
              >
                <option value="">Sélectionner</option>
                {objectiveOptions.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Ligne 4 : Compositions (pleine largeur) */}
          <div className="form-row full-width">
            <label className="form-group">
              <span className="label-text">Compositions <b>*</b></span>
              <CompositionPicker
                value={form.compositions}
                onChange={(compositions) => setForm({ ...form, compositions })}
              />
            </label>
          </div>

          <button className="primary" disabled={saving}>
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </form>
      )}

      <div className="table-panel">
        {visible.length ? (
          <DataTable
            columns={columns}
            rows={visible}
            statusOptions={statusOptions}
            objectiveOptions={objectiveOptions}
            onStateChange={() => {}}
            onCompositionAvailability={updateAvailability}
          />
        ) : (
          <Empty text="Aucun bien enregistré." />
        )}
      </div>
    </section>
  );
}