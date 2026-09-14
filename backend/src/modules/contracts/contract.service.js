import prisma from '../../config/database.js';
import { createRentSchedule as generateRentSchedule } from '../payments/rentSchedule.service.js';

// ============================================================
// 1. RÉCUPÉRATION DES DONNÉES D'UN CONTRAT AVEC SES RELATIONS
// ============================================================
export async function getContractWithRelations(contractId) {
  const contract = await prisma.contracts.findUnique({
    where: { id: contractId },
    include: {
      properties: {
        include: {
          owners: true
        }
      },
      tenants: true,
      owners: true,
      clients: true,
      users_contracts_agent_idTousers: {
        select: {
          id: true,
          first_name: true,
          last_name: true,
          email: true,
          phone: true
        }
      },
      documents: true
    }
  });

  if (!contract) {
    throw new Error('Contrat non trouvé');
  }

  return contract;
}

// ============================================================
// 2. CONFIGURATION DE L'AGENCE
// ============================================================
const AGENCY = {
  name: 'SIGB',
  fullName: 'Société Immobilière de Gestions de Biens',
  legalForm: 'Société à Responsabilité Limitée (SARL)',
  rccm: 'CI-AGB-01-2026-B1200003',
  taxId: '1234567890',
  address: 'Agboville, République de Côte d\'Ivoire',
  phone: '(+225) 05 95 81 33 91 / 01 60 81 78 03',
  email: 'sigbcisecretariat@gmail.com',
  website: 'www.sigb-ci.com',
  director: 'KOUAMÉ Jean-Baptiste',
  directorTitle: 'Directeur Général'
};

