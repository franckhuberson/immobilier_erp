function formatValue(value) {
  if (!value) return '—';
  if (String(value).includes('T') && !Number.isNaN(Date.parse(value))) return new Date(value).toLocaleDateString('fr-FR');
  const labels = {
    vacant: 'Disponible', disponible: 'Disponible', non_disponible: 'Non disponible', studio: 'Studio',
    une_chambre_salon: '1 chambre-salon', deux_chambres_salon: '2 chambres-salon', trois_chambres_salon: '3 chambres-salon',
    quatre_chambres_salon: '4 chambres-salon', villa: 'Villa', terrain_nu: 'Terrain nu', maison_entiere: 'Maison entière',
    loue: 'Loué', en_vente: 'En vente', en_travaux: 'En travaux', full_management: 'Gestion complète',
    apport_affaires: "Apport d'affaires", prospect: 'Prospect', client: 'Client', draft: 'Brouillon',
    pending_signature: 'En attente de signature', signed: 'Signé', active: 'Actif', especes: 'Espèces',
    virement: 'Virement', cheque: 'Chèque', mobile_money: 'Mobile Money', loyer: 'Loyer', caution: 'Caution',
    frais_agence: "Frais d'agence", commission: 'Commission', direction: 'Direction', comptable: 'Comptable',
    gestionnaire: 'Gestionnaire', agent: 'Agent', secretaire: 'Secrétaire'
  };
  return labels[String(value)] || String(value);
}

function fileUrl(value) {
  return value?.startsWith('/uploads/') ? `${(import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '')}${value}` : value;
}

export default function DataTable({ columns, rows, money, statusOptions, objectiveOptions, onStateChange, onCompositionAvailability = () => {}, renderCell }) {
  return <div className="table-scroll"><table><thead><tr>{columns.map(([, label]) => <th key={label}>{label}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}>{columns.map(([key]) => <td key={key}>
    {renderCell?.(key, row) ?? (money === key ? `${Number(row[key] || 0).toLocaleString('fr-FR')} F` : ['photoUrl', 'documentFrontUrl', 'documentBackUrl'].includes(key) ? row[key] ? <a className="map-link" href={fileUrl(row[key])} target="_blank" rel="noreferrer">Voir</a> : '—' : key === 'compositionAvailability' ? <div className="availability-list">{(row[key] || []).map((item) => <label key={item.id}>{item.label}<select className="status-select" value={item.availableQuantity} onChange={(event) => onCompositionAvailability(item.id, event.target.value)}>{Array.from({ length: item.quantity + 1 }, (_, index) => <option value={index} key={index}>{index} / {item.quantity}</option>)}</select></label>)}</div> : key === 'status' && statusOptions ? <select className="status-select" value={row[key] || 'disponible'} onChange={(event) => onStateChange(row.id, { status: event.target.value, objective: row.objective })}>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select> : key === 'objective' && objectiveOptions ? <select className="status-select" value={row[key] || ''} onChange={(event) => onStateChange(row.id, { status: row.status, objective: event.target.value })}>{objectiveOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select> : formatValue(row[key]))}
  </td>)}</tr>)}</tbody></table></div>;
}
