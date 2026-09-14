import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import DataTable from '../../components/Table/DataTable.jsx';
import Empty from '../../components/common/Empty.jsx';
import Loading from '../../components/common/Loading.jsx';

const DEFAULT_PASSWORD = 'Admin123!';

const initialForm = { 
  firstName: '', 
  lastName: '', 
  email: '', 
  phone: '', 
  role: 'secretaire' 
};

const roleOptions = [
  ['administrateur', 'Administrateur'], 
  ['directeur', 'Directeur'],
  ['direction', 'Direction'],
  ['gestionnaire', 'Gestionnaire'],
  ['comptable', 'Comptable'], 
  ['agent', 'Agent'],
  ['secretaire', 'Secrétaire']
];

const ADMIN_ROLES = ['administrateur', 'directeur', 'direction'];

export default function UserPage({ session, onResult }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [open, setOpen] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetSaving, setResetSaving] = useState(false);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [usersError, setUsersError] = useState(null);

  const canDelete = ADMIN_ROLES.includes(String(session?.role || '').toLowerCase());
  const canManage = ADMIN_ROLES.includes(String(session?.role || '').toLowerCase());

  async function load() {
    setLoading(true);
    setUsersError(null);
    try {
      const response = await api.get('/users');
      const data = response.data?.data || response.data || [];
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Utilisateurs indisponibles';
      setUsersError(errorMsg);
      onResult?.(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function updateForm(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    
    if (!form.firstName || !form.lastName || !form.email || !form.role) {
      return onResult?.('Tous les champs obligatoires doivent être remplis', 'error');
    }

    setSaving(true);
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone?.trim() || null,
        role: form.role,
        preferredChannel: 'whatsapp'
      };

      await api.post('/users', payload);
      setForm(initialForm);
      setOpen(false);
      onResult?.(`Utilisateur créé avec le mot de passe par défaut "${DEFAULT_PASSWORD}"`, 'success');
      await load();
    } catch (error) {
      onResult?.(error.response?.data?.error || 'Création impossible', 'error');
    } finally {
      setSaving(false);
    }
  }

  function openReset(user) {
    setResetUser(user);
  }

  async function submitReset() {
    if (!resetUser) return;
    
    setResetSaving(true);
    try {
      await api.patch(`/users/${resetUser.id}/password`);
      onResult?.(`Mot de passe de ${getUserFullName(resetUser)} réinitialisé à "${DEFAULT_PASSWORD}"`, 'success');
      setResetUser(null);
    } catch (error) {
      onResult?.(error.response?.data?.error || 'Réinitialisation impossible', 'error');
    } finally {
      setResetSaving(false);
    }
  }

  function openDelete(user) {
    setDeleteUser(user);
  }

  async function submitDelete() {
    if (!deleteUser) return;
    
    setDeleteSaving(true);
    try {
      await api.delete(`/users/${deleteUser.id}`);
      onResult?.(`Utilisateur ${getUserFullName(deleteUser)} supprimé`, 'success');
      setDeleteUser(null);
      await load();
    } catch (error) {
      onResult?.(error.response?.data?.error || 'Suppression impossible', 'error');
    } finally {
      setDeleteSaving(false);
    }
  }

  const getUserFullName = (user) => {
    if (!user) return '';
    const fn = user.firstName || user.first_name || '';
    const ln = user.lastName || user.last_name || '';
    return `${fn} ${ln}`.trim() || '—';
  };

  const getRoleLabel = (role) => {
    const found = roleOptions.find(([value]) => value === String(role || '').toLowerCase());
    return found ? found[1] : role || '—';
  };

  const getInitials = (user) => {
    if (!user) return '?';
    const fn = user.firstName || user.first_name || '';
    const ln = user.lastName || user.last_name || '';
    return `${fn[0] || ''}${ln[0] || ''}`.toUpperCase() || '?';
  };

  const isUserActive = (user) => {
    if (!user) return false;
    return user.isActive !== false && user.is_active !== false;
  };

  const columns = [
    ['fullName', 'Utilisateur'], 
    ['email', 'Adresse e-mail'], 
    ['phone', 'Téléphone'], 
    ['role', 'Rôle'], 
    ['is_active', 'État'], 
    ['actions', 'Actions']
  ];

  return (
    <section>
      <div className="section-actions page-tools">
        {canManage && (
          <button className="primary" onClick={() => setOpen(!open)}>
            {open ? 'Fermer' : 'Ajouter un utilisateur'}
          </button>
        )}
      </div>

      {/* FORMULAIRE : Ajouter un utilisateur */}
      {open && canManage && (
        <form className="form-panel" onSubmit={submit}>
          <div className="form-grid">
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
              <span className="label-text">Adresse e-mail <b>*</b></span>
              <input 
                name="email" 
                type="email" 
                required 
                value={form.email} 
                onChange={updateForm}
                placeholder="email@exemple.com"
              />
            </label>
            <label>
              <span className="label-text">Téléphone</span>
              <input 
                name="phone" 
                value={form.phone} 
                onChange={updateForm}
                placeholder="Téléphone"
              />
            </label>
            <label>
              <span className="label-text">Rôle <b>*</b></span>
              <select name="role" required value={form.role} onChange={updateForm}>
                {roleOptions.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="muted">
            Le mot de passe initial sera automatiquement <strong>{DEFAULT_PASSWORD}</strong>.
          </p>
          <button className="primary" disabled={saving}>
            {saving ? 'Création...' : 'Enregistrer l\'utilisateur'}
          </button>
        </form>
      )}

      {/* PANNEAU : Réinitialiser le mot de passe */}
      {resetUser && (
        <div className="form-panel">
          <div className="section-head compact">
            <div>
              <p className="eyebrow">SÉCURITÉ</p>
              <h3>Réinitialiser le mot de passe</h3>
              <p className="muted">
                {getUserFullName(resetUser)} · le mot de passe deviendra <strong>{DEFAULT_PASSWORD}</strong>.
              </p>
            </div>
            <button 
              type="button" 
              className="secondary" 
              onClick={() => setResetUser(null)}
              disabled={resetSaving}
            >
              Annuler
            </button>
          </div>
          <button 
            type="button" 
            className="primary" 
            disabled={resetSaving} 
            onClick={submitReset}
          >
            {resetSaving ? 'Réinitialisation...' : 'Confirmer la réinitialisation'}
          </button>
        </div>
      )}

      {/* PANNEAU : Supprimer un utilisateur */}
      {deleteUser && (
        <div className="form-panel" style={{ borderColor: '#f5c6c0', background: '#fff5f3' }}>
          <div className="section-head compact">
            <div>
              <p className="eyebrow" style={{ color: '#a44231' }}>SUPPRESSION</p>
              <h3 style={{ color: '#a44231' }}>Confirmer la suppression</h3>
              <p className="muted">
                Supprimer définitivement <strong>{getUserFullName(deleteUser)}</strong> ?
                Cette action est irréversible.
              </p>
            </div>
            <button 
              type="button" 
              className="secondary" 
              onClick={() => setDeleteUser(null)}
              disabled={deleteSaving}
            >
              Annuler
            </button>
          </div>
          <button 
            type="button" 
            className="danger" 
            disabled={deleteSaving} 
            onClick={submitDelete}
          >
            {deleteSaving ? 'Suppression...' : 'Supprimer définitivement'}
          </button>
        </div>
      )}

      {/* TABLEAU */}
      <div className="table-panel">
        {loading ? (
          <Loading />
        ) : usersError ? (
          <Empty text={usersError} />
        ) : users.length ? (
          <DataTable 
            columns={columns} 
            rows={users.map((user) => ({ 
              ...user, 
              fullName: getUserFullName(user) 
            }))} 
            renderCell={(key, user) => {
              if (key === 'fullName') {
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: '#173b56',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '11px',
                      fontWeight: '700',
                      flexShrink: 0
                    }}>
                      {getInitials(user)}
                    </div>
                    <strong>{getUserFullName(user)}</strong>
                  </div>
                );
              }
              if (key === 'role') {
                return (
                  <span className={`role-badge role-${String(user.role || '').toLowerCase()}`}>
                    {getRoleLabel(user.role)}
                  </span>
                );
              }
              if (key === 'is_active') {
                return isUserActive(user) 
                  ? <span style={{ color: '#28714e', fontWeight: 600 }}>Actif</span>
                  : <span style={{ color: '#a44231', fontWeight: 600 }}>Inactif</span>;
              }
              if (key === 'actions') {
                return (
                  <div className="section-actions">
                    <button 
                      className="secondary" 
                      onClick={() => openReset(user)}
                      disabled={resetSaving || deleteSaving}
                    >
                      Réinitialiser
                    </button>
                    {canDelete && (
                      <button 
                        className="danger" 
                        disabled={user.id === session?.id || resetSaving || deleteSaving}
                        title={user.id === session?.id ? 'Vous ne pouvez pas supprimer votre propre compte' : undefined}
                        onClick={() => openDelete(user)}
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                );
              }
              return undefined;
            }} 
          />
        ) : (
          <Empty text="Aucun utilisateur enregistré." />
        )}
      </div>

      <style>{`
        .role-badge {
          display: inline-block;
          padding: 3px 10px;
          border-radius: 12px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .role-administrateur { background: #fce7f3; color: #9d174d; }
        .role-directeur, .role-direction { background: #dbeafe; color: #1e40af; }
        .role-gestionnaire { background: #e0e7ff; color: #3730a3; }
        .role-comptable { background: #fef3c7; color: #92400e; }
        .role-agent { background: #d1fae5; color: #065f46; }
        .role-secretaire { background: #ede9fe; color: #5b21b6; }
        .danger {
          background: #fff0ed;
          border: 1px solid #f5c6c0;
          color: #a44231;
          border-radius: 6px;
          padding: 8px 16px;
          cursor: pointer;
          font-weight: 600;
          font-size: 13px;
        }
        .danger:hover:not(:disabled) { background: #fde8e5; }
        .danger:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>
    </section>
  );
}