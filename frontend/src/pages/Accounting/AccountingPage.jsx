import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api.js';
import Empty from '../../components/common/Empty.jsx';
import Loading from '../../components/common/Loading.jsx';

const money = (value) => `${Number(value || 0).toLocaleString('fr-FR')} F CFA`;
const date = (value) => value ? new Intl.DateTimeFormat('fr-FR').format(new Date(value)) : '—';

export default function AccountingPage({ onResult }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get('/accounting')
      .then((response) => {
        const data = response.data?.data || response.data;
        setEntries(data?.entries || data || []);
      })
      .catch((error) => {
        onResult?.(error.response?.data?.error || 'Comptabilité indisponible', 'error');
      })
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((entry) => 
      String(entry.account_number || entry.accountCode || '').startsWith(filter)
    );
  }, [entries, filter]);

  const debit = useMemo(
    () => entries.reduce((total, entry) => total + Number(entry.debit_amount || entry.debit || 0), 0),
    [entries]
  );
  
  const credit = useMemo(
    () => entries.reduce((total, entry) => total + Number(entry.credit_amount || entry.credit || 0), 0),
    [entries]
  );

  return (
    <section>
      <div className="section-actions page-tools">
        <select 
          className="status-filter" 
          value={filter} 
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">Tous les comptes</option>
          <option value="5">Trésorerie · classe 5</option>
          <option value="7">Produits · classe 7</option>
        </select>
      </div>

      <div className="finance-metrics accounting-metrics">
        <div>
          <span>Total des débits</span>
          <strong>{money(debit)}</strong>
        </div>
        <div>
          <span>Total des crédits</span>
          <strong>{money(credit)}</strong>
        </div>
        <div>
          <span>Solde théorique</span>
          <strong className={debit === credit ? 'balanced' : ''}>{money(debit - credit)}</strong>
          <small>{debit === credit ? 'Journal équilibré' : 'À contrôler'}</small>
        </div>
      </div>

      <div className="accounting-note">
        <span>i</span>
        <p>Les écritures sont alimentées automatiquement à chaque encaissement validé.</p>
      </div>

      <div className="finance-table-panel">
        <div className="finance-table-head">
          <div>
            <h3>Journal des écritures</h3>
            <p>{visible.length} ligne{visible.length > 1 ? 's' : ''} comptable{visible.length > 1 ? 's' : ''}</p>
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : visible.length ? (
          <div className="table-scroll">
            <table className="finance-table accounting-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Journal</th>
                  <th>Compte</th>
                  <th>Libellé</th>
                  <th>Référence</th>
                  <th>Débit</th>
                  <th>Crédit</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((entry) => (
                  <tr key={entry.id}>
                    <td>{date(entry.entry_date)}</td>
                    <td>
                      <span className="journal-badge">{entry.journal || 'OD'}</span>
                    </td>
                    <td>
                      <strong>{entry.accountCode || entry.account_number}</strong>
                    </td>
                    <td>{entry.label || entry.description}</td>
                    <td>
                      {entry.source_type 
                        ? `${entry.source_type} · ${String(entry.source_id || '').slice(0, 8)}` 
                        : '—'}
                    </td>
                    <td>
                      {Number(entry.debit || entry.debit_amount || 0) 
                        ? money(entry.debit || entry.debit_amount) 
                        : '—'}
                    </td>
                    <td className="amount-positive">
                      {Number(entry.credit || entry.credit_amount || 0) 
                        ? money(entry.credit || entry.credit_amount) 
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty text="Aucune écriture comptable disponible." />
        )}
      </div>
    </section>
  );
}