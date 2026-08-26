const labels = {
  vacant: 'Disponible', disponible: 'Disponible', non_disponible: 'Non disponible', studio: 'Studio',
  une_chambre_salon: '1 chambre-salon', deux_chambres_salon: '2 chambres-salon', trois_chambres_salon: '3 chambres-salon',
  quatre_chambres_salon: '4 chambres-salon', villa: 'Villa', terrain_nu: 'Terrain nu', maison_entiere: 'Maison entière',
  loue: 'Loué', en_vente: 'En vente', en_travaux: 'En travaux', full_management: 'Gestion complète',
  apport_affaires: "Apport d'affaires", prospect: 'Prospect', client: 'Client', draft: 'Brouillon',
  pending_signature: 'En attente de signature', signed: 'Signé', active: 'Actif', especes: 'Espèces',
  virement: 'Virement', cheque: 'Chèque', mobile_money: 'Mobile Money', loyer: 'Loyer', caution: 'Caution',
  frais_agence: "Frais d'agence", commission: 'Commission', administrateur: 'Administrateur', directeur: 'Directeur', direction: 'Direction', comptable: 'Comptable',
  gestionnaire: 'Gestionnaire', agent: 'Agent', secretaire: 'Secrétaire'
};

export default function formatValue(value) {
  if (!value) return '—';
  if (String(value).includes('T') && !Number.isNaN(Date.parse(value))) return new Date(value).toLocaleDateString('fr-FR');
  return labels[String(value)] || String(value);
}
