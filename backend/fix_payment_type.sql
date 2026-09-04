ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_payment_type_check;
ALTER TABLE payments ADD CONSTRAINT payments_payment_type_check 
CHECK (payment_type IN (
  'loyer', 'caution', 'frais_agence', 'frais_dossier', 
  'droit_visite', 'penalite', 'avance', 'commission', 
  'apport_affaires', 'reversement_proprietaire', 'reversement_loyer',
  'reversement_caution', 'avance_proprietaire', 'frais_entretien',
  'commission_gestion', 'visite', 'prise_bail', 'vente', 'autre'
));
