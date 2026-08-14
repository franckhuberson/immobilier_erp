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
    onChange(existing ? value.filter((item) => item.type !== type) : [...value, { type, quantity: 1 }]);
  }

  function changeQuantity(type, amount) {
    onChange(value.map((item) => item.type === type ? { ...item, quantity: Math.max(1, item.quantity + amount) } : item));
  }

  return <div className="composition-picker">{choices.map(([type, label]) => {
    const selected = value.find((item) => item.type === type);
    return <div className={`composition-option ${selected ? 'selected' : ''}`} key={type}>
      <label><input type="checkbox" checked={Boolean(selected)} onChange={() => toggle(type)} />{label}</label>
      {selected && <div className="quantity-stepper"><button type="button" onClick={() => changeQuantity(type, -1)} aria-label={`Diminuer le nombre de ${label}`}>−</button><output>{selected.quantity}</output><button type="button" onClick={() => changeQuantity(type, 1)} aria-label={`Augmenter le nombre de ${label}`}>＋</button></div>}
    </div>;
  })}</div>;
}
