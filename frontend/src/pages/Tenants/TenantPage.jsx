import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';
import Empty from '../../components/common/Empty.jsx';

export default function TenantPage({ onResult, onNavigate }) {  // ✅ Vérifier que onNavigate est bien reçu
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  console.log("🔍 [TenantPage] onNavigate reçu:", !!onNavigate);  // ✅ LOG pour vérifier

  async function load() {
    setLoading(true);
    try {
      const response = await api.get('/tenants');
      console.log("📦 [TenantPage] Réponse:", response.data);
      setTenants(response.data.data || response.data || []);
    } catch (error) {
      console.error("❌ [TenantPage] ERREUR:", error);
      onResult(error.response?.data?.error || 'Impossible de charger les locataires');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function handleRowClick(tenant) {
    console.log("🔍 [TenantPage] Clic sur locataire:", tenant.id, tenant.first_name);
    if (onNavigate && tenant.id) {
      console.log("🔍 [TenantPage] Navigation vers tenants/" + tenant.id);
      onNavigate(`tenants/${tenant.id}`);
    } else {
      console.warn("⚠️ [TenantPage] onNavigate non disponible ou ID manquant");
    }
  }

  const visible = filter === 'all' 
    ? tenants 
    : tenants.filter((t) => {
        if (filter === 'active') return t.status === 'active' || t.status === 'signed';
        if (filter === 'inactif') return t.status === 'inactif' || t.status === 'expired' || t.status === 'terminated';
        return true;
      });

  if (loading) return <Loading />;

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">GESTION LOCATIVE</p>
          <h2>Locataires</h2>
          <p className="muted">Les clients liés à un bien en location apparaissent ici automatiquement.</p>
        </div>
        <div className="section-actions">
          <select 
            className="status-filter" 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">Tous les locataires</option>
            <option value="active">Actifs</option>
            <option value="inactif">Inactifs</option>
          </select>
        </div>
      </div>

      <div className="table-panel">
        {visible.length === 0 ? (
          <Empty text="Aucun locataire enregistré." />
        ) : (
          <div className="table-scroll">
            <table className="tenants-table">
              <thead>
                <tr>
                  <th>Nom complet</th>
                  <th>Téléphone</th>
                  <th>Email</th>
                  <th>Garant</th>
                  <th>Bien</th>
                  <th>Fiabilité</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((tenant) => (
                  <tr 
                    key={tenant.id} 
                    className="clickable-row"
                    onClick={() => handleRowClick(tenant)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td><strong>{tenant.fullName || `${tenant.first_name} ${tenant.last_name}`}</strong></td>
                    <td>{tenant.phone || '—'}</td>
                    <td>{tenant.email || '—'}</td>
                    <td>{tenant.guarantor_name || '—'}</td>
                    <td>{tenant.currentProperty?.address || '—'}</td>
                    <td>
                      <span className={`reliability-score ${tenant.reliability_score >= 70 ? 'high' : tenant.reliability_score >= 40 ? 'medium' : 'low'}`}>
                        {tenant.reliability_score || 0}%
                      </span>
                    </td>
                    <td>
                      <span className={`tenant-status ${tenant.status || 'prospect'}`}>
                        {tenant.status === 'active' ? 'Actif' :
                         tenant.status === 'signed' ? 'Signé' :
                         tenant.status === 'inactif' ? 'Inactif' :
                         tenant.status === 'expired' ? 'Expiré' :
                         tenant.status === 'terminated' ? 'Résilié' :
                         tenant.status === 'prospect' ? 'Prospect' :
                         tenant.status || 'Prospect'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        .tenants-table {
          width: 100%;
          border-collapse: collapse;
        }
        .tenants-table th {
          text-align: left;
          padding: 12px 14px;
          border-bottom: 2px solid #e5e1db;
          color: #899398;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 700;
        }
        .tenants-table td {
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
        .reliability-score {
          border-radius: 12px;
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 10px;
        }
        .reliability-score.high { background: #e8f5ed; color: #28714e; }
        .reliability-score.medium { background: #fef3c7; color: #92400e; }
        .reliability-score.low { background: #fff0ed; color: #a44231; }
        .tenant-status {
          border-radius: 12px;
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 10px;
        }
        .tenant-status.active { background: #e8f5ed; color: #28714e; }
        .tenant-status.signed { background: #e8f5ed; color: #28714e; }
        .tenant-status.inactif { background: #fff0ed; color: #a44231; }
        .tenant-status.expired { background: #fff0ed; color: #a44231; }
        .tenant-status.terminated { background: #fff0ed; color: #a44231; }
        .tenant-status.prospect { background: #edf1f2; color: #52656b; }
      `}</style>
    </section>
  );
}