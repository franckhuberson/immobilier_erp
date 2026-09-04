import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import DataTable from '../../components/Table/DataTable.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function ContactFormPage({ kind, onResult, onNavigate }) {
  const isOwner = kind === 'owner';
  const endpoint = isOwner ? '/owners' : '/clients';
  const title = isOwner ? 'Propriétaires' : 'Clients et prospects';
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '', address: '', profession: '', documentType: '', documentNumber: '' });
  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function load() {
    try { 
      const response = await api.get(endpoint); 
      setItems(response.data); 
    } catch (error) { 
      onResult(error.response?.data?.error || `${title} indisponibles`); 
    }
  }

  useEffect(() => { load(); }, [endpoint]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = new FormData(event.currentTarget);
      payload.set('fullName', `${form.firstName} ${form.lastName}`.trim());
      if (front) payload.set('documentFront', front);
      if (back) payload.set('documentBack', back);
      await api.post(endpoint, payload, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm({ firstName: '', lastName: '', phone: '', email: '', address: '', profession: '', documentType: '', documentNumber: '' });
      setFront(null); setBack(null); setOpen(false);
      onResult(`${isOwner ? 'Propriétaire' : 'Client'} enregistré`, 'success');
      load();
    } catch (error) { 
      onResult(error.response?.data?.error || 'Enregistrement impossible'); 
    } finally {
      setSaving(false);
    }
  }

  // ✅ Navigation vers les détails (propriétaire OU client)
  function handleRowClick(item) {
    if (onNavigate && item.id) {
      if (isOwner) {
        console.log("🔍 [ContactFormPage] Navigation vers propriétaire:", item.id);
        onNavigate(`owners/${item.id}`);
      } else {
        console.log("🔍 [ContactFormPage] Navigation vers client:", item.id);
        onNavigate(`clients/${item.id}`);
      }
    }
  }

  // ✅ Colonnes (sans Recto/Verso)
  const columns = [
    ['fullName', 'Nom complet'], 
    ['phone', 'Téléphone'], 
    ['email', 'Adresse e-mail'], 
    [isOwner ? 'address' : 'profession', isOwner ? 'Quartier' : 'Profession'], 
    ['documentNumber', 'N° pièce']
  ];
  const identityRequired = isOwner;

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">RÉFÉRENTIEL</p>
          <h2>{title}</h2>
          <p className="muted">Ajoutez une pièce d'identité {identityRequired ? 'obligatoire' : 'facultative'} à la fiche.</p>
        </div>
        <button className="primary" onClick={() => setOpen(!open)}>
          ＋ {open ? 'Fermer' : 'Ajouter'}
        </button>
      </div>

      {open && (
        <form className="form-panel" onSubmit={submit}>
          <div className="form-grid">
            <label><span className="label-text">Prénom <b>*</b></span>
              <input name="firstName" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} />
            </label>
            <label><span className="label-text">Nom <b>*</b></span>
              <input name="lastName" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} />
            </label>
            <label><span className="label-text">Téléphone <b>*</b></span>
              <input name="phone" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </label>
            <label><span className="label-text">Adresse e-mail</span>
              <input name="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </label>
            <label><span className="label-text">{isOwner ? 'Quartier' : 'Profession'}</span>
              <input name={isOwner ? 'address' : 'profession'} value={form[isOwner ? 'address' : 'profession']} onChange={(event) => setForm({ ...form, [isOwner ? 'address' : 'profession']: event.target.value })} />
            </label>
            <label><span className="label-text">Type de pièce {identityRequired && <b>*</b>}</span>
              <select name="documentType" required={identityRequired} value={form.documentType} onChange={(event) => setForm({ ...form, documentType: event.target.value })}>
                <option value="">Sélectionner</option>
                <option value="cni">CNI</option>
                <option value="passport">Passeport</option>
                <option value="permis">Permis</option>
              </select>
            </label>
            <label><span className="label-text">N° de pièce {identityRequired && <b>*</b>}</span>
              <input name="documentNumber" required={identityRequired} value={form.documentNumber} onChange={(event) => setForm({ ...form, documentNumber: event.target.value })} />
            </label>
          </div>
          <div className="identity-upload-grid">
            <label><span className="label-text">Pièce recto {identityRequired && <b>*</b>}</span>
              <input type="file" name="documentFront" required={identityRequired} accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => setFront(event.target.files?.[0] || null)} />
            </label>
            <label><span className="label-text">Pièce verso {identityRequired && <b>*</b>}</span>
              <input type="file" name="documentBack" required={identityRequired} accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => setBack(event.target.files?.[0] || null)} />
            </label>
          </div>
          <small>Documents {identityRequired ? 'obligatoires' : 'facultatifs'} · JPG, PNG ou WebP · 5 Mo maximum par fichier</small>
          <button className="primary" disabled={saving}>
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </form>
      )}

      <div className="table-panel">
        {items.length ? (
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
                  const fullName = item.fullName || `${item.first_name || ''} ${item.last_name || ''}`.trim();
                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleRowClick(item)}
                      className={isOwner ? 'clickable-row' : ''}
                      style={isOwner ? { cursor: 'pointer' } : {}}
                    >
                      <td>{fullName || '—'}</td>
                      <td>{item.phone || '—'}</td>
                      <td>{item.email || '—'}</td>
                      <td>{isOwner ? (item.address || '—') : (item.profession || '—')}</td>
                      <td>{item.documentNumber || '—'}</td>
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
      `}</style>
    </section>
  );
}