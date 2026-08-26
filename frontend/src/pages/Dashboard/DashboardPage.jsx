import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Loading from '../../components/common/Loading.jsx';

export default function DashboardPage({ onError }) {
  const [data, setData] = useState(null);
  useEffect(() => { Promise.all([api.get('/properties'), api.get('/payments'), api.get('/contracts')]).then(([properties, payments, contracts]) => setData({ properties: properties.data.data, payments: payments.data.data, contracts: contracts.data.data })).catch((error) => onError(error.response?.data?.error || 'Chargement impossible')); }, []);
  if (!data) return <Loading />;
  const total = data.payments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return <><section className="hero-row"><div><p className="muted">ACTIVITÉ IMMOBILIÈRE</p><h2>Bonjour, voici votre activité.</h2></div></section><section className="metric-grid"><Metric label="Biens répertoriés" value={data.properties.length} detail="dans le portefeuille" tone="blue" /><Metric label="Encaissements" value={`${total.toLocaleString('fr-FR')} F`} detail="opérations enregistrées" tone="orange" /><Metric label="Contrats" value={data.contracts.length} detail="dossiers suivis" tone="green" /></section></>;
}

function Metric({ label, value, detail, tone }) { return <div className={`metric-card ${tone}`}><span className="metric-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>; }
