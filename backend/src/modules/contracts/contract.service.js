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
  name: 'SIGB - Société Immobilière de Gestions de Biens',
  legalForm: 'Société à Responsabilité Limitée (SARL)',
  rccm: 'CI-AGB-01-2026-B1200003',
  taxId: '1234567890',
  address: 'Agboville, République de Côte d\'Ivoire',
  phone: '05 95 81 33 91 / 01 60 81 78 03',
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

function numberToWords(number) {
  if (!number) return '_________________';
  return `${Number(number).toLocaleString('fr-FR')} (_________________ Francs CFA)`;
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

// ============================================================
// 4. TEMPLATES DES CONTRATS
// ============================================================

// Template : MANDAT DE GESTION
export function getMandatGestionTemplate(data) {
  const {
    owner,
    property,
    startDate,
    endDate,
    rentAmount,
    commissionRate = 10
  } = data;

  const ownerName = getFullName(owner);
  const ownerAddress = getAddress(owner);
  const ownerIdNumber = getIdNumber(owner);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const propertyRef = property?.reference || '_________________';
  const rentAmountFormatted = numberToWords(rentAmount);
  const startDateFormatted = formatDate(startDate);
  const endDateFormatted = formatDate(endDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
Société à Responsabilité Limitée (SARL), Siège social : ${AGENCY.address}
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

MANDAT DE GESTION IMMOBILIÈRE
(Gestion locative d'immeuble à usage d'habitation)

ENTRE LES SOUSSIGNÉS

LE MANDANT (le Propriétaire) :
Nom et prénoms : ${ownerName}
Né(e) le / à : _________________
Pièce d'identité N° : ${ownerIdNumber}
Domicile / Adresse : ${ownerAddress}
Téléphone : ${owner?.phone || '_________________'}
Ci-après dénommé « le Mandant » ou « le Propriétaire », d'une part,

ET

LE MANDATAIRE (le Gestionnaire) :
La société ${AGENCY.name}, ${AGENCY.legalForm} de droit ivoirien,
Immatriculée au Registre du Commerce et du Crédit Mobilier sous le N° ${AGENCY.rccm},
Compte Contribuable N° ${AGENCY.taxId},
Ayant son siège social à ${AGENCY.address}, Contacts : ${AGENCY.phone},
Représentée aux fins des présentes par Monsieur ${AGENCY.director}, agissant en qualité de ${AGENCY.directorTitle}, disposant à cet effet de tous pouvoirs nécessaires en vertu de la loi et des statuts de la société,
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
— Références cadastrales (lot, îlot, lotissement, titre foncier) : _________________
— Consistance : ${property?.description || '_________________'}
— Référence interne : ${propertyRef}

Un état des lieux contradictoire et un inventaire descriptif du Bien seront établis avant toute mise en location et annexés au présent Mandat, dont ils font partie intégrante.

ARTICLE 3 : DURÉE DU MANDAT
Le présent Mandat est conclu pour une durée d'un (1) an, à compter du ${startDateFormatted}. Il se renouvelle ensuite par tacite reconduction, pour des périodes successives de même durée, sauf dénonciation par l'une des Parties notifiée à l'autre par écrit, dans les conditions de l'Article 17, au moins trente (30) jours avant chaque échéance.

ARTICLE 4 : ÉTENDUE DES POUVOIRS DU MANDATAIRE
Le présent Mandat est consenti à titre exclusif. Dans le cadre de sa mission, SIGB a qualité pour, au nom et pour le compte du Mandant : rechercher et sélectionner des candidats locataires, signer les contrats de bail et leurs avenants, délivrer quittances et reçus de loyer, recevoir les préavis et notifications adressés par le(s) locataire(s), engager les diligences de recouvrement amiable en cas d'impayé, et représenter le Mandant devant toute administration ou organisme utile à la gestion courante du Bien. Toute action en justice, toute transaction, toute résiliation anticipée du bail à l'initiative du bailleur ou toute cession du Bien demeure subordonnée à l'accord écrit et préalable du Mandant, sauf urgence dûment justifiée.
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
— Le reversement s'effectue par virement bancaire, accompagné d'un décompte détaillé (loyer encaissé, commission prélevée, dépenses de réparation le cas échéant).

5.3. Gestion des réparations et pannes
— SIGB assure le suivi et la coordination des réparations locatives courantes et des pannes signalées par le(s) locataire(s) ;
— Les réparations locatives (menues réparations et entretien courant, à la charge du locataire selon le Code civil et la loi n°2018-575) sont distinguées des grosses réparations (à la charge du Mandant en sa qualité de propriétaire) ;
— Pour toute dépense de réparation dépassant 100 000 F CFA, SIGB recueille l'accord préalable du Mandant, sauf urgence avérée menaçant l'intégrité du Bien ou la sécurité des occupants, auquel cas SIGB en informe le Mandant dans les meilleurs délais et lui en rend compte, justificatifs à l'appui.

ARTICLE 6 : GARANTIE DE PAIEMENT DU LOYER PENDANT L'OCCUPATION
6.1. Principe de la garantie. Tant qu'un locataire occupe effectivement le Bien dans le cadre d'un contrat de bail en cours, SIGB garantit au Mandant le versement mensuel du loyer convenu, que ce loyer ait ou non été effectivement recouvré auprès du locataire. En conséquence, si SIGB ne parvient pas à percevoir le loyer d'un locataire présent dans les lieux, SIGB reste tenue de reverser au Mandant, à la date prévue à l'Article 5.2, le montant du loyer dû, à charge pour SIGB de poursuivre ensuite le recouvrement auprès du locataire défaillant, par tout moyen légal utile (mise en demeure, procédure de recouvrement, résiliation du bail, expulsion dans les conditions légales).
6.2. Fondement et portée. Cette garantie constitue un engagement propre de SIGB au titre de sa prestation de gestion et ne dispense pas le locataire de son obligation de paiement du loyer, ni SIGB de son droit de recouvrement contre celui-ci. Elle ne saurait être assimilée à une garantie d'assurance au sens des textes régissant les entreprises d'assurance, mais constitue un engagement contractuel de gestion pris par SIGB envers le Mandant, dont l'inexécution engage la responsabilité contractuelle de SIGB dans les conditions de droit commun.
6.3. Fin de la garantie en cas de vacance locative. La garantie visée au présent article cesse de plein droit dès lors que le Bien est libéré de toute occupation, c'est-à-dire lorsqu'aucun locataire n'occupe le Bien (logement vacant), qu'il s'agisse d'un départ du locataire, d'une résiliation du bail, d'une expulsion ou de toute autre cause de libération des lieux. Pendant la période de vacance locative, SIGB n'est redevable d'aucun loyer envers le Mandant, celui-ci ne pouvant lui être dû en l'absence d'occupant générant un revenu locatif. SIGB s'engage néanmoins à mettre en œuvre toute diligence utile pour trouver un nouveau locataire dans les meilleurs délais et à en informer le Mandant.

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

Fait à Agboville, le ${formatDate(new Date())}, en deux (2) exemplaires originaux.

LE MANDANT
« Lu et approuvé, bon pour mandat »
Signature : _________________

LE MANDATAIRE (SIGB)
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : BAIL DE LOCATION
export function getBailTemplate(data) {
  const {
    owner,
    tenant,
    property,
    startDate,
    endDate,
    rentAmount,
    depositAmount,
    agencyFee
  } = data;

  const ownerName = getFullName(owner);
  const ownerAddress = getAddress(owner);
  const tenantName = getFullName(tenant);
  const tenantAddress = getAddress(tenant);
  const tenantPhone = tenant?.phone || '_________________';
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const propertyRef = property?.reference || '_________________';
  const rentAmountFormatted = numberToWords(rentAmount);
  const depositAmountFormatted = numberToWords(depositAmount);
  const agencyFeeFormatted = numberToWords(agencyFee);
  const startDateFormatted = formatDate(startDate);
  const endDateFormatted = formatDate(endDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
Société à Responsabilité Limitée (SARL), Siège social : ${AGENCY.address}
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT DE BAIL À USAGE D'HABITATION
(Loi n°2018-575 du 13 juin 2018)

ENTRE LES SOUSSIGNÉS

LE BAILLEUR (le Propriétaire) :
Nom et prénoms : ${ownerName}
Domicile / Adresse : ${ownerAddress}
Téléphone : ${owner?.phone || '_________________'}
Ci-après dénommé « le Bailleur », d'une part,

ET

LE LOCATAIRE (le Preneur) :
Nom et prénoms : ${tenantName}
Né(e) le / à : _________________
Pièce d'identité N° : ${getIdNumber(tenant)}
Domicile / Adresse : ${tenantAddress}
Téléphone : ${tenantPhone}
Profession : _________________
Ci-après dénommé « le Locataire », d'autre part.

Le Bailleur et le Locataire étant ci-après désignés ensemble « les Parties » et individuellement « une Partie ».


PRÉAMBULE

Le présent contrat de bail (ci-après « le Bail ») est conclu conformément à la Loi n°2018-575 du 13 juin 2018 relative au bail à usage d'habitation et aux dispositions du Code civil applicables.
Le Bailleur déclare être seul et légitime propriétaire du bien immobilier ci-après désigné, libre de toute occupation et de toute hypothèque.
Le Locataire déclare avoir visité le bien et l'avoir trouvé conforme à ses besoins.

CECI EXPOSÉ, IL A ÉTÉ CONVENU ET ARRÊTÉ CE QUI SUIT :

ARTICLE 1 : DÉSIGNATION DU BIEN LOUÉ
Le Bailleur donne à bail au Locataire, qui l'accepte, le bien immobilier suivant :
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}
— Référence interne : ${propertyRef}
— Consistance : ${property?.description || '_________________'}
— Superficie : ${property?.surface || '_________________'} m²

Un état des lieux contradictoire est annexé au présent Bail et en fait partie intégrante.

ARTICLE 2 : DESTINATION DES LIEUX
Le bien loué est destiné exclusivement à l'usage d'habitation du Locataire et de sa famille. Toute autre utilisation est interdite.

ARTICLE 3 : DURÉE DU BAIL
Le présent Bail est conclu pour une durée d'un (1) an, à compter du ${startDateFormatted}. Il se renouvelle par tacite reconduction pour des périodes successives de même durée, sauf dénonciation par l'une des Parties moyennant un préavis de trois (3) mois avant l'échéance.

ARTICLE 4 : LOYER ET CHARGES
4.1. Montant du loyer. Le loyer est fixé à la somme de ${rentAmountFormatted} par mois, payable d'avance le 1er de chaque mois.
4.2. Charges locatives. Les charges locatives (eau, électricité, ordures ménagères, etc.) sont à la charge du Locataire, sur présentation des justificatifs.
4.3. Révision du loyer. Le loyer est révisable chaque année à la date anniversaire du Bail, dans la limite de l'indice de référence des loyers publié par les autorités compétentes.

ARTICLE 5 : DÉPÔT DE GARANTIE
À la signature du présent Bail, le Locataire verse entre les mains du Bailleur ou de son mandataire une somme de ${depositAmountFormatted}, à titre de dépôt de garantie, équivalant à deux (2) mois de loyer. Cette somme sera conservée pendant toute la durée du Bail et restituée au Locataire à son départ, déduction faite des sommes pouvant lui être dues au titre de l'état des lieux ou des loyers impayés.

ARTICLE 6 : FRAIS D'AGENCE
Le Locataire verse au mandataire du Bailleur (SIGB) la somme de ${agencyFeeFormatted} au titre des frais d'agence pour la mise en location du bien. Cette somme est acquise à SIGB et ne pourra être réclamée en cas de résiliation anticipée du Bail.

ARTICLE 7 : OBLIGATIONS DU LOCATAIRE
— Payer le loyer et les charges aux échéances convenues ;
— Jouir paisiblement des lieux en bon père de famille ;
— Assurer le bien contre les risques locatifs (incendie, dégâts des eaux, explosion) ;
— Effectuer les menues réparations locatives (entretien courant, réparations de jouissance) ;
— Ne pas sous-louer le bien ni céder le présent Bail sans l'accord écrit du Bailleur.

ARTICLE 8 : OBLIGATIONS DU BAILLEUR
— Délivrer le bien en bon état d'usage et de réparation ;
— Entretenir le bien et effectuer les grosses réparations ;
— Garantir la jouissance paisible du bien au Locataire ;
— Respecter les dispositions de la loi n°2018-575 du 13 juin 2018.

ARTICLE 9 : RÉSILIATION ET PRÉAVIS
Le Bail peut être résilié par l'une ou l'autre des Parties moyennant un préavis de trois (3) mois, notifié par lettre recommandée avec accusé de réception ou par exploit d'huissier.

ARTICLE 10 : ÉTAT DES LIEUX DE SORTIE ET RESTITUTION DU DÉPÔT DE GARANTIE
À l'expiration du Bail, un état des lieux contradictoire de sortie est établi. Le dépôt de garantie est restitué dans un délai de deux (2) mois, déduction faite des sommes dues au titre des dégradations locatives constatées et des loyers impayés.

ARTICLE 11 : LITIGES ET DROIT APPLICABLE
Tout litige relatif au présent Bail sera soumis aux juridictions compétentes du ressort d'Agboville, République de Côte d'Ivoire. Le présent Bail est soumis au droit ivoirien.

Fait à Agboville, le ${formatDate(new Date())}, en deux (2) exemplaires originaux.

LE BAILLEUR
« Lu et approuvé, bon pour bail »
Signature : _________________

LE LOCATAIRE
« Lu et approuvé, bon pour bail »
Signature : _________________

LE MANDATAIRE (SIGB)
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : CONTRAT DE VENTE
export function getVenteTemplate(data) {
  const {
    owner,
    client,
    property,
    startDate,
    salePrice,
    agencyFee
  } = data;

  const ownerName = getFullName(owner);
  const ownerAddress = getAddress(owner);
  const clientName = getFullName(client);
  const clientAddress = getAddress(client);
  const clientPhone = client?.phone || '_________________';
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const propertyRef = property?.reference || '_________________';
  const salePriceFormatted = numberToWords(salePrice);
  const agencyFeeFormatted = numberToWords(agencyFee);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
Société à Responsabilité Limitée (SARL), Siège social : ${AGENCY.address}
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT DE VENTE IMMOBILIÈRE
(Promesse synallagmatique de vente)

ENTRE LES SOUSSIGNÉS

LE VENDEUR :
Nom et prénoms : ${ownerName}
Domicile / Adresse : ${ownerAddress}
Téléphone : ${owner?.phone || '_________________'}
Ci-après dénommé « le Vendeur », d'une part,

ET

L'ACQUÉREUR :
Nom et prénoms : ${clientName}
Né(e) le / à : _________________
Pièce d'identité N° : ${getIdNumber(client)}
Domicile / Adresse : ${clientAddress}
Téléphone : ${clientPhone}
Profession : _________________
Ci-après dénommé « l'Acquéreur », d'autre part.

Le Vendeur et l'Acquéreur étant ci-après désignés ensemble « les Parties » et individuellement « une Partie ».


PRÉAMBULE

Le Vendeur déclare être seul et légitime propriétaire du bien immobilier ci-après désigné, libre de toute hypothèque, privilège ou inscription de nature à en affecter la libre disposition.
L'Acquéreur déclare avoir visité le bien et l'avoir trouvé conforme à ses attentes.
SIGB, société spécialisée dans les transactions immobilières, intervient en qualité d'intermédiaire.

CECI EXPOSÉ, IL A ÉTÉ CONVENU ET ARRÊTÉ CE QUI SUIT :

ARTICLE 1 : DÉSIGNATION DU BIEN
Le bien immobilier objet du présent contrat est désigné comme suit :
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}
— Référence interne : ${propertyRef}
— Consistance : ${property?.description || '_________________'}
— Superficie : ${property?.surface || '_________________'} m²

ARTICLE 2 : PRIX ET CONDITIONS DE PAIEMENT
2.1. Prix. Le prix de vente est fixé à la somme de ${salePriceFormatted}.
2.2. Frais d'agence. L'Acquéreur verse à SIGB la somme de ${agencyFeeFormatted} au titre des frais d'agence. Cette commission est due dès la signature du présent contrat.
2.3. Modalités de paiement. Le prix de vente sera payé selon les modalités suivantes :
— Versement d'un acompte de _________________ F CFA à la signature du présent contrat ;
— Solde du prix à la signature de l'acte authentique de vente, chez le Notaire.

ARTICLE 3 : DÉLAI DE RÉALISATION
La vente devra être réalisée dans un délai maximum de _________________ mois à compter de la date du présent contrat, sauf prorogation expressément convenue entre les Parties.

ARTICLE 4 : OBLIGATIONS DU VENDEUR
— Justifier de la propriété du bien et de la libre disposition de celui-ci ;
— Délivrer le bien à l'Acquéreur à la date convenue ;
— Garantir l'Acquéreur contre toute éviction ou vices cachés.

ARTICLE 5 : OBLIGATIONS DE L'ACQUÉREUR
— Payer le prix aux conditions et délais convenus ;
— Assumer les frais d'acte et les droits d'enregistrement afférents à la vente.

ARTICLE 6 : CONDITIONS SUSPENSIVES
La présente promesse de vente est conclue sous la condition suspensive de l'obtention par l'Acquéreur d'un financement dans un délai de _________________ jours à compter de la signature du présent contrat.

ARTICLE 7 : FRAIS ET DROITS
Les frais et droits d'enregistrement, les émoluments du Notaire et les frais de publicité foncière sont à la charge de l'Acquéreur, sauf convention contraire entre les Parties.

ARTICLE 8 : LITIGES ET DROIT APPLICABLE
Tout litige relatif au présent contrat sera soumis aux juridictions compétentes du ressort d'Agboville, République de Côte d'Ivoire. Le présent contrat est soumis au droit ivoirien.

Fait à Agboville, le ${startDateFormatted}, en deux (2) exemplaires originaux.

LE VENDEUR
« Lu et approuvé, bon pour vente »
Signature : _________________

L'ACQUÉREUR
« Lu et approuvé, bon pour vente »
Signature : _________________

SIGB (Intermédiaire)
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : CONTRAT D'APPORT D'AFFAIRES
export function getApportAffairesTemplate(data) {
  const {
    client,
    owner,
    property,
    startDate,
    commissionAmount
  } = data;

  const clientName = getFullName(client);
  const clientAddress = getAddress(client);
  const clientPhone = client?.phone || '_________________';
  const ownerName = getFullName(owner);
  const ownerAddress = getAddress(owner);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const propertyRef = property?.reference || '_________________';
  const commissionFormatted = numberToWords(commissionAmount);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
Société à Responsabilité Limitée (SARL), Siège social : ${AGENCY.address}
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT D'APPORT D'AFFAIRES
(Mise en relation immobilière)

ENTRE LES SOUSSIGNÉS

LE CLIENT DEMANDEUR :
Nom et prénoms : ${clientName}
Domicile / Adresse : ${clientAddress}
Téléphone : ${clientPhone}
Ci-après dénommé « le Client Demandeur », d'une part,

ET

LE PROPRIÉTAIRE / VENDEUR :
Nom et prénoms : ${ownerName}
Domicile / Adresse : ${ownerAddress}
Téléphone : ${owner?.phone || '_________________'}
Ci-après dénommé « le Propriétaire », d'autre part,

ET

SIGB (Société Immobilière de Gestions de Biens) :
Société à Responsabilité Limitée (SARL) de droit ivoirien,
Immatriculée au Registre du Commerce et du Crédit Mobilier sous le N° ${AGENCY.rccm},
Ayant son siège social à ${AGENCY.address}, Contacts : ${AGENCY.phone},
Représentée par Monsieur ${AGENCY.director}, agissant en qualité de ${AGENCY.directorTitle},
Ci-après dénommée « SIGB » ou « l'Agence ».


PRÉAMBULE

Le Client Demandeur a sollicité les services de SIGB pour trouver un bien immobilier répondant à ses critères (type de bien, budget, localisation).
SIGB a mis en relation le Client Demandeur avec le Propriétaire, propriétaire du bien ci-après désigné.
Les Parties reconnaissent que SIGB a apporté une contribution déterminante à la mise en relation et conviennent de la rémunération de cet apport dans les conditions ci-après.

ARTICLE 1 : OBJET DU CONTRAT
Le présent contrat a pour objet de constater l'apport d'affaires réalisé par SIGB et de fixer les conditions de sa rémunération pour la mise en relation entre le Client Demandeur et le Propriétaire, portant sur le bien suivant :

— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}
— Référence interne : ${propertyRef}

ARTICLE 2 : MISSION DE SIGB
SIGB a identifié le bien, présenté le Client Demandeur au Propriétaire, organisé les visites et facilité les négociations. SIGB n'assure pas la gestion ultérieure du bien, qui reste à la charge du Propriétaire.

ARTICLE 3 : RÉMUNÉRATION DE SIGB
En contrepartie de la mise en relation, SIGB perçoit une commission de ${commissionFormatted}. Cette somme est due dès la signature du contrat de location ou de vente entre le Client Demandeur et le Propriétaire.

ARTICLE 4 : PAIEMENT
La commission visée à l'Article 3 est versée par le Client Demandeur ou le Propriétaire, selon l'accord intervenu entre eux. Elle est payable au plus tard à la signature du contrat de location ou de vente.

ARTICLE 5 : NON-GESTION ULTERIEURE
SIGB déclare qu'elle n'assurera pas la gestion du bien après la mise en relation. Le Propriétaire et le Client Demandeur conviennent de traiter directement toutes les questions relatives à l'occupation ou à l'entretien du bien.

ARTICLE 6 : LITIGES ET DROIT APPLICABLE
Tout litige relatif au présent contrat sera soumis aux juridictions compétentes du ressort d'Agboville, République de Côte d'Ivoire. Le présent contrat est soumis au droit ivoirien.

Fait à Agboville, le ${startDateFormatted}, en trois (3) exemplaires originaux.

LE CLIENT DEMANDEUR
« Lu et approuvé, bon pour apport d'affaires »
Signature : _________________

LE PROPRIÉTAIRE
« Lu et approuvé, bon pour apport d'affaires »
Signature : _________________

SIGB
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// Template : CONTRAT DE CONSTRUCTION
export function getConstructionTemplate(data) {
  const {
    client,
    property,
    startDate,
    totalAmount
  } = data;

  const clientName = getFullName(client);
  const clientAddress = getAddress(client);
  const propertyAddress = property?.address || '_________________';
  const propertyType = property?.property_type || '_________________';
  const propertyRef = property?.reference || '_________________';
  const totalFormatted = numberToWords(totalAmount);
  const startDateFormatted = formatDate(startDate);

  return `SOCIÉTÉ IMMOBILIÈRE DE GESTIONS DE BIENS (SIGB)
Société à Responsabilité Limitée (SARL), Siège social : ${AGENCY.address}
RCCM N° ${AGENCY.rccm} ; Contacts : ${AGENCY.phone}

CONTRAT DE SUIVI DE CHANTIER ET DE CONSTRUCTION

ENTRE LES SOUSSIGNÉS

LE MAÎTRE D'OUVRAGE :
Nom et prénoms : ${clientName}
Domicile / Adresse : ${clientAddress}
Téléphone : ${client?.phone || '_________________'}
Ci-après dénommé « le Maître d'Ouvrage », d'une part,

ET

SIGB (Société Immobilière de Gestions de Biens) :
Société à Responsabilité Limitée (SARL) de droit ivoirien,
Immatriculée au Registre du Commerce et du Crédit Mobilier sous le N° ${AGENCY.rccm},
Ayant son siège social à ${AGENCY.address}, Contacts : ${AGENCY.phone},
Représentée par Monsieur ${AGENCY.director}, agissant en qualité de ${AGENCY.directorTitle},
Ci-après dénommée « SIGB », d'autre part.


PRÉAMBULE

Le Maître d'Ouvrage confie à SIGB, qui l'accepte, la mission de suivi et de coordination de la construction du bien immobilier ci-après désigné, conformément aux plans et spécifications convenus.

ARTICLE 1 : DÉSIGNATION DU PROJET
— Nature du bien : ${propertyType}
— Situation géographique : ${propertyAddress}
— Référence interne : ${propertyRef}

ARTICLE 2 : OBJET DE LA MISSION
SIGB assure, pour le compte du Maître d'Ouvrage : la coordination des travaux, le suivi des délais et des coûts, la gestion des intervenants (architectes, entreprises), la réception des travaux, et le compte-rendu régulier au Maître d'Ouvrage.

ARTICLE 3 : DURÉE
La mission débute le ${startDateFormatted} et s'achève à la réception définitive des travaux.

ARTICLE 4 : RÉMUNÉRATION
En contrepartie de ses prestations, SIGB perçoit une rémunération forfaitaire de ${totalFormatted}, payable selon un échéancier convenu entre les Parties.

Fait à Agboville, le ${startDateFormatted}, en deux (2) exemplaires originaux.

LE MAÎTRE D'OUVRAGE
« Lu et approuvé, bon pour construction »
Signature : _________________

SIGB
${AGENCY.director}, ${AGENCY.directorTitle}
Signature : _________________`;
}

// ============================================================
// 5. MÉTHODES CRUD COMPLÈTES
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

// Récupérer tous les contrats avec pagination et filtres optionnels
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
        properties: {
          select: {
            id: true,
            reference: true,
            address: true,
            property_type: true,
            monthly_rent: true
          }
        },
        owners: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            phone: true,
            email: true
          }
        },
        tenants: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            phone: true,
            email: true
          }
        },
        clients: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            phone: true,
            email: true
          }
        },
        users_contracts_agent_idTousers: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true
          }
        }
      }
    }),
    prisma.contracts.count({ where })
  ]);

  return {
    data: contracts,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

// Créer un contrat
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

// Mettre à jour un contrat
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

// Supprimer un contrat
export async function deleteContract(id) {
  const contract = await prisma.contracts.findUnique({ where: { id } });
  if (!contract) throw new Error('Contrat non trouvé');

  await prisma.documents.deleteMany({ where: { contract_id: id } });
  await prisma.contracts.delete({ where: { id } });

  return { success: true, message: 'Contrat supprimé avec succès' };
}

// ============================================================
// 6. STATISTIQUES
// ============================================================

export async function getContractStats() {
  const [total, byStatus, byType, activeContracts, totalAmount] = await Promise.all([
    prisma.contracts.count(),
    prisma.contracts.groupBy({ by: ['status'], _count: true }),
    prisma.contracts.groupBy({ by: ['contract_type'], _count: true }),
    prisma.contracts.count({
      where: { status: { in: ['active', 'signed'] } }
    }),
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
// 7. FONCTION PRINCIPALE : GÉNÉRATION DU CONTRAT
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
// 8. FONCTIONS UTILITAIRES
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

// À la fin du fichier contract.service.js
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







