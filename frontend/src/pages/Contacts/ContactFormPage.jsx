import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import DataTable from '../../components/Table/DataTable.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function ContactFormPage({ kind, onResult }) {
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
    try { const response = await api.get(endpoint); setItems(response.data.data); }
    catch (error) { onResult(error.response?.data?.error || `${title} indisponibles`); }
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
    } catch (error) { onResult(error.response?.data?.error || 'Enregistrement impossible'); }
    finally { setSaving(false); }
  }

  const columns = [['fullName', 'Nom complet'], ['phone', 'Téléphone'], ['email', 'Adresse e-mail'], [isOwner ? 'address' : 'profession', isOwner ? 'Quartier' : 'Profession'], ['documentNumber', 'N° pièce'], ['documentFrontUrl', 'Recto'], ['documentBackUrl', 'Verso']];
  const identityRequired = isOwner;

  return <section>
    <div className="section-head"><div><p className="eyebrow">RÉFÉRENTIEL</p><h2>{title}</h2><p className="muted">Ajoutez une pièce d’identité {identityRequired ? 'obligatoire' : 'facultative'} à la fiche.</p></div><button className="primary" onClick={() => setOpen(!open)}>＋ {open ? 'Fermer' : 'Ajouter'}</button></div>
    {open && <form className="form-panel" onSubmit={submit}>
      <div className="form-grid">
        <label><span className="label-text">Prénom <b>*</b></span><input name="firstName" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></label>
        <label><span className="label-text">Nom <b>*</b></span><input name="lastName" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></label>
        <label><span className="label-text">Téléphone <b>*</b></span><input name="phone" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
        <label><span className="label-text">Adresse e-mail</span><input name="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label><span className="label-text">{isOwner ? 'Quartier' : 'Profession'}</span><input name={isOwner ? 'address' : 'profession'} value={form[isOwner ? 'address' : 'profession']} onChange={(event) => setForm({ ...form, [isOwner ? 'address' : 'profession']: event.target.value })} /></label>
        <label><span className="label-text">Type de pièce {identityRequired && <b>*</b>}</span><select name="documentType" required={identityRequired} value={form.documentType} onChange={(event) => setForm({ ...form, documentType: event.target.value })}><option value="">Sélectionner</option><option value="cni">CNI</option><option value="passport">Passeport</option><option value="permis">Permis</option></select></label>
        <label><span className="label-text">N° de pièce {identityRequired && <b>*</b>}</span><input name="documentNumber" required={identityRequired} value={form.documentNumber} onChange={(event) => setForm({ ...form, documentNumber: event.target.value })} /></label>
      </div>
      <div className="identity-upload-grid">
        <label><span className="label-text">Pièce recto {identityRequired && <b>*</b>}</span><input type="file" name="documentFront" required={identityRequired} accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => setFront(event.target.files?.[0] || null)} /></label>
        <label><span className="label-text">Pièce verso {identityRequired && <b>*</b>}</span><input type="file" name="documentBack" required={identityRequired} accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => setBack(event.target.files?.[0] || null)} /></label>
      </div>
      <small>Documents {identityRequired ? 'obligatoires' : 'facultatifs'} · JPG, PNG ou WebP · 5 Mo maximum par fichier</small>
      <button className="primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</button>
    </form>}
    <div className="table-panel">{items.length ? <DataTable columns={columns} rows={items} /> : <Empty text={`Aucun ${isOwner ? 'propriétaire' : 'client'} enregistré.`} />}</div>
  </section>;
}
