import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import DataTable from '../../components/Table/DataTable.jsx';
import Empty from '../../components/common/Empty.jsx';
import Loading from '../../components/common/Loading.jsx';
import formatValue from '../../utils/formatValue.js';

const initialForm = { firstName: '', lastName: '', email: '', phone: '', role: 'agent' };
const roleOptions = [['administrateur', 'Administrateur'], ['directeur', 'Directeur'], ['comptable', 'Comptable'], ['agent', 'Agent'], ['secretaire', 'Secrétaire']];

export default function UserPage({ session, onResult }) {
  const [users, setUsers] = useState([]); const [form, setForm] = useState(initialForm); const [open, setOpen] = useState(false); const [resetUser, setResetUser] = useState(null);
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [resetSaving, setResetSaving] = useState(false);
  const canDelete = ['administrateur', 'directeur', 'direction'].includes(String(session?.role).toLowerCase());

  async function load() { setLoading(true); try { const response = await api.get('/users'); setUsers(response.data.data); } catch (error) { onResult(error.response?.data?.error || 'Utilisateurs indisponibles'); } finally { setLoading(false); } }
  useEffect(() => { load(); }, []);
  function updateForm(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) { event.preventDefault(); setSaving(true); try { await api.post('/users', form); setForm(initialForm); setOpen(false); onResult('Utilisateur ajouté avec le mot de passe par défaut « password »', 'success'); load(); } catch (error) { onResult(error.response?.data?.error || 'Création impossible'); } finally { setSaving(false); } }
  function openReset(user) { setResetUser(user); }
  async function submitReset() { setResetSaving(true); try { await api.patch(`/users/${resetUser.id}/password`); setResetUser(null); onResult('Mot de passe réinitialisé sur « password »', 'success'); } catch (error) { onResult(error.response?.data?.error || 'Réinitialisation impossible'); } finally { setResetSaving(false); } }
  async function removeUser(user) { if (!window.confirm(`Supprimer ${user.first_name} ${user.last_name} ?`)) return; try { await api.delete(`/users/${user.id}`); onResult('Utilisateur supprimé', 'success'); load(); } catch (error) { onResult(error.response?.data?.error || 'Suppression impossible'); } }
  const columns = [['fullName', 'Utilisateur'], ['email', 'Adresse e-mail'], ['phone', 'Téléphone'], ['role', 'Rôle'], ['is_active', 'État'], ['actions', 'Actions']];
  return <section>
    <div className="section-head"><div><p className="eyebrow">ADMINISTRATION</p><h2>Utilisateurs</h2><p className="muted">Gérez les accès de l’équipe Immobilier ERP.</p></div><button className="primary" onClick={() => setOpen(!open)}>＋ {open ? 'Fermer' : 'Ajouter un utilisateur'}</button></div>
    {open && <form className="form-panel" onSubmit={submit}><div className="form-grid">
      <label><span className="label-text">Prénom <b>*</b></span><input name="firstName" required value={form.firstName} onChange={updateForm} /></label>
      <label><span className="label-text">Nom <b>*</b></span><input name="lastName" required value={form.lastName} onChange={updateForm} /></label>
      <label><span className="label-text">Adresse e-mail <b>*</b></span><input name="email" type="email" required value={form.email} onChange={updateForm} /></label>
      <label><span className="label-text">Téléphone</span><input name="phone" value={form.phone} onChange={updateForm} /></label>
      <label><span className="label-text">Rôle <b>*</b></span><select name="role" required value={form.role} onChange={updateForm}>{roleOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
    </div><p className="muted">Le mot de passe initial sera automatiquement <strong>password</strong>.</p><button className="primary" disabled={saving}>{saving ? 'Création...' : 'Enregistrer l’utilisateur'}</button></form>}
    {resetUser && <div className="form-panel"><div className="section-head compact"><div><p className="eyebrow">SÉCURITÉ</p><h3>Réinitialiser le mot de passe</h3><p className="muted">{resetUser.first_name} {resetUser.last_name} · le mot de passe deviendra <strong>password</strong>.</p></div><button type="button" className="secondary" onClick={() => setResetUser(null)}>Annuler</button></div><button type="button" className="primary" disabled={resetSaving} onClick={submitReset}>{resetSaving ? 'Réinitialisation...' : 'Confirmer la réinitialisation'}</button></div>}
    <div className="table-panel">{loading ? <Loading /> : users.length ? <DataTable columns={columns} rows={users.map((user) => ({ ...user, fullName: `${user.first_name} ${user.last_name}` }))} renderCell={(key, user) => key === 'role' ? formatValue(user.role) : key === 'is_active' ? (user.is_active === false ? 'Inactif' : 'Actif') : key === 'actions' ? <div className="section-actions"><button className="secondary" onClick={() => openReset(user)}>Réinitialiser</button>{canDelete && <button className="danger" disabled={user.id === session?.id} title={user.id === session?.id ? 'Vous ne pouvez pas supprimer votre propre compte' : undefined} onClick={() => removeUser(user)}>Supprimer</button>}</div> : undefined} /> : <Empty text="Aucun utilisateur enregistré." />}</div>
  </section>;
}
