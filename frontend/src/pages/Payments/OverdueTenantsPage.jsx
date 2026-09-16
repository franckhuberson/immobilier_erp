import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';
import Loading from '../../components/common/Loading.jsx';

const money = (value) => `${Number(value || 0).toLocaleString('fr-FR')} F CFA`;
const date = (value) => (value ? new Intl.DateTimeFormat('fr-FR').format(new Date(value)) : '—');

function personName(schedule) {
  const t = schedule.tenants;
  if (!t) return '—';
  return `${t.first_name || ''} ${t.last_name || ''}`.trim() || '—';
}

function daysLate(dueDate) {
  if (!dueDate) return 0;
  const diff = Date.now() - new Date(dueDate).getTime();
  return Math.max(0, Math.floor(diff / 86400000));
}

function lastReminderLabel(schedule) {
  const last = schedule.reminders?.[0];
  if (!last) return 'Aucune relance envoyée';
  const via = { email: 'e-mail', whatsapp: 'WhatsApp', 'email,whatsapp': 'e-mail + WhatsApp' }[last.sent_via] || last.sent_via || '—';
  return `${via} · ${date(last.sent_at)}`;
}

export default function OverdueTenantsPage({ onResult }) {
  const [overdue, setOverdue] = useState([]);
  const [advanceEndings, setAdvanceEndings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const norm = (res) => {
        const d = res.data?.data ?? res.data;
        return Array.isArray(d) ? d : [];
      };
      const [overdueRes, advanceRes] = await Promise.all([
        api.get('/payments/overdue-tenants'),
        api.get('/payments/advance-endings')
      ]);
      setOverdue(norm(overdueRes));
      setAdvanceEndings(norm(advanceRes));
    } catch (error) {
      console.error('❌ [OverdueTenantsPage] load:', error);
      onResult?.(error.response?.data?.error || 'Impossible de charger les données de retard', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function remindOverdue(schedule) {
    setSendingId(schedule.id);
    try {
      await api.post(`/payments/rent-schedules/${schedule.id}/remind`);
      onResult?.(`Relance envoyée à ${personName(schedule)} (e-mail + WhatsApp)`, 'success');
      await load();
    } catch (error) {
      onResult?.(error.response?.data?.error || 'Envoi de la relance impossible', 'error');
    } finally {
      setSendingId(null);
    }
  }

  async function remindAdvanceEnding(schedule) {
    setSendingId(schedule.id);
    try {
      await api.post(`/payments/advance-endings/${schedule.id}/remind`);
      onResult?.(`Rappel de fin d'avance envoyé à ${personName(schedule)}`, 'success');
      await load();
    } catch (error) {
      onResult?.(error.response?.data?.error || "Envoi du rappel impossible", 'error');
    } finally {
      setSendingId(null);
    }
  }

  if (loading) return <Loading text="Chargement des retards de paiement..." />;

  const totalOutstanding = overdue.reduce((sum, s) => sum + Number(s.amount || 0) + Number(s.late_fee || 0), 0);

  return (
    <section className="overdue-page">
      <p className="muted overdue-intro">
        À partir du 5 du mois, une pénalité de retard de 10 % s'applique automatiquement sur le loyer.
        Vous pouvez relancer un locataire par e-mail et WhatsApp en un clic.
      </p>

      <div className="payment-metrics">
        <div className="payment-metric payment-metric-pending">
          <span>Locataires en retard</span>
          <strong>{overdue.length}</strong>
          <small>échéance(s) impayée(s)</small>
        </div>
        <div className="payment-metric payment-metric-pending">
          <span>Montant dû (loyer + pénalité 10 %)</span>
          <strong>{money(totalOutstanding)}</strong>
          <small>toutes échéances en retard</small>
        </div>
        <div className="payment-metric">
          <span>Fins d'avance ce mois-ci</span>
          <strong>{advanceEndings.length}</strong>
          <small>locataire(s) à prévenir</small>
        </div>
      </div>

      <div className="table-panel">
        <div className="table-title">
          <div>
            <h3>Échéances en retard</h3>
            <p className="table-caption">{overdue.length} locataire(s) concerné(s) · pénalité de 10 % applicable dès le 5 du mois</p>
          </div>
        </div>
        {overdue.length ? (
          <table>
            <thead>
              <tr>
                <th>Locataire</th>
                <th>Contrat</th>
                <th>Bien</th>
                <th>Échéance</th>
                <th>Retard</th>
                <th>Loyer</th>
                <th>Pénalité (10 %)</th>
                <th>Total dû</th>
                <th>Dernière relance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {overdue.map((schedule) => (
                <tr key={schedule.id}>
                  <td><strong>{personName(schedule)}</strong><br /><small className="muted">{schedule.tenants?.phone || '—'}</small></td>
                  <td>{schedule.contracts?.reference || '—'}</td>
                  <td>{schedule.properties?.reference || schedule.properties?.address || '—'}</td>
                  <td>{date(schedule.due_date)}</td>
                  <td><span className="late-badge">{daysLate(schedule.due_date)} j</span></td>
                  <td>{money(schedule.amount)}</td>
                  <td className="penalty-cell">{money(schedule.late_fee)}</td>
                  <td><strong>{money(Number(schedule.amount || 0) + Number(schedule.late_fee || 0))}</strong></td>
                  <td><small className="muted">{lastReminderLabel(schedule)}</small></td>
                  <td>
                    <button
                      className="btn-remind"
                      disabled={sendingId === schedule.id}
                      onClick={() => remindOverdue(schedule)}
                    >
                      {sendingId === schedule.id ? 'Envoi...' : 'Relancer (e-mail + WhatsApp)'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty text="Aucun locataire en retard de paiement." />}
      </div>

      <div className="table-panel">
        <div className="table-title">
          <div>
            <h3>Fin d'avance sur loyer</h3>
            <p className="table-caption">Locataires ayant payé plusieurs mois d'avance, dont la couverture se termine ce mois-ci</p>
          </div>
        </div>
        {advanceEndings.length ? (
          <table>
            <thead>
              <tr>
                <th>Locataire</th>
                <th>Contrat</th>
                <th>Bien</th>
                <th>Mois couverts</th>
                <th>Dernier mois payé</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {advanceEndings.map((schedule) => (
                <tr key={schedule.id}>
                  <td><strong>{personName(schedule)}</strong><br /><small className="muted">{schedule.tenants?.phone || '—'}</small></td>
                  <td>{schedule.contracts?.reference || '—'}</td>
                  <td>{schedule.properties?.reference || schedule.properties?.address || '—'}</td>
                  <td>{schedule.monthsCovered} mois</td>
                  <td>{String(schedule.month).padStart(2, '0')}/{schedule.year}</td>
                  <td>
                    <button
                      className="btn-remind"
                      disabled={sendingId === schedule.id}
                      onClick={() => remindAdvanceEnding(schedule)}
                    >
                      {sendingId === schedule.id ? 'Envoi...' : 'Prévenir (e-mail + WhatsApp)'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty text="Aucune avance sur loyer n'arrive à son terme ce mois-ci." />}
      </div>

      <style>{`
        .overdue-page .overdue-intro { max-width: 720px; margin: 0 0 18px; }
        .overdue-page .payment-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 0 0 18px; }
        .overdue-page .payment-metric { background: #fff; border: 1px solid #e5e1db; border-top: 3px solid #65879b; border-radius: 7px; padding: 17px 18px; min-width: 0; }
        .overdue-page .payment-metric-pending { border-top-color: #e27459; }
        .overdue-page .payment-metric span, .overdue-page .payment-metric small { display: block; color: #738087; font-size: 10px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }
        .overdue-page .payment-metric strong { display: block; margin: 9px 0 5px; color: #173b56; font: 700 21px 'Space Grotesk', sans-serif; overflow-wrap: anywhere; }
        .overdue-page .payment-metric small { color: #9aa3a7; font-size: 11px; font-weight: 400; letter-spacing: 0; text-transform: none; }
        .overdue-page .table-panel { margin-bottom: 18px; }
        .overdue-page .table-caption { margin: 4px 0 0; color: #899398; font-size: 11px; }
        .penalty-cell { color: #a44231; font-weight: 700; }
        .btn-remind { background: #e27459; color: #fff; border: none; border-radius: 5px; padding: 8px 14px; font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap; }
        .btn-remind:disabled { opacity: .6; cursor: not-allowed; }
        .btn-remind:hover:not(:disabled) { background: #c95f46; }

        @media (max-width: 720px) {
          .overdue-page .payment-metrics { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
}
