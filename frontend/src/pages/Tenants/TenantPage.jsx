import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';

export default function TenantPage({ onResult }) {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const response = await api.get('/tenants');
      setTenants(response.data.data);
    } catch (error) {
      onResult(error.response?.data?.error || 'Locataires indisponibles');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return <section>
    <div className="section-head">
      <div><p className="eyebrow">GESTION LOCATIVE</p><h2>Locataires</h2><p className="muted">Les clients liés à un bien en location apparaissent ici automatiquement.</p></div>
    </div>
    <div className="table-panel">
      {loading ? <div className="loading"><span /> Chargement des locataires...</div> : tenants.length ? <div className="table-scroll"><table><thead><tr><th>Prénom</th><th>Nom</th><th>Téléphone</th><th>Adresse e-mail</th><th>Bien rattaché</th><th>Quartier</th><th>Propriétaire</th><th>Composition choisie</th><th>Objectif</th><th>Fiabilité</th></tr></thead><tbody>{tenants.map((tenant) => <tr key={tenant.id}><td>{tenant.first_name}</td><td>{tenant.last_name}</td><td>{tenant.phone}</td><td>{tenant.email || '—'}</td><td>{tenant.property ? `${tenant.property.name} (${tenant.property.reference})` : 'Aucun bien'}</td><td>{tenant.property?.quartier || '—'}</td><td>{tenant.property?.ownerName || '—'}</td><td>{tenant.property?.selectedComposition ? `${tenant.property.selectedComposition.label} : ${tenant.property.selectedComposition.quantity} prise(s)` : '—'}</td><td>{tenant.property?.objective || '—'}</td><td>{tenant.reliability_score ?? 0}/100</td></tr>)}</tbody></table></div> : <Empty text="Aucun locataire enregistré." />}
    </div>
  </section>;
}