// ============================================================
// 3. FONCTIONS UTILITAIRES
// ============================================================
function formatDate(date) {
  if (!date) return '_________________';
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function formatLongDate(date) {
  if (!date) return '_________________';
  return new Date(date).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

/**
 * ✅ CORRECTION : Formatage des montants en français
 * - Évite "( Francs CFA)" quand la valeur est 0
 * - Utilise "Francs CFA" au lieu de "Frances CFA"
 */
function numberToWords(number) {
  if (!number && number !== 0) return '_________________ Francs CFA';
  if (Number(number) === 0) return 'zéro (0) Franc CFA';
  return `${Number(number).toLocaleString('fr-FR')} Francs CFA`;
}

function getFullName(person) {
  if (!person) return '_________________';
  return `${person.first_name || ''} ${person.last_name || ''}`.trim() || '_________________';
}

function getAddress(person) {
  if (!person) return '_________________';
  return person.address || '_________________';
}

function getIdNumber(person) {
  if (!person) return '_________________';
  return person.id_card_number || '_________________';
}

function val(value, placeholder = '_________________') {
  return value || placeholder;
}

// ============================================================
// 4. TEMPLATE : MANDAT DE GESTION (21 articles)
// ============================================================
export function getMandatGestionTemplate(data) {
  const { owner, property, startDate, commissionRate = 10 } = data;

  const ownerName = getFullName(owner);
  const ownerAddress = getAddress(owner);
  const ownerIdNumber = getIdNumber(owner);
  const ownerPhone = val(owner?.phone);
  const propertyAddress = val(property?.address);
  const propertyType = val(property?.property_type);
  const propertyRef = val(property?.reference);
  const propertyCadastral = val(property?.cadastral_number || property?.ilot || property?.lot);
  const propertyComposition = val(property?.composition || property?.description);
  const startDateFormatted = formatDate(startDate);

  return `MANDAT DE GESTION IMMOBILIÈRE
(Gestion locative d'immeuble à usage d'habitation)

ENTRE LES SOUSSIGNÉS

LE MANDANT (le Propriétaire) :
Nom et prénoms : ${ownerName}
Né(e) le / à : ${val(owner?.birth_date ? formatDate(owner.birth_date) : null)} à ${val(owner?.birth_place)}
Pièce d'identité N° : ${ownerIdNumber}
Domicile / Adresse : ${ownerAddress}
Téléphone : ${ownerPhone}

Ci-après dénommé « le Mandant » ou « le Propriétaire », d'une part,

ET

LE MANDATAIRE (le Gestionnaire) :
La société SIGB (Société Immobilière de Gestions de Biens), Société à Responsabilité Limitée (SARL) de droit ivoirien,
Immatriculée au Registre du Commerce et du Crédit Mobilier sous le N° ${AGENCY.rccm},
Ayant son siège social à ${AGENCY.address}, Contacts : ${AGENCY.phone},
Représentée aux fins des présentes par Monsieur ${AGENCY.director}, agissant en qualité de Directeur Général,
disposant à cet effet de tous pouvoirs nécessaires en vertu de la loi et des statuts de la société.

Ci-après dénommée « le Mandataire » ou « SIGB », d'autre part.

Le Mandant et le Mandataire étant ci-après désignés ensemble « les Parties » et individuellement « une Partie ».


PRÉAMBULE ET VISAS

Le présent mandat de gestion immobilière (ci-après « le Mandat ») est conclu et sera interprété conformément :
— Aux articles 1984 et suivants du Code civil applicable en Côte d'Ivoire, relatifs au contrat de mandat ;
— À la Loi n°2018-575 du 13 juin 2018 relative au bail à usage d'habitation ;
— À la Loi n°2019-576 du 26 juin 2019 instituant le Code de la Construction et de l'Habitat ;
— À l'Acte uniforme OHADA portant droit commercial général, notamment ses dispositions relatives aux intermédiaires de commerce et au mandat commercial ;
— À la Loi n°2019-574 du 26 juin 2019 portant Code pénal ivoirien, notamment ses articles 467, 468, 470 et 401, relatifs à l'abus de confiance et à ses circonstances aggravantes lorsqu'il est commis par un mandataire ;
— Aux usages et pratiques professionnelles en matière de gestion locative en République de Côte d'Ivoire.

Il est exposé préalablement ce qui suit :
Le Mandant déclare et garantit être seul et légitime propriétaire du bien immobilier ci-après désigné, disposer de la pleine capacité juridique pour conclure le présent Mandat, et que ledit bien est libre de toute occupation contestée, de tout litige en cours et de toute inscription hypothécaire ou saisie de nature à faire obstacle à sa location. SIGB, société spécialisée dans la gestion immobilière, déclare disposer des moyens humains et matériels nécessaires à l'exécution loyale et diligente du présent Mandat, qu'elle accepte aux conditions ci-après arrêtées d'un commun accord.

CECI EXPOSÉ, IL A ÉTÉ CONVENU ET ARRÊTÉ CE QUI SUIT :


ARTICLE 1 : OBJET DU MANDAT

Le Mandant confie à SIGB, qui l'accepte, un mandat de gestion locative portant sur le bien immobilier décrit à l'Article 2 ci-après, comprenant notamment : la recherche et la sélection de locataires, la rédaction et le suivi du ou des contrats de bail, l'encaissement des loyers et charges, le reversement des sommes dues au Mandant, la gestion des réparations et pannes courantes, la reddition de comptes, ainsi que la représentation du Mandant dans ses rapports courants avec le(s) locataire(s), dans les limites et selon les modalités fixées par le présent Mandat.


ARTICLE 2 : DÉSIGNATION DU BIEN

Le bien immobilier objet du présent mandat (ci-après « le Bien ») est désigné comme suit :
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}
— Références cadastrales (lot, îlot, lotissement, titre foncier) : ${propertyCadastral}
— Consistance : ${propertyComposition}

Un état des lieux contradictoire et un inventaire descriptif du Bien seront établis avant toute mise en location et annexés au présent Mandat, dont ils font partie intégrante.


ARTICLE 3 : DURÉE DU MANDAT

Le présent Mandat est conclu pour une durée de _________________ à compter du ${startDateFormatted}. Il se renouvelle ensuite par tacite reconduction, pour des périodes successives de même durée, sauf dénonciation par l'une des Parties notifiée à l'autre par écrit au moins trente (30) jours avant chaque échéance.


ARTICLE 4 : ÉTENDUE DES POUVOIRS DU MANDATAIRE

Le présent Mandat est consenti à titre _________________. Dans le cadre de sa mission, SIGB a qualité pour, au nom et pour le compte du Mandant : rechercher et sélectionner des candidats locataires, signer les contrats de bail et leurs avenants, délivrer quittances et reçus de loyer, recevoir les préavis et notifications adressés par le(s) locataire(s), engager les diligences de recouvrement amiable en cas d'impayé, et représenter le Mandant devant toute administration ou organisme utile à la gestion courante du Bien.

Toute action en justice, toute transaction, toute résiliation anticipée du bail à l'initiative du bailleur ou toute cession du Bien demeure subordonnée à l'accord écrit et préalable du Mandant, sauf urgence dûment justifiée.

SIGB ne peut se substituer un tiers dans l'exécution du présent Mandat (sous-mandat) sans l'accord écrit préalable du Mandant, sans préjudice de son droit de recourir à ses propres salariés ou prestataires pour l'exécution matérielle de ses prestations (entretien, réparations, etc.).


ARTICLE 5 : OBLIGATIONS DU MANDATAIRE (SIGB)

5.1. Gestion locative
— Rechercher, sélectionner et proposer au Mandant un ou plusieurs locataires solvables pour le Bien ;
— Établir le contrat de bail conformément à la loi n°2018-575 du 13 juin 2018 et en assurer la conservation ;
— Procéder à l'état des lieux d'entrée et de sortie du ou des locataires, contradictoirement avec ceux-ci ;
— Assurer le suivi courant de la relation locative (rappels, correspondances, mises en demeure en cas de besoin).

5.2. Encaissement et reversement des loyers
— SIGB encaisse, pour le compte du Mandant, les loyers dus par le(s) locataire(s) occupant effectivement le Bien ;
— SIGB reverse au Mandant le montant du loyer net de commission, au plus tard le 10 (dix) ou le 11 (onze) de chaque mois, selon le calendrier arrêté entre les Parties ;
— Le reversement s'effectue par _________________, accompagné d'un décompte détaillé (loyer encaissé, commission prélevée, dépenses de réparation le cas échéant).

5.3. Gestion des réparations et pannes
— SIGB assure le suivi et la coordination des réparations locatives courantes et des pannes signalées par le(s) locataire(s) ;
— Les réparations locatives (menues réparations et entretien courant, à la charge du locataire selon le Code civil et la loi n°2018-575) sont distinguées des grosses réparations (à la charge du Mandant en sa qualité de propriétaire) ;
— Pour toute dépense de réparation dépassant _________________ F CFA, SIGB recueille l'accord préalable du Mandant, sauf urgence avérée menaçant l'intégrité du Bien ou la sécurité des occupants, auquel cas SIGB en informe le Mandant dans les meilleurs délais et lui en rend compte, justificatifs à l'appui.


ARTICLE 6 : GARANTIE DE PAIEMENT DU LOYER PENDANT L'OCCUPATION

6.1. Principe de la garantie
Tant qu'un locataire occupe effectivement le Bien dans le cadre d'un contrat de bail en cours, SIGB garantit au Mandant le versement mensuel du loyer convenu, que ce loyer ait ou non été effectivement recouvré auprès du locataire. En conséquence, si SIGB ne parvient pas à percevoir le loyer d'un locataire présent dans les lieux, SIGB reste tenue de reverser au Mandant, à la date prévue à l'Article 5.2, le montant du loyer dû, à charge pour SIGB de poursuivre ensuite le recouvrement auprès du locataire défaillant, par tout moyen légal utile (mise en demeure, procédure de recouvrement, résiliation du bail, expulsion dans les conditions légales).

6.2. Fondement et portée
Cette garantie constitue un engagement propre de SIGB au titre de sa prestation de gestion et ne dispense pas le locataire de son obligation de paiement du loyer, ni SIGB de son droit de recouvrement contre celui-ci. Elle ne saurait être assimilée à une garantie d'assurance au sens des textes régissant les entreprises d'assurance, mais constitue un engagement contractuel de gestion pris par SIGB envers le Mandant, dont l'inexécution engage la responsabilité contractuelle de SIGB dans les conditions de droit commun.

6.3. Fin de la garantie en cas de vacance locative
La garantie visée au présent article cesse de plein droit dès lors que le Bien est libéré de toute occupation, c'est-à-dire lorsqu'aucun locataire n'occupe le Bien (logement vacant), qu'il s'agisse d'un départ du locataire, d'une résiliation du bail, d'une expulsion ou de toute autre cause de libération des lieux. Pendant la période de vacance locative, SIGB n'est redevable d'aucun loyer envers le Mandant, celui-ci ne pouvant lui être dû en l'absence d'occupant générant un revenu locatif. SIGB s'engage néanmoins à mettre en œuvre toute diligence utile pour trouver un nouveau locataire dans les meilleurs délais et à en informer le Mandant.


ARTICLE 7 : RÉMUNÉRATION DU MANDATAIRE ET COMMISSION DE GESTION

En contrepartie de ses prestations, SIGB perçoit une commission de gestion fixée à ${commissionRate} % du montant du loyer mensuel encaissé au titre du Bien. Cette commission est prélevée directement par SIGB sur le loyer perçu, préalablement à tout reversement au Mandant. Elle est due pour chaque mois durant lequel le Bien est effectivement loué, c'est-à-dire occupé par un locataire. Aucune commission n'est due pendant les périodes de vacance locative visées à l'Article 6.3.

Toute prestation complémentaire non prévue au présent Mandat (travaux importants, contentieux judiciaire, expertise, mise en location après vacance prolongée) fait l'objet d'un accord et d'une rémunération distincts entre les Parties, formalisés par avenant écrit.


ARTICLE 8 : OBLIGATIONS DU MANDANT (LE PROPRIÉTAIRE)

— Remettre à SIGB une copie du titre de propriété ou de tout document attestant de ses droits sur le Bien, ainsi que toute pièce nécessaire à l'établissement du bail ;
— Délivrer le Bien en bon état d'usage et de réparation, conformément à l'article 21 de la loi n°2018-575 du 13 juin 2018 ;
— Prendre en charge les grosses réparations nécessaires et urgentes incombant au propriétaire selon le droit commun des baux ;
— S'abstenir de traiter directement avec le(s) locataire(s) pour toute question relevant de la gestion locative sans en informer SIGB, sauf cas d'urgence ;
— Informer SIGB, par écrit et sans délai, de toute décision affectant le Bien (vente, donation, mise en garantie, succession) susceptible d'avoir une incidence sur le présent Mandat ;
— Régler à SIGB, le cas échéant, les avances de fonds justifiées engagées pour des réparations urgentes conformément à l'Article 5.3.


ARTICLE 9 : SORT DES DÉPÔTS DE GARANTIE

Le dépôt de garantie versé par le locataire à la conclusion du bail, dans la limite légale de deux (2) mois de loyer, est conservé par SIGB pendant toute la durée de la location et affecté à la couverture d'éventuelles dégradations locatives ou impayés constatés à la sortie du locataire. Il est restitué au locataire, déduction faite des sommes légitimement dues, dans les conditions prévues par le contrat de bail et la loi n°2018-575 du 13 juin 2018. En fin de Mandat, le solde de tout dépôt de garantie en cours est transféré au Mandant ou au nouveau mandataire désigné par celui-ci.


ARTICLE 10 : FRAIS ET DROITS D'ENREGISTREMENT

Les frais et droits d'enregistrement du contrat de bail auprès de l'administration fiscale sont supportés conformément à la réglementation fiscale en vigueur, sauf répartition différente convenue entre le Mandant, SIGB et le locataire, consignée dans le contrat de bail correspondant.


ARTICLE 11 : REDDITION DE COMPTES

SIGB tient à la disposition du Mandant un état récapitulatif mensuel des loyers encaissés, des commissions prélevées et des dépenses engagées pour le compte du Bien. Un état annuel de gestion récapitulatif est en outre communiqué au Mandant au plus tard le 31 janvier de l'année suivante. Le Mandant dispose d'un droit de consultation, sur simple demande écrite, de l'ensemble des pièces justificatives se rapportant à la gestion du Bien.


ARTICLE 12 : RESPONSABILITÉ ET SANCTIONS

SIGB agit en qualité de mandataire au sens des articles 1984 et suivants du Code civil et répond de sa gestion envers le Mandant avec la diligence d'un professionnel avisé de la gestion immobilière. Conformément aux dispositions de la loi n°2019-574 du 26 juin 2019 portant Code pénal ivoirien, notamment ses articles 467 et 401, tout détournement, dissipation ou usage abusif, par SIGB, des fonds ou valeurs remis en sa qualité de mandataire est constitutif du délit d'abus de confiance, aggravé du fait de la qualité de mandataire de son auteur, et expose son auteur aux peines y afférentes, sans préjudice de la résiliation immédiate du présent Mandat et de toute action en réparation du préjudice subi par le Mandant.

Réciproquement, SIGB ne saurait être tenue responsable des conséquences dommageables résultant de déclarations inexactes ou incomplètes du Mandant, d'un vice caché du Bien non signalé, ou d'une inexécution par le Mandant de ses propres obligations au titre du présent Mandat.


ARTICLE 13 : ASSURANCES

Il appartient au Mandant de souscrire et maintenir en vigueur une police d'assurance multirisque habitation couvrant le Bien contre l'incendie, les dégâts des eaux et les autres risques usuels. SIGB déclare être couverte, pour son activité de gestion immobilière, par une assurance de responsabilité civile professionnelle. SIGB peut, sur demande et moyennant rémunération distincte, accompagner le Mandant dans les démarches de souscription ou de déclaration de sinistre.


ARTICLE 14 : FORCE MAJEURE

Aucune des Parties ne pourra être tenue responsable envers l'autre d'un manquement à ses obligations résultant d'un cas de force majeure tel que défini par le droit ivoirien (catastrophe naturelle, émeute, décision de l'autorité publique, etc.), sous réserve d'en informer l'autre Partie dans les meilleurs délais et de reprendre l'exécution du Mandat dès la cessation de l'évènement.


ARTICLE 15 : RÉSILIATION DU MANDAT

— Par accord amiable des Parties, à tout moment ;
— Par dénonciation unilatérale moyennant un préavis écrit de trente (30) jours, sous réserve du règlement des comptes en cours (loyers encaissés non reversés, commissions dues, dépenses avancées) ;
— De plein droit, en cas de manquement grave de l'une des Parties à ses obligations, non réparé dans un délai de quinze (15) jours suivant une mise en demeure restée infructueuse ;
— En cas de vente du Bien par le Mandant, sous réserve d'un préavis raisonnable permettant à SIGB d'organiser la fin de la gestion et la restitution des documents et fonds au Mandant ou à son ayant droit.

À l'issue du Mandat, quelle qu'en soit la cause, SIGB restitue au Mandant l'ensemble des documents relatifs au Bien (bail, états des lieux, pièces justificatives) et lui rend compte de sa gestion dans un délai de quinze (15) jours, accompagné du solde de tout compte.


ARTICLE 16 : CONFIDENTIALITÉ ET PROTECTION DES DONNÉES

Chaque Partie s'engage à garder confidentielles les informations à caractère personnel ou commercial dont elle aurait connaissance dans le cadre du présent Mandat, et à ne les utiliser qu'aux fins de son exécution, dans le respect de la réglementation ivoirienne applicable à la protection des données à caractère personnel.


ARTICLE 17 : NON-RENONCIATION ET DIVISIBILITÉ

Le fait pour l'une des Parties de ne pas se prévaloir, à un moment donné, d'un manquement de l'autre Partie à l'une quelconque des obligations visées au présent Mandat ne saurait être interprété comme une renonciation à s'en prévaloir ultérieurement. Si l'une des clauses du présent Mandat est déclarée nulle ou inapplicable, les autres clauses conservent leur plein effet, les Parties s'efforçant de remplacer la clause invalidée par une clause d'effet équivalent.


ARTICLE 18 : NOTIFICATIONS

Toute notification ou mise en demeure faite en application du présent Mandat est valablement adressée par lettre recommandée avec accusé de réception, par exploit d'huissier, ou par tout autre moyen laissant trace écrite (courriel avec accusé de lecture, message écrit horodaté) à l'adresse ou aux contacts indiqués en tête des présentes, sauf notification contraire d'un changement d'adresse ou de contact.


ARTICLE 19 : RÈGLEMENT DES LITIGES ET ÉLECTION DE DOMICILE

Les Parties s'efforceront de régler à l'amiable, y compris par voie de médiation si elles en conviennent, tout différend né de l'interprétation ou de l'exécution du présent Mandat. À défaut d'accord amiable dans un délai de trente (30) jours à compter de sa notification, le litige sera porté devant les juridictions compétentes du ressort d'Agboville, République de Côte d'Ivoire, seules compétentes pour en connaître.

Pour l'exécution des présentes, les Parties élisent domicile aux adresses indiquées en tête du présent Mandat.


ARTICLE 20 : DROIT APPLICABLE

Le présent Mandat est soumis au droit ivoirien et aux actes uniformes OHADA applicables, à l'exclusion de toute autre loi.


ARTICLE 21 : DISPOSITIONS FINALES

Le présent Mandat, établi en deux (2) exemplaires originaux, dont un pour chaque Partie qui le reconnaît, exprime l'intégralité de l'accord des Parties sur son objet et annule et remplace tout accord antérieur, verbal ou écrit, portant sur le même objet. Toute modification devra faire l'objet d'un avenant écrit et signé des deux Parties.


ANNEXES

— Annexe 1 : État des lieux et inventaire descriptif du Bien
— Annexe 2 : Copie du titre de propriété ou document en tenant lieu
— Annexe 3 : Copie de la pièce d'identité du Mandant


Fait à Agboville, le ${formatLongDate(new Date())}, en deux (2) exemplaires originaux.

LE MANDANT
« Lu et approuvé, bon pour mandat »
Signature : _________________


LE MANDATAIRE (SIGB)
${AGENCY.director}, Directeur Général
Signature : _________________`;
}

// ============================================================
// 5. TEMPLATE : BAIL (19 articles)
// ============================================================
export function getBailTemplate(data) {
  const {
    owner,
    tenant,
    property,
    startDate,
    endDate,
    rentAmount
  } = data;

  const tenantName = getFullName(tenant);
  const tenantPhone = val(tenant?.phone);
  const tenantBirthDate = val(tenant?.birth_date ? formatDate(tenant.birth_date) : null);
  const tenantBirthPlace = val(tenant?.birth_place);
  const tenantNationality = val(tenant?.nationality);
  const tenantProfession = val(tenant?.profession);
  const tenantIdNumber = getIdNumber(tenant);
  const tenantAddress = getAddress(tenant);
  const tenantGuarantorPhone = val(tenant?.guarantor_phone || tenant?.guarantor_contact);
  const propertyAddress = val(property?.address);
  const propertyType = val(property?.property_type);
  const propertyRef = val(property?.reference);
  const propertySurface = val(property?.surface);
  const propertyComposition = val(property?.composition);
  const startDateFormatted = formatDate(startDate);
  const rentAmountFormatted = numberToWords(rentAmount);
  const cautionAmount = rentAmount ? rentAmount * 2 : 0;
  const advanceAmount = rentAmount ? rentAmount * 2 : 0;

  return `CONTRAT DE BAIL À USAGE D'HABITATION, DE BUREAU OU DE MAGASIN
(Bail conforme aux usages et à la réglementation applicables en République de Côte d'Ivoire)

Le présent contrat de bail est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.

Entre les soussignés :

La société SIGB (Société Immobilière et de Gestion de Biens), SARL immatriculée au Registre du Commerce et du Crédit Mobilier sous le n° ${AGENCY.rccm}, ayant son siège social à ${AGENCY.address}, représentée aux présentes par son Directeur Général, Monsieur ${AGENCY.director}, dûment habilité aux fins des présentes.

Ci-après dénommée « le Bailleur », d'une part,

Et

LE LOCATAIRE (le Preneur) :
Nom et prénoms : ${tenantName}
Né(e) le : ${tenantBirthDate}
à : ${tenantBirthPlace}
Nationalité : ${tenantNationality}
Profession : ${tenantProfession}
Titulaire de la CNI / Passeport n° : ${tenantIdNumber}
Domicilié(e) à : ${tenantAddress}
Téléphone : ${tenantPhone}
Contact d'urgence : ${tenantGuarantorPhone}

Ci-après dénommé(e) « le Preneur » ou « le Locataire », d'autre part,

Il a été convenu et arrêté ce qui suit :


ARTICLE 1 : OBJET DU CONTRAT

Le présent contrat a pour objet la location, à titre exclusif, du local ci-après désigné, à l'usage suivant (cocher la case correspondante) :
☐ Usage d'habitation
☐ Usage de magasin
☐ Usage de bureau

Le Preneur s'engage à affecter les lieux loués exclusivement à l'usage déclaré ci-dessus. Tout changement de destination des lieux devra faire l'objet d'un accord écrit et préalable du Bailleur.


ARTICLE 2 : DÉSIGNATION DES LIEUX LOUÉS

Bien concerné : ${propertyRef}
Adresse du local : ${propertyAddress}
Superficie approximative : ${propertySurface}
Composition (pièces / dépendances) : ${propertyComposition}

Le local est loué avec les équipements et accessoires constatés contradictoirement dans l'état des lieux d'entrée annexé au présent contrat.


ARTICLE 3 : DURÉE DU BAIL

Le présent bail est conclu pour une durée de : _________________
à compter du : ${startDateFormatted}

Il pourra être renouvelé par tacite reconduction, sauf congé délivré par l'une des parties dans les conditions et délais fixés à l'article 9 ci-dessous.


ARTICLE 4 : LOYER, MODALITÉS ET ÉCHÉANCE DE PAIEMENT

Le présent bail est consenti et accepté moyennant un loyer mensuel de ${rentAmountFormatted}, payable exclusivement en numéraire ou par tout autre moyen convenu entre les parties.

Le loyer est payable d'avance, c'est-à-dire avant la période d'occupation à laquelle il se rapporte, et doit impérativement être réglé au plus tard le cinq (5) de chaque mois en cours. Le paiement effectué après cette date, quel qu'en soit le motif, expose le Preneur à la pénalité prévue à l'alinéa suivant.

Passé le délai du 5 du mois, une pénalité de retard de dix pour cent (10 %) du montant du loyer mensuel s'applique de plein droit, sans qu'une mise en demeure soit nécessaire pour la faire courir. Cette pénalité est due de manière obligatoire et cumulative avec le loyer principal ; elle ne peut faire l'objet d'aucune remise, réduction ou renonciation, et son paiement conditionne la régularisation de la situation locative du Preneur.


ARTICLE 5 : DÉPÔT DE GARANTIE (CAUTION) ET AVANCE SUR LOYER

À la signature du présent contrat, le Preneur verse au Bailleur, à titre de dépôt de garantie (caution), une somme équivalente à deux (2) mois de loyer, soit : ${numberToWords(cautionAmount)}.

Le Preneur verse en outre, à la signature du contrat et concomitamment à la caution, une avance sur loyer équivalente à deux (2) mois de loyer, soit : ${numberToWords(advanceAmount)}. Le montant total exigible à la signature s'élève ainsi à quatre (4) mois de loyer (deux mois de caution et deux mois d'avance).

Cette avance sur loyer est distincte de la caution : elle est imputée par anticipation sur les loyers dus au titre des deux premiers mois d'occupation et se trouve donc consommée au fur et à mesure de l'écoulement de ces deux mois. À l'expiration de la période couverte par l'avance, le loyer redevient exigible mensuellement dans les conditions de l'article 4.

La caution, elle, n'est pas consommable en cours de bail : elle ne peut en aucun cas être utilisée par le Preneur, de sa propre initiative, pour s'acquitter d'un ou plusieurs mois de loyer, y compris le dernier mois d'occupation. Elle a pour unique vocation de garantir la bonne exécution des obligations locatives et la remise en état des lieux.

Si, au terme du bail, le Preneur a intégralement exécuté les réparations et travaux de remise en état mis à sa charge et que l'état des lieux de sortie ne révèle aucune dégradation imputable au Preneur, la caution lui est restituée en totalité, déduction faite, le cas échéant, des sommes légitimement dues au Bailleur (loyers, charges ou pénalités impayés), selon les délais suivants :
• lorsque le déménagement a été régulièrement signalé au Bailleur dans le respect du préavis prévu à l'article 9, la caution est restituée dans un délai d'une (1) à deux (2) semaines maximum suivant la restitution des clés ;
• lorsque le déménagement intervient de manière imprévue, c'est-à-dire sans respect du préavis contractuel, la caution est restituée dans un délai d'un (1) à deux (2) mois maximum suivant la restitution des clés.


ARTICLE 6 : FRAIS DE PRESTATION DE SERVICES DE L'AGENCE

En contrepartie des prestations de services rendues par l'agence SIGB dans le cadre de la mise en location du local (recherche, mise en relation, rédaction du contrat et suivi du dossier locatif), le Preneur verse à l'agence des frais de prestation de services équivalents à un (1) mois de loyer. Ces frais sont exigibles à la signature du présent contrat, en sus de la caution et de l'avance sur loyer prévues à l'article 5, et ne sont pas remboursables.


ARTICLE 7 : OBLIGATIONS DU PRENEUR

En occupant le local, le Preneur s'engage naturellement à en prendre soin et à respecter les règles suivantes :
• Payer le loyer et les charges aux échéances convenues à l'article 4 ;
• User paisiblement des lieux loués, suivant la destination prévue au contrat ;
• Entretenir le local en bon état et y effectuer les réparations locatives courantes ;
• En cas de dégâts causés au local, à ses équipements ou à ses accessoires (autres que l'usure normale résultant d'un usage raisonnable), procéder à leur réparation intégrale et à ses frais exclusifs, dans un délai raisonnable et sur diligence du Bailleur ;
• Ne procéder à aucune modification, transformation ou construction dans le local sans l'accord écrit préalable du Bailleur ;
• Ne pas sous-louer ni céder son droit au bail, en tout ou partie, sans l'accord écrit préalable du Bailleur ;
• Souscrire, s'il y a lieu, une assurance couvrant les risques locatifs (incendie, dégâts des eaux, responsabilité civile) ;
• Permettre l'accès au local au Bailleur ou à son représentant, sur rendez-vous raisonnable, aux fins de visite, contrôle ou réalisation de travaux.


ARTICLE 8 : OBLIGATIONS DU BAILLEUR

De son côté, le Bailleur s'engage à offrir au Preneur un cadre d'occupation serein, notamment en veillant à :
• Délivrer le local en bon état d'usage et de réparation, ainsi que les équipements mentionnés à l'état des lieux d'entrée ;
• Assurer au Preneur une jouissance paisible des lieux loués pendant toute la durée du bail ;
• Prendre en charge les grosses réparations et celles rendues nécessaires par la vétusté ou la force majeure, sauf dégradations imputables au Preneur.


ARTICLE 9 : PRÉAVIS DE DÉPART (CONGÉ)

Toute partie souhaitant mettre fin au présent contrat doit notifier son intention à l'autre partie par écrit (lettre recommandée avec accusé de réception, exploit d'huissier, ou tout autre moyen laissant trace écrite et date certaine), moyennant un préavis de :
• Trois (3) mois, lorsque le local est à usage de magasin ou de bureau ;
• Deux (2) mois, lorsque le local est à usage d'habitation.

Le délai de préavis court à compter de la date de réception effective de la notification par son destinataire. À défaut de respect de ce préavis, la partie défaillante reste redevable du loyer correspondant à la période de préavis non respectée.


ARTICLE 10 : RÉSILIATION POUR DÉFAUT DE PAIEMENT DU LOYER

À défaut de paiement du loyer, en tout ou partie, pendant une durée de deux (2) mois consécutifs, et après mise en demeure de payer restée infructueuse pendant un délai de huit (8) jours, le présent contrat sera considéré comme résilié de plein droit. Le Preneur sera alors tenu de libérer immédiatement les lieux et de restituer les clés au Bailleur, sans préjudice du paiement des loyers, charges et pénalités restant dus.

Si le Preneur n'a pas volontairement libéré les lieux dans les conditions ci-dessus, le Bailleur fera constater la résiliation et procédera à la reprise du local dans le respect strict de la procédure légale d'expulsion en vigueur en Côte d'Ivoire (mise en demeure, constat d'huissier, saisine du juge compétent), à l'exclusion de toute voie de fait.


ARTICLE 11 : RÉSILIATION EN CAS DE LITIGE ENTRE LES PARTIES

En cas de litige, de mésentente grave ou de manquement du Preneur à l'une quelconque de ses obligations contractuelles compromettant la poursuite normale de la relation locative, le Bailleur se réserve le droit de mettre fin au présent contrat, moyennant un préavis de deux (2) mois notifié par écrit au Preneur (lettre recommandée avec accusé de réception, exploit d'huissier, ou tout autre moyen laissant trace écrite et date certaine).

À l'expiration de ce délai de deux (2) mois, le Preneur est tenu de libérer le local, c'est-à-dire de quitter le bien qu'il occupe et d'en restituer les clés au Bailleur, sans préjudice du règlement de toute somme restant due au titre des loyers, charges ou pénalités.


ARTICLE 12 : IMPAYÉS PROLONGÉS, INJOIGNABILITÉ OU ABANDON DES LIEUX

Lorsque le loyer demeure impayé pendant une durée de deux (2) mois et que le Preneur devient injoignable (absence de réponse aux convocations, disparition, fuite constatée), le Bailleur fera dresser, par voie d'huissier de justice, un procès-verbal de constat de la situation (impayés, injoignabilité, éventuel abandon du local). Sur la base de ce constat, le Bailleur saisira, si nécessaire, la juridiction compétente aux fins d'obtenir l'autorisation de reprendre possession du local et de faire procéder, le cas échéant, à l'ouverture des lieux par un officier ministériel habilité.

Conformément à la loi, le Bailleur ne peut se faire justice à lui-même : toute reprise de possession du local, y compris l'ouverture forcée d'un accès, s'effectue exclusivement par l'entremise d'un huissier de justice ou d'un officier ministériel habilité, muni au besoin d'une décision de justice. Le Bailleur s'interdit toute intervention personnelle par la force sur le local en dehors de ce cadre légal.


ARTICLE 13 : ÉTAT DES LIEUX

Un état des lieux contradictoire est établi entre les parties, ou leurs mandataires, à l'entrée dans les lieux et lors de la restitution du local en fin de bail. Ces états des lieux, signés des deux parties, sont annexés au présent contrat et en font partie intégrante.


ARTICLE 14 : DÉLAI DE SIGNALEMENT DES ANOMALIES APRÈS EMMÉNAGEMENT

À compter de son entrée dans les lieux, le Preneur dispose d'un délai d'une (1) semaine pour signaler par écrit au Bailleur toute anomalie, défectuosité ou dégradation existante non mentionnée à l'état des lieux d'entrée. Pendant ce délai d'une semaine, les réparations relatives aux anomalies ainsi signalées sont prises en charge par le Bailleur.

Passé ce délai d'une semaine, toute réparation, quelle qu'en soit la nature, est à la charge exclusive du Preneur, sous réserve des réparations relevant du Bailleur en application de l'article 15 ci-après.


ARTICLE 15 : REMISE EN ÉTAT DES LIEUX EN FIN DE BAIL

En cas de déménagement ou de résiliation du bail, le Preneur est tenu de remettre le local (habitation ou magasin) dans son état initial tel que constaté à l'état des lieux d'entrée, déduction faite de la vétusté normale. Tous travaux, réparations ou remises en état rendus nécessaires par le fait du Preneur sont exécutés à ses frais exclusifs, avant la restitution des clés.

Le Preneur est tenu de faire refaire l'intégralité de la peinture du local avant son départ, c'est-à-dire du plafond jusqu'au portail, grilles comprises.

Même lorsque le Preneur conserve ou restitue les clés initialement remises, l'ensemble des clés et serrures du local doit être remplacé à ses frais avant son départ.

Sont exclusivement à la charge du Bailleur les réparations rendues nécessaires par des dégâts d'origine naturelle ou structurelle non imputables au Preneur, notamment : effondrement de murs, toiture laissant infiltrer l'eau, dégâts causés par des termites ayant détérioré des portes ou des placards, ou plafond endommagé par vétusté.


ARTICLE 16 : EAU ET ÉLECTRICITÉ (SODECI ET CIE)

Le Bailleur n'intervient pas dans les litiges ou incidents relevant exclusivement de la SODECI ou de la CIE, ces sociétés étant seules compétentes pour le règlement des problèmes liés à leurs services respectifs (facturation, coupures, pannes techniques et assimilés).

Par exception, le Bailleur intervient dans les cas suivants :
• concernant la CIE, en cas de branchement pris à crédit ;
• concernant la SODECI, en cas de facture d'eau impayée laissée par un précédent locataire.

Une caution SODECI de quinze mille (15 000) francs CFA est exigible auprès du Preneur en cas de déménagement sans règlement préalable de la facture d'eau en cours.


ARTICLE 17 : CHARGES ET TAXES

Sauf convention contraire expresse, les charges locatives (eau, électricité, éclairage des parties communes, entretien courant) sont à la charge du Preneur ; les impôts fonciers et taxes assimilées demeurent à la charge du Bailleur.


ARTICLE 18 : RÈGLEMENT DES LITIGES

Tout différend né de l'interprétation ou de l'exécution du présent contrat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.


ARTICLE 19 : DISPOSITIONS FINALES

Le présent contrat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.


Fait à Agboville, le ${formatDate(new Date())}, en deux (2) exemplaires originaux.

LE BAILLEUR
SIGB, représentée par M. ${AGENCY.director}
« Lu et approuvé, bon pour accord »
Signature : _________________


LE PRENEUR
Nom, prénoms : ${tenantName}
« Lu et approuvé, bon pour accord »
Signature : _________________`;
}

// ============================================================
// 6. TEMPLATE : VENTE (14 articles)
// ============================================================
export function getVenteTemplate(data) {
  const {
    owner,
    property,
    startDate,
    salePrice
  } = data;

  const ownerName = getFullName(owner);
  const ownerBirthDate = val(owner?.birth_date ? formatDate(owner.birth_date) : null);
  const ownerBirthPlace = val(owner?.birth_place);
  const ownerNationality = val(owner?.nationality);
  const ownerProfession = val(owner?.profession);
  const ownerIdNumber = getIdNumber(owner);
  const ownerAddress = getAddress(owner);
  const ownerPhone = val(owner?.phone);
  const ownerEmail = val(owner?.email);
  const propertyAddress = val(property?.address);
  const propertyType = val(property?.property_type);
  const propertyRef = val(property?.reference);
  const propertySurface = val(property?.surface);
  const propertyCadastral = val(property?.cadastral_number || property?.ilot || property?.lot);
  const startDateFormatted = formatDate(startDate);
  const salePriceFormatted = numberToWords(salePrice);

  return `MANDAT DE VENTE IMMOBILIÈRE
(Mandat conforme aux dispositions du Code civil relatives au contrat de mandat, à la loi n° 75-352 du 23 mai 1975 relative aux agents d'affaires et à son décret d'application n° 79-781 du 2 octobre 1979, applicables en République de Côte d'Ivoire)

Le présent mandat est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.

Entre les soussignés :

La société SIGB (Société Immobilière et de Gestion de Biens), SARL immatriculée au Registre du Commerce et du Crédit Mobilier sous le n° ${AGENCY.rccm}, ayant son siège social à ${AGENCY.address}, représentée aux présentes par son Directeur Général, Monsieur ${AGENCY.director}, dûment habilité aux fins des présentes.

Ci-après dénommée « le Mandataire » ou « SIGB », d'une part,

Et

LE MANDANT :
Nom et prénoms ou dénomination sociale : ${ownerName}
Né(e) le : ${ownerBirthDate}
à : ${ownerBirthPlace}
Nationalité : ${ownerNationality}
Profession : ${ownerProfession}
Titulaire de la CNI / Passeport / RCCM n° : ${ownerIdNumber}
Domicilié(e) ou siège social à : ${ownerAddress}
Téléphone : ${ownerPhone}
Email : ${ownerEmail}

Ci-après dénommé(e) « le Mandant » ou « le Propriétaire », d'autre part,

Il a été convenu et arrêté ce qui suit :


ARTICLE 1 : OBJET DU MANDAT

Le Mandant confie à SIGB, qui l'accepte, un mandat de recherche d'acquéreur en vue de la vente du bien immobilier ci-après désigné, selon le type de mandat suivant (cocher la case correspondante) :
☐ Mandat simple (non exclusif)
☐ Mandat exclusif

Le type de mandat retenu conditionne les obligations respectives des parties telles que précisées aux articles ci-après, notamment en matière d'exclusivité et d'indemnisation.


ARTICLE 2 : DÉSIGNATION DU BIEN

Bien concerné : ${propertyRef}
Adresse du bien : ${propertyAddress}
Nature (villa, terrain, appartement, immeuble, magasin...) : ${propertyType}
Superficie : ${propertySurface}
Références foncières (titre foncier, ACD, lettre d'attribution...) : ${propertyCadastral}

Le Mandant déclare et garantir être seul propriétaire du bien désigné ci-dessus et disposer du plein pouvoir d'en disposer, sous réserve des inscriptions ou servitudes déclarées ci-dessous.

Servitudes, hypothèques ou litiges éventuels déclarés : _________________


ARTICLE 3 : PRIX DE VENTE

Le bien est mis en vente au prix de ${salePriceFormatted}, fixé par le Mandant. SIGB ne peut conclure une vente à un prix inférieur sans l'accord écrit préalable du Mandant, sauf marge de négociation expressément consentie ci-dessous.

Marge de négociation éventuellement consentie : _________________ francs CFA.


ARTICLE 4 : DURÉE DU MANDAT

Conformément aux exigences légales relatives à la limitation dans le temps du mandat de vente immobilière, le présent mandat est consenti pour une durée de _________________ mois à compter de sa signature. Il peut être renouvelé par accord exprès et écrit des deux parties.


ARTICLE 5 : EXCLUSIVITÉ

Si le mandat est exclusif (case cochée à l'article 1), le Mandant s'interdit, pendant toute la durée du mandat, de confier la vente du bien à un autre professionnel ou de le vendre par ses propres moyens sans le concours de SIGB. Tout manquement à cette exclusivité expose le Mandant au paiement, à titre d'indemnité compensatrice, d'une somme égale au montant de la commission prévue à l'article 7.

Si le mandat est simple, le Mandant conserve la faculté de vendre le bien par ses propres moyens ou de confier sa vente à d'autres professionnels, sous réserve d'en informer SIGB conformément à l'article 9.


ARTICLE 6 : OBLIGATIONS DE SIGB (MANDATAIRE)

Dans le cadre de sa mission, SIGB s'engage à :
• Rechercher activement un acquéreur par tout moyen utile (publicité, visites, mise en relation, réseau professionnel) ;
• Tenir le Mandant régulièrement informé des démarches entreprises et de leur évolution ;
• Transmettre au Mandant, dans les meilleurs délais, toute offre d'achat reçue, sans en apprécier seule l'opportunité ;
• Vérifier, dans la mesure du possible, le sérieux des acquéreurs potentiels présentés ;
• Ne recevoir aucun fonds pour le compte du Mandant en dehors d'un mandat exprès d'encaissement distinct du présent contrat.


ARTICLE 7 : COMMISSION DE SIGB

En rémunération de sa mission, SIGB perçoit, lorsque la vente est effectivement conclue par son entremise, des honoraires fixés à : _________________ % du prix de vente définitivement arrêté, à la charge de :
☐ le Mandant (Vendeur)
☐ l'Acquéreur
☐ partagée entre les deux parties

Ces honoraires sont exigibles à la signature de l'acte authentique de vente devant notaire. Aucune commission n'est due si aucune vente n'est conclue pendant la durée du mandat. Toutefois, si une vente est conclue dans un délai de _________________ mois suivant l'expiration ou la révocation du mandat, avec un acquéreur présenté par SIGB pendant sa durée, la commission reste due à SIGB.


ARTICLE 8 : OBLIGATIONS DU MANDANT

Le Mandant s'engage à :
• Garantir être propriétaire du bien et disposer du droit d'en disposer librement ;
• Remettre à SIGB l'ensemble des documents nécessaires à la vente (titre de propriété, plans, autorisations, etc.) ;
• Signaler à SIGB tout élément substantiel relatif au bien (vice, litige, servitude, procédure en cours) ;
• Informer SIGB, dans les meilleurs délais, de toute vente conclue par ses propres moyens ou par l'intermédiaire d'un tiers pendant la durée du mandat.


ARTICLE 9 : ACTE DE VENTE

La vente définitive est constatée par acte authentique dressé par un notaire au choix du Mandant. SIGB n'intervient pas dans la rédaction de cet acte, cette mission relevant exclusivement du notaire instrumentaire.


ARTICLE 10 : RÉVOCATION DU MANDAT

Le Mandant peut révoquer le présent mandat à tout moment, moyennant un préavis de trente (30) jours notifié par écrit à SIGB. Toutefois, si un acquéreur a déjà été présenté par SIGB au moment de la révocation et qu'une vente est conclue avec cet acquéreur dans les conditions de l'article 7, la commission reste due à SIGB.


ARTICLE 11 : RESPONSABILITÉ

SIGB est tenue à une obligation de moyens dans la recherche d'un acquéreur. Sa responsabilité ne saurait être engagée au titre de la validité des titres de propriété du bien, de la solvabilité de l'acquéreur ou de la régularité de l'acte de vente, ces aspects relevant respectivement du Mandant, de l'acquéreur et du notaire instrumentaire.


ARTICLE 12 : CONFIDENTIALITÉ

Les informations échangées dans le cadre du présent mandat sont traitées confidentiellement par les parties et ne sont communiquées qu'aux personnes strictement nécessaires à la réalisation de la vente.


ARTICLE 13 : RÈGLEMENT DES LITIGES

Tout différend né de l'interprétation ou de l'exécution du présent mandat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.


ARTICLE 14 : DISPOSITIONS FINALES

Le présent mandat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.


Fait à Agboville, le ${startDateFormatted}, en deux (2) exemplaires originaux.

LE MANDATAIRE
SIGB, représentée par M. ${AGENCY.director}
« Lu et approuvé, bon pour accord »
Signature : _________________


LE MANDANT
Nom, prénoms : ${ownerName}
« Lu et approuvé, bon pour accord »
Signature : _________________`;
}

// ============================================================
// 7. TEMPLATE : CONSTRUCTION (15 articles)
// ============================================================
export function getConstructionTemplate(data) {
  const {
    client,
    property,
    startDate,
    totalAmount
  } = data;

  const clientName = getFullName(client);
  const clientBirthDate = val(client?.birth_date ? formatDate(client.birth_date) : null);
  const clientBirthPlace = val(client?.birth_place);
  const clientNationality = val(client?.nationality);
  const clientIdNumber = getIdNumber(client);
  const clientAddress = getAddress(client);
  const clientPhone = val(client?.phone);
  const clientEmail = val(client?.email);
  const propertyAddress = val(property?.address);
  const propertyType = val(property?.property_type);
  const propertyRef = val(property?.reference);
  const propertySurface = val(property?.surface);
  const propertyCadastral = val(property?.cadastral_number || property?.ilot || property?.lot);
  const startDateFormatted = formatDate(startDate);
  const totalFormatted = numberToWords(totalAmount);

  return `CONTRAT DE MAÎTRISE D'ŒUVRE ET DE SUIVI DE CHANTIER
(Contrat conforme aux dispositions du Code civil relatives au contrat d'entreprise et de mandat, à la loi n° 2019-576 du 26 juin 2019 instituant le Code de la Construction et de l'Habitat, et à la réglementation applicable en matière de responsabilité décennale des constructeurs en République de Côte d'Ivoire)

Le présent contrat est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.

Entre les soussignés :

La société SIGB (Société Immobilière et de Gestion de Biens), SARL immatriculée au Registre du Commerce et du Crédit Mobilier sous le n° ${AGENCY.rccm}, ayant son siège social à ${AGENCY.address}, représentée aux présentes par son Directeur Général, Monsieur ${AGENCY.director}, dûment habilité aux fins des présentes.

Ci-après dénommée « SIGB » ou « le Maître d'œuvre », d'une part,

Et

LE MAÎTRE D'OUVRAGE :
Nom et prénoms ou dénomination sociale : ${clientName}
Né(e) le : ${clientBirthDate}
à : ${clientBirthPlace}
Nationalité : ${clientNationality}
RCCM / CNI n° : ${clientIdNumber}
Domicilié(e) ou siège social à : ${clientAddress}
Téléphone : ${clientPhone}
Email : ${clientEmail}

Ci-après dénommé(e) « le Maître d'ouvrage », d'autre part,

Il a été convenu et arrêté ce qui suit :


ARTICLE 1 : OBJET DU CONTRAT

SIGB est chargée d'assurer, pour le compte du Maître d'ouvrage, la prestation suivante (cocher la case correspondante) :
☐ Construction complète (maîtrise d'œuvre intégrale, incluant la sélection et la coordination des entreprises)
☐ Suivi et supervision de chantier uniquement (contrôle des travaux réalisés par des entreprises choisies par le Maître d'ouvrage)


ARTICLE 2 : DÉSIGNATION DU PROJET

Bien concerné : ${propertyRef}
Adresse ou localisation du terrain : ${propertyAddress}
Nature du projet (villa, immeuble, magasin, etc.) : ${propertyType}
Superficie du terrain : ${propertySurface}
Référence foncière : ${propertyCadastral}
Permis de construire n° : _________________
Date de délivrance : _________________

Si le permis de construire n'est pas encore délivré à la signature du présent contrat, son obtention incombe au Maître d'ouvrage, sauf si cette prestation est confiée à SIGB moyennant des honoraires complémentaires convenus entre les parties.


ARTICLE 3 : MISSION DE SIGB

Selon l'option retenue à l'article 1, la mission de SIGB comprend notamment :
• L'assistance au choix des entreprises et artisans intervenant sur le chantier ;
• Le contrôle de la conformité des travaux réalisés aux plans, devis et normes en vigueur ;
• Le suivi de l'avancement du chantier et l'établissement de rapports périodiques ;
• Le contrôle du respect des délais et du budget prévisionnel ;
• La coordination des différents corps de métier intervenant sur le chantier ;
• L'assistance aux opérations de réception des travaux.


ARTICLE 4 : DOCUMENTS ET PLANS

Le Maître d'ouvrage fournit ou fait établir les plans architecturaux, le permis de construire et tout autre document technique nécessaire à l'exécution des travaux, sauf si l'établissement de ces documents est confié à SIGB moyennant des honoraires complémentaires.


ARTICLE 5 : DURÉE DU CONTRAT

La durée prévisionnelle des travaux est fixée à : _________________
mois, à compter du : ${startDateFormatted}

Ce délai peut être prorogé en cas de force majeure, d'intempéries exceptionnelles, ou de retard non imputable à SIGB (retard de livraison de matériaux, fait du Maître d'ouvrage, décision administrative, etc.).


ARTICLE 6 : BUDGET DES TRAVAUX

Le budget prévisionnel des travaux est fixé à ${totalFormatted}. Tout dépassement de ce budget doit faire l'objet d'un accord écrit préalable du Maître d'ouvrage, sur présentation d'un devis complémentaire motivé par SIGB.


ARTICLE 7 : RÉMUNÉRATION DE SIGB

Les honoraires de SIGB au titre du présent contrat sont fixés à _________________ % du montant total des travaux, ou forfaitairement à _________________ francs CFA, payables selon l'échéancier suivant :
• Avance à la signature : _________________ % ;
• À mi-parcours des travaux : _________________ % ;
• À la réception des travaux : _________________ %.


ARTICLE 8 : OBLIGATIONS DE SIGB

SIGB s'engage à :
• Assurer un suivi régulier du chantier et transmettre au Maître d'ouvrage des rapports périodiques (avancement, photos, dépenses engagées) ;
• Veiller au respect des normes de construction en vigueur en Côte d'Ivoire ;
• Alerter sans délai le Maître d'ouvrage de tout incident, malfaçon ou dépassement de budget constaté ;
• Assister aux opérations de réception des travaux et à la levée des réserves éventuelles.


ARTICLE 9 : OBLIGATIONS DU MAÎTRE D'OUVRAGE

Le Maître d'ouvrage s'engage à :
• Assurer le financement des travaux selon l'échéancier convenu à l'article 7 ;
• Fournir dans les délais utiles les autorisations administratives nécessaires à l'exécution des travaux ;
• Se prononcer dans un délai raisonnable sur toute demande de validation ou de modification soumise par SIGB ;
• Décider en dernier ressort de toute modification substantielle du projet initial.


ARTICLE 10 : RÉCEPTION DES TRAVAUX

Une réception provisoire des travaux est organisée contradictoirement entre les parties à l'achèvement du chantier. Les réserves éventuellement formulées doivent être levées dans un délai de _________________ mois, à l'issue duquel une réception définitive est prononcée. La date de réception définitive fait courir le délai des garanties légales prévues à l'article 11.


ARTICLE 11 : GARANTIES LÉGALES DE CONSTRUCTION

Conformément aux dispositions applicables en République de Côte d'Ivoire en matière de responsabilité des constructeurs, les entreprises intervenant sur le chantier demeurent tenues, à compter de la réception des travaux, de la garantie de parfait achèvement (un an), de la garantie de bon fonctionnement (deux ans) et de la garantie décennale (dix ans) pour les désordres compromettant la solidité de l'ouvrage ou le rendant impropre à sa destination.

SIGB veille à ce que les entreprises retenues justifient d'une assurance de responsabilité civile décennale et, le cas échéant, d'une assurance tous risques chantier, conformément à la réglementation en vigueur.


ARTICLE 12 : RESPONSABILITÉ DE SIGB

SIGB est tenue à une obligation de moyens dans l'exécution de sa mission de suivi et de supervision. Sa responsabilité ne saurait être engagée pour les malfaçons ou désordres imputables exclusivement aux entreprises exécutantes, sous réserve d'un manquement démontré de SIGB à son devoir de contrôle et d'alerte.


ARTICLE 13 : RÉSILIATION

Chaque partie peut résilier le présent contrat en cas de manquement grave de l'autre partie à ses obligations, après mise en demeure restée infructueuse pendant quinze (15) jours. En cas de résiliation, les honoraires dus au titre des prestations déjà exécutées par SIGB restent acquis à cette dernière.


ARTICLE 14 : RÈGLEMENT DES LITIGES

Tout différend né de l'interprétation ou de l'exécution du présent contrat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.


ARTICLE 15 : DISPOSITIONS FINALES

Le présent contrat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.


Fait à Agboville, le ${startDateFormatted}, en deux (2) exemplaires originaux.

SIGB (MAÎTRE D'ŒUVRE)
SIGB, représentée par M. ${AGENCY.director}
« Lu et approuvé, bon pour accord »
Signature : _________________


LE MAÎTRE D'OUVRAGE
Nom, prénoms / dénomination : ${clientName}
« Lu et approuvé, bon pour accord »
Signature : _________________`;
}

// ============================================================
// 8. TEMPLATE : APPORT D'AFFAIRES (12 articles)
// ============================================================
export function getApportAffairesTemplate(data) {
  const {
    client,
    startDate,
    commissionAmount
  } = data;

  const clientName = getFullName(client);
  const clientBirthDate = val(client?.birth_date ? formatDate(client.birth_date) : null);
  const clientBirthPlace = val(client?.birth_place);
  const clientNationality = val(client?.nationality);
  const clientProfession = val(client?.profession);
  const clientIdNumber = getIdNumber(client);
  const clientAddress = getAddress(client);
  const clientPhone = val(client?.phone);
  const clientEmail = val(client?.email);
  const startDateFormatted = formatDate(startDate);

  return `CONTRAT D'APPORT D'AFFAIRES
(Convention fondée sur la liberté contractuelle consacrée par le Code civil, distincte des contrats d'intermédiaires de commerce régis par l'Acte uniforme OHADA relatif au Droit Commercial Général, et exclusive de tout lien de subordination au sens du droit du travail en République de Côte d'Ivoire)

Le présent contrat est conclu librement entre les parties ci-après désignées, qui s'accordent sur l'ensemble des clauses et conditions énoncées dans les pages suivantes.

Entre les soussignés :

La société SIGB (Société Immobilière et de Gestion de Biens), SARL immatriculée au Registre du Commerce et du Crédit Mobilier sous le n° ${AGENCY.rccm}, ayant son siège social à ${AGENCY.address}, représentée aux présentes par son Directeur Général, Monsieur ${AGENCY.director}, dûment habilité aux fins des présentes.

Ci-après dénommée « SIGB », d'une part,

Et

L'APPORTEUR D'AFFAIRES :
Nom et prénoms ou dénomination sociale : ${clientName}
Né(e) le : ${clientBirthDate}
à : ${clientBirthPlace}
Nationalité : ${clientNationality}
Profession : ${clientProfession}
CNI / RCCM n° : ${clientIdNumber}
Domicilié(e) ou siège social à : ${clientAddress}
Téléphone : ${clientPhone}
Email : ${clientEmail}

Ci-après dénommé(e) « l'Apporteur d'affaires » ou « l'Apporteur », d'autre part,

Il a été convenu et arrêté ce qui suit :


ARTICLE 1 : OBJET DU CONTRAT

L'Apporteur s'engage à mettre en relation SIGB avec des personnes physiques ou morales susceptibles de conclure avec elle des opérations relevant de son activité (vente, location, gestion immobilière, construction ou suivi de chantier), en contrepartie d'une commission d'apport d'affaires dans les conditions fixées par le présent contrat, selon le type d'apport suivant (cocher la case correspondante) :
☐ Apport non exclusif
☐ Apport exclusif


ARTICLE 2 : NATURE DE LA RELATION

L'Apporteur agit en toute indépendance et sans lien de subordination avec SIGB. Il n'est ni salarié, ni mandataire habilité à engager SIGB, ni représentant autorisé à signer un quelconque contrat au nom et pour le compte de SIGB. Son rôle se limite strictement à la mise en relation entre SIGB et les prospects qu'il présente.


ARTICLE 3 : MODALITÉS DE L'APPORT D'AFFAIRES

L'Apporteur informe SIGB de toute opportunité identifiée au moyen d'une fiche d'apport écrite précisant l'identité du prospect, la nature de l'opération envisagée et la date du premier contact. Seules les opportunités ayant fait l'objet d'une fiche d'apport validée par SIGB ouvrent droit à la commission prévue à l'article 5.


ARTICLE 4 : EXCLUSIVITÉ TERRITORIALE OU SECTORIELLE

Si l'apport est exclusif (case cochée à l'article 1), cette exclusivité est limitée au périmètre suivant :

Secteur géographique ou type d'opérations concernées : _________________


ARTICLE 5 : COMMISSION D'APPORT D'AFFAIRES

SIGB verse à l'Apporteur une commission égale à _________________ % du montant hors taxes effectivement encaissé par SIGB au titre de l'opération conclue grâce à son apport, dans un délai de _________________ jours suivant l'encaissement effectif des sommes dues par le prospect apporté.

Aucune commission n'est due si l'opération n'aboutit pas ou si les sommes dues par le prospect ne sont pas intégralement recouvrées par SIGB.


ARTICLE 6 : OBLIGATIONS DE L'APPORTEUR

L'Apporteur s'engage à :
• Agir de bonne foi et ne fournir que des informations exactes sur les prospects présentés ;
• Ne procéder à aucune démarche trompeuse, ni formuler de promesse au nom de SIGB ;
• Respecter la confidentialité des informations commerciales de SIGB ;
• Ne pas se prévaloir d'un titre ou d'une qualité (agent, représentant, salarié) qu'il ne détient pas.


ARTICLE 7 : OBLIGATIONS DE SIGB

SIGB s'engage à :
• Informer l'Apporteur, dans un délai raisonnable, de la suite réservée à chaque opportunité présentée ;
• Verser la commission due dans les conditions et délais prévus à l'article 5 ;
• Ne pas contourner l'Apporteur en traitant directement, sans compensation, une opportunité qu'il a régulièrement présentée.


ARTICLE 8 : CONFIDENTIALITÉ

Chaque partie s'engage à garder confidentielles les informations échangées dans le cadre de l'exécution du présent contrat, pendant toute sa durée et pendant deux (2) années après son terme.


ARTICLE 9 : DURÉE ET RÉSILIATION

Le présent contrat est conclu pour une durée de _________________, renouvelable par tacite reconduction, sauf dénonciation par l'une des parties moyennant un préavis de _________________ jours notifié par écrit. La résiliation du contrat ne remet pas en cause les commissions déjà dues au titre d'opérations conclues antérieurement à la date de résiliation.


ARTICLE 10 : ABSENCE DE REQUALIFICATION

Les parties conviennent expressément que le présent contrat ne saurait être requalifié en contrat de travail, de représentation commerciale ou d'agence commerciale, en l'absence de tout lien de subordination et de toute exclusivité imposée à l'Apporteur en dehors du périmètre défini à l'article 4.


ARTICLE 11 : RÈGLEMENT DES LITIGES

Tout différend né de l'interprétation ou de l'exécution du présent contrat sera, autant que possible, réglé à l'amiable entre les parties. À défaut d'accord amiable, le litige sera porté devant les juridictions compétentes de Côte d'Ivoire, le Tribunal du ressort d'Agboville étant seul compétent.


ARTICLE 12 : DISPOSITIONS FINALES

Le présent contrat est établi et signé en deux (2) exemplaires originaux, un pour chacune des parties, qui reconnaissent en avoir reçu chacune un exemplaire.


Fait à Agboville, le ${startDateFormatted}, en deux (2) exemplaires originaux.

SIGB
SIGB, représentée par M. ${AGENCY.director}
« Lu et approuvé, bon pour accord »
Signature : _________________


L'APPORTEUR D'AFFAIRES
Nom, prénoms / dénomination : ${clientName}
« Lu et approuvé, bon pour accord »
Signature : _________________`;
}

// ============================================================
// 9. MÉTHODES CRUD COMPLÈTES
// ============================================================

const contractTypes = new Set(['mandat_gestion', 'bail', 'vente', 'construction', 'apport_affaires']);
const contractStatuses = new Set(['draft', 'active', 'pending_signature', 'signed', 'expired', 'cancelled']);
const requiredContractFields = {
  mandat_gestion: ['property_id', 'owner_id', 'start_date'],
  bail: ['property_id', 'owner_id', 'tenant_id', 'start_date', 'end_date', 'total_amount'],
  vente: ['property_id', 'owner_id', 'client_id', 'start_date', 'total_amount'],
  construction: ['property_id', 'client_id', 'start_date', 'total_amount'],
  apport_affaires: ['client_id', 'start_date', 'total_amount', 'commission_amount']
};

function normalizeContractData(data) {
  return {
    contract_type: data.type || data.contract_type,
    status: data.status || 'draft',
    start_date: data.start_date || data.startDate,
    end_date: data.end_date || data.endDate || null,
    total_amount: data.total_amount ?? data.totalAmount,
    commission_amount: data.commission_amount ?? data.commissionAmount,
    agent_commission: data.agent_commission ?? data.agentCommission,
    property_id: data.property_id || data.propertyId || null,
    owner_id: data.owner_id || data.ownerId || null,
    tenant_id: data.tenant_id || data.tenantId || null,
    client_id: data.client_id || data.clientId || null,
    agent_id: data.agent_id || data.agentId || null,
    document_url: data.document_url || data.documentUrl || null
  };
}

async function validateContractData(data) {
  if (!contractTypes.has(data.contract_type)) {
    throw new Error('Type de contrat invalide');
  }
  if (!contractStatuses.has(data.status)) {
    throw new Error('Statut de contrat invalide');
  }

  const startDate = new Date(data.start_date);
  if (!data.start_date || Number.isNaN(startDate.getTime())) {
    throw new Error('Date de début invalide');
  }
  const endDate = data.end_date ? new Date(data.end_date) : null;
  if (data.end_date && Number.isNaN(endDate.getTime())) {
    throw new Error('Date de fin invalide');
  }
  if (endDate && endDate < startDate) {
    throw new Error('La date de fin doit être postérieure à la date de début');
  }

  for (const field of requiredContractFields[data.contract_type]) {
    if (data[field] === null || data[field] === undefined || data[field] === '' || (field === 'total_amount' && Number(data[field]) <= 0)) {
      throw new Error(`Champ obligatoire manquant : ${field}`);
    }
  }

  const [property, owner, tenant, client, agent] = await Promise.all([
    data.property_id ? prisma.properties.findUnique({ where: { id: data.property_id }, select: { id: true, owner_id: true } }) : null,
    data.owner_id ? prisma.owners.findUnique({ where: { id: data.owner_id }, select: { id: true } }) : null,
    data.tenant_id ? prisma.tenants.findUnique({ where: { id: data.tenant_id }, select: { id: true } }) : null,
    data.client_id ? prisma.clients.findUnique({ where: { id: data.client_id }, select: { id: true } }) : null,
    data.agent_id ? prisma.users.findUnique({ where: { id: data.agent_id }, select: { id: true, role: true } }) : null
  ]);

  if (data.property_id && !property) throw new Error('Bien introuvable');
  if (data.owner_id && !owner) throw new Error('Propriétaire introuvable');
  if (data.tenant_id && !tenant) throw new Error('Locataire introuvable');
  if (data.client_id && !client) throw new Error('Client introuvable');
  if (data.agent_id && !agent) throw new Error('Agent introuvable');
  if (property?.owner_id && data.owner_id && property.owner_id !== data.owner_id) {
    throw new Error('Le propriétaire ne correspond pas au propriétaire du bien');
  }
  if (data.contract_type === 'bail' && data.status !== 'draft' && property?.id && property.owner_id !== data.owner_id) {
    throw new Error('Un bail actif doit correspondre au propriétaire du bien');
  }

  return { ...data, start_date: startDate, end_date: endDate };
}

export async function getAllContracts(filters = {}, page = 1, limit = 50) {
  const skip = (page - 1) * limit;
  const where = {};

  if (filters.status) where.status = filters.status;
  if (filters.contract_type) where.contract_type = filters.contract_type;
  if (filters.owner_id) where.owner_id = filters.owner_id;
  if (filters.tenant_id) where.tenant_id = filters.tenant_id;
  if (filters.client_id) where.client_id = filters.client_id;
  if (filters.agent_id) where.agent_id = filters.agent_id;
  if (filters.property_id) where.property_id = filters.property_id;

  if (filters.start_date_from) {
    where.start_date = { gte: new Date(filters.start_date_from) };
  }
  if (filters.start_date_to) {
    where.start_date = { ...where.start_date, lte: new Date(filters.start_date_to) };
  }
  if (filters.search) {
    where.OR = [
      { reference: { contains: filters.search, mode: 'insensitive' } },
      { owners: { first_name: { contains: filters.search, mode: 'insensitive' } } },
      { owners: { last_name: { contains: filters.search, mode: 'insensitive' } } },
      { tenants: { first_name: { contains: filters.search, mode: 'insensitive' } } },
      { tenants: { last_name: { contains: filters.search, mode: 'insensitive' } } }
    ];
  }

  const [contracts, total] = await Promise.all([
    prisma.contracts.findMany({
      where,
      skip,
      take: limit,
      orderBy: { created_at: 'desc' },
      include: {
        properties: { select: { id: true, reference: true, address: true, property_type: true, monthly_rent: true } },
        owners: { select: { id: true, first_name: true, last_name: true, phone: true, email: true } },
        tenants: { select: { id: true, first_name: true, last_name: true, phone: true, email: true } },
        clients: { select: { id: true, first_name: true, last_name: true, phone: true, email: true } },
        users_contracts_agent_idTousers: { select: { id: true, first_name: true, last_name: true, email: true, phone: true } }
      }
    }),
    prisma.contracts.count({ where })
  ]);

  return {
    data: contracts,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
}

export async function createContract(data) {
  const normalized = normalizeContractData(data);
  const validated = await validateContractData(normalized);
  const reference = await generateContractReference(validated.contract_type);

  const contractData = {
    reference,
    ...validated,
    total_amount: Number(validated.total_amount || 0),
    commission_amount: Number(validated.commission_amount || 0),
    agent_commission: Number(validated.agent_commission || 0),
    created_by: data.created_by || null
  };

  const contract = await prisma.contracts.create({
    data: contractData,
    include: {
      properties: true,
      owners: true,
      tenants: true,
      clients: true,
      users_contracts_agent_idTousers: true
    }
  });

  await triggerContractActions(contract);
  return contract;
}

export async function updateContract(id, data) {
  const existing = await prisma.contracts.findUnique({ where: { id } });
  if (!existing) throw new Error('Contrat non trouvé');

  const merged = normalizeContractData({ ...existing, ...data });
  const validated = await validateContractData(merged);
  const updateData = {
    ...validated,
    total_amount: Number(validated.total_amount || 0),
    commission_amount: Number(validated.commission_amount || 0),
    agent_commission: Number(validated.agent_commission || 0)
  };
  if (data.signed_at) updateData.signed_at = new Date(data.signed_at);

  const contract = await prisma.contracts.update({
    where: { id },
    data: updateData,
    include: {
      properties: true,
      owners: true,
      tenants: true,
      clients: true,
      users_contracts_agent_idTousers: true
    }
  });

  return contract;
}

export async function deleteContract(id) {
  const contract = await prisma.contracts.findUnique({ where: { id } });
  if (!contract) throw new Error('Contrat non trouvé');

  await prisma.documents.deleteMany({ where: { contract_id: id } });
  await prisma.contracts.delete({ where: { id } });

  return { success: true, message: 'Contrat supprimé avec succès' };
}

// ============================================================
// 10. STATISTIQUES
// ============================================================

export async function getContractStats() {
  const [total, byStatus, byType, activeContracts, totalAmount] = await Promise.all([
    prisma.contracts.count(),
    prisma.contracts.groupBy({ by: ['status'], _count: true }),
    prisma.contracts.groupBy({ by: ['contract_type'], _count: true }),
    prisma.contracts.count({ where: { status: { in: ['active', 'signed'] } } }),
    prisma.contracts.aggregate({
      _sum: { total_amount: true },
      where: { status: { in: ['active', 'signed'] } }
    })
  ]);

  return {
    total,
    active: activeContracts,
    byStatus: byStatus.map(item => ({ status: item.status, count: item._count })),
    byType: byType.map(item => ({ type: item.contract_type, count: item._count })),
    totalAmountEngaged: totalAmount._sum.total_amount || 0
  };
}

// ============================================================
// 11. FONCTION PRINCIPALE : GÉNÉRATION DU CONTRAT
// ============================================================

export async function generateContract(contractId) {
  const contract = await getContractWithRelations(contractId);

  const data = {
    contract,
    owner: contract.owners,
    tenant: contract.tenants,
    client: contract.clients,
    property: contract.properties,
    startDate: contract.start_date,
    endDate: contract.end_date,
    rentAmount: contract.properties?.monthly_rent || 0,
    salePrice: contract.total_amount || 0,
    commissionAmount: contract.commission_amount || 0,
    depositAmount: (contract.properties?.monthly_rent || 0) * 2,
    agencyFee: contract.commission_amount || 0,
    totalAmount: contract.total_amount || 0
  };

  let contractText;
  switch (contract.contract_type) {
    case 'mandat_gestion':
      contractText = getMandatGestionTemplate(data);
      break;
    case 'bail':
      contractText = getBailTemplate(data);
      break;
    case 'vente':
      contractText = getVenteTemplate(data);
      break;
    case 'apport_affaires':
      contractText = getApportAffairesTemplate(data);
      break;
    case 'construction':
      contractText = getConstructionTemplate(data);
      break;
    default:
      throw new Error(`Type de contrat non supporté : ${contract.contract_type}`);
  }

  return {
    contract,
    contractText,
    fileName: `contrat_${contract.reference}_${contract.contract_type}.pdf`
  };
}

// ============================================================
// 12. FONCTIONS UTILITAIRES
// ============================================================

async function generateContractReference(contractType) {
  const prefix = {
    mandat_gestion: 'MG',
    bail: 'BAIL',
    vente: 'VENTE',
    construction: 'CONST',
    apport_affaires: 'APPORT'
  }[contractType] || 'CTR';

  const year = new Date().getFullYear();
  const count = await prisma.contracts.count({
    where: {
      contract_type: contractType,
      created_at: {
        gte: new Date(year, 0, 1),
        lt: new Date(year + 1, 0, 1)
      }
    }
  });

  const number = String(count + 1).padStart(4, '0');
  return `${prefix}-${year}-${number}`;
}

async function triggerContractActions(contract) {
  switch (contract.contract_type) {
    case 'bail':
      await createRentSchedule(contract);
      await createRentReminders(contract);
      break;
    case 'mandat_gestion':
      await activatePropertyManagement(contract);
      break;
    case 'apport_affaires':
      await markPropertyAsApported(contract);
      break;
    default:
      break;
  }
}

async function createRentSchedule(contract) {
  const result = await generateRentSchedule(contract);
  console.log(`📅 Échéancier créé pour le bail ${contract.reference}: ${result.created} période(s)`);
  return result;
}

async function createRentReminders(contract) {
  console.log(`🔔 Les rappels J-5/J+1 seront traités automatiquement pour le bail ${contract.reference}`);
  return { automated: true };
}

async function activatePropertyManagement(contract) {
  if (contract.property_id) {
    await prisma.properties.update({
      where: { id: contract.property_id },
      data: { management_status: 'full_management' }
    });
  }
  console.log(`🏠 Suivi locatif activé pour le mandat ${contract.reference}`);
}

async function markPropertyAsApported(contract) {
  if (contract.property_id) {
    await prisma.properties.update({
      where: { id: contract.property_id },
      data: { management_status: 'apport_affaires' }
    });
  }
  console.log(`📌 Bien marqué comme "apporté" pour le contrat ${contract.reference}`);
}

// ============================================================
// 13. EXPORT PAR DÉFAUT
// ============================================================
export default {
  getAllContracts,
  createContract,
  updateContract,
  deleteContract,
  getContractWithRelations,
  generateContract,
  getContractStats,
  getMandatGestionTemplate,
  getBailTemplate,
  getVenteTemplate,
  getApportAffairesTemplate,
  getConstructionTemplate,
  generateContractReference,
  triggerContractActions,
  createRentSchedule,
  createRentReminders,
  activatePropertyManagement,
  markPropertyAsApported
};