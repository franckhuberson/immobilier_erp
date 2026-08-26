const choices = [
  ['studio', 'Studio'],
  ['une_chambre_salon', '1 chambre-salon'],
  ['deux_chambres_salon', '2 chambres-salon'],
  ['trois_chambres_salon', '3 chambres-salon'],
  ['quatre_chambres_salon', '4 chambres-salon'],
  ['villa', 'Villa'],
  ['terrain_nu', 'Terrain nu'],
  ['maison_entiere', 'Maison entière']
];

export default function CompositionPicker({ value, onChange }) {
  function toggle(type) {
    const existing = value.find((item) => item.type === type);
    onChange(existing ? value.filter((item) => item.type !== type) : [...value, { type, quantity: 1, unitAmount: '' }]);
  }

  function changeQuantity(type, amount) {
    onChange(value.map((item) => item.type === type ? { ...item, quantity: Math.max(1, item.quantity + amount) } : item));
  }

  function changeUnitAmount(type, unitAmount) {
    onChange(value.map((item) => item.type === type ? { ...item, unitAmount } : item));
  }

  return <div className="composition-picker">{choices.map(([type, label]) => {
    const selected = value.find((item) => item.type === type);
    return <div className={`composition-option ${selected ? 'selected' : ''}`} key={type}>
      <label><input type="checkbox" checked={Boolean(selected)} onChange={() => toggle(type)} />{label}</label>
      {selected && <div className="composition-details"><div className="quantity-stepper"><span>Nombre</span><button type="button" onClick={() => changeQuantity(type, -1)} aria-label={`Diminuer le nombre de ${label}`}>−</button><output>{selected.quantity}</output><button type="button" onClick={() => changeQuantity(type, 1)} aria-label={`Augmenter le nombre de ${label}`}>＋</button></div><label className="unit-amount-field">Montant unitaire (F CFA)<input type="number" min="1" step="1" required value={selected.unitAmount ?? ''} onChange={(event) => changeUnitAmount(type, event.target.value)} placeholder="Ex. 150000" /></label></div>}
    </div>;
  })}</div>;
}
