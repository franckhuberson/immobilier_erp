import nodemailer from 'nodemailer';
import prisma from '../../config/database.js';
import { environment } from '../../config/environment.js';

const transporter = nodemailer.createTransport({
	host: environment.smtp.host,
	port: environment.smtp.port,
	secure: environment.smtp.port === 465,
	auth: {
		user: environment.smtp.user,
		pass: environment.smtp.password
	}
});

export function listNotifications() {
	return prisma.notifications.findMany({ orderBy: { created_at: 'desc' } });
}

/**
 * ✅ Retire le 0 initial ET le chiffre d'opérateur
 * 
 * En Côte d'Ivoire, les numéros mobiles font 10 chiffres :
 * - 01 XX XX XX XX (Moov)
 * - 05 XX XX XX XX (MTN)
 * - 07 XX XX XX XX (Orange)
 * 
 * Pour WhatsApp, il faut retirer le "0" ET le chiffre d'opérateur :
 * - 0142172613 → 42172613
 * - 0749000009 → 749000009
 * - 0500000000 → 500000000
 */
function stripOperatorPrefix(digits) {
	const original = String(digits || '');
	let result = original;
	
	// Étape 1 : retirer le 0 initial s'il existe
	if (result.startsWith('0')) {
		result = result.slice(1);
		console.log(`   🔧 [stripOperatorPrefix] Après retrait du 0: "${original}" → "${result}"`);
	}
	
	// Étape 2 : retirer le chiffre d'opérateur (1, 5, 7) s'il reste 9 chiffres
	if (result.length === 9 && /^[157]/.test(result)) {
		const before = result;
		result = result.slice(1);
		console.log(`   🔧 [stripOperatorPrefix] Après retrait opérateur: "${before}" → "${result}"`);
	}
	
	return result;
}

/**
 * ✅ Normalisation robuste du numéro de téléphone
 * 
 * Gère tous les formats possibles :
 * - 0142172613          → 22542172613
 * - 01 42 17 26 13      → 22542172613
 * - +225 01 42 17 26 13 → 22542172613
 * - 22542172613         → 22542172613
 * - 2250142172613       → 22542172613
 * - 0022542172613       → 22542172613
 * - 42172613            → 22542172613
 */
function normalizePhone(phone) {
	console.log('');
	console.log('═══════════════════════════════════════');
	console.log('📞 [normalizePhone] DÉBUT');
	console.log('═══════════════════════════════════════');
	console.log(`📞 [normalizePhone] Entrée brute: "${phone}"`);
	console.log(`📞 [normalizePhone] Type: ${typeof phone}`);
	
	const digits = String(phone || '').replace(/[^0-9]/g, '');
	console.log(`📞 [normalizePhone] Après nettoyage: "${digits}"`);
	console.log(`📞 [normalizePhone] Longueur: ${digits.length}`);
	
	if (!digits) {
		console.error('❌ [normalizePhone] Aucun chiffre trouvé');
		return '';
	}
	
	const countryCode = environment.whatsapp.defaultCountryCode;
	console.log(`📞 [normalizePhone] Code pays: ${countryCode}`);
	
	// Cas 1 : Numéro avec préfixe international "00"
	if (digits.startsWith('00')) {
		console.log('📞 [normalizePhone] → Cas 1: préfixe "00"');
		const afterPrefix = digits.slice(2);
		console.log(`📞 [normalizePhone] Après "00": "${afterPrefix}"`);
		
		if (afterPrefix.startsWith(countryCode)) {
			const afterCode = afterPrefix.slice(countryCode.length);
			const final = `${countryCode}${stripOperatorPrefix(afterCode)}`;
			console.log(`✅ [normalizePhone] Résultat: "${final}"`);
			return final;
		}
		console.log(`✅ [normalizePhone] Résultat: "${afterPrefix}"`);
		return afterPrefix;
	}
	
	// Cas 2 : Numéro déjà au format international complet
	if (digits.startsWith(countryCode) && digits.length > countryCode.length) {
		console.log('📞 [normalizePhone] → Cas 2: déjà au format international');
		const afterCode = digits.slice(countryCode.length);
		console.log(`📞 [normalizePhone] Après code pays: "${afterCode}"`);
		const final = `${countryCode}${stripOperatorPrefix(afterCode)}`;
		console.log(`✅ [normalizePhone] Résultat: "${final}"`);
		return final;
	}
	
	// Cas 3 : Numéro national commençant par 0
	if (digits.startsWith('0')) {
		console.log('📞 [normalizePhone] → Cas 3: numéro national');
		const final = `${countryCode}${stripOperatorPrefix(digits)}`;
		console.log(`✅ [normalizePhone] Résultat: "${final}"`);
		return final;
	}
	
	// Cas 4 : Numéro sans indicatif et sans 0
	console.log('📞 [normalizePhone] → Cas 4: numéro brut');
	const final = `${countryCode}${stripOperatorPrefix(digits)}`;
	console.log(`✅ [normalizePhone] Résultat: "${final}"`);
	return final;
}

function companySignature() {
	return `\n\n📞 Contact : ${environment.company.phone}\n📧 Email : ${environment.company.email}\n🌐 Site : ${environment.company.website}\n\nL'équipe SIGB-CI`;
}

function formatDateTime(date) {
	return new Intl.DateTimeFormat('fr-FR', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	}).format(date ? new Date(date) : new Date()).replace(',', ' à');
}

function formatDemandStatus(status) {
	return {
		non_traite: 'En attente de traitement',
		traite: 'Traitée',
		annulee: 'Annulée'
	}[status] || 'En attente de traitement';
}

function buildWelcomeMessage(name) {
	return `Bonjour ${name}, bienvenue chez SIGB-CI !\n\nNous vous remercions pour votre confiance. La Société Immobilière de Gestion de Biens vous accompagne pour la gestion locative, la location, la vente, la construction et le suivi de vos biens immobiliers.\n\nNotre équipe reste à votre écoute pour vous proposer un service fiable et personnalisé.${companySignature()}`;
}

function buildDemandMessage(name, demandType, description, createdAt, status) {
	return `Bonjour ${name},\n\nNous avons bien reçu votre demande de type « ${demandType} ».\n\n📋 Résumé :\n   • Type : ${demandType}\n   • Détails : ${description}\n   • Date : ${formatDateTime(createdAt)}\n   • Statut : ${formatDemandStatus(status)}\n\nSIGB-CI vous accompagne pour la location, la vente, la gestion de biens, la construction et le suivi de vos projets immobiliers. Notre équipe reviendra vers vous prochainement.${companySignature()}`;
}

export async function sendWhatsApp({ to, body, recipientId = null, templateName = '', templateParameters = [] }) {
	console.log('');
	console.log('═══════════════════════════════════════');
	console.log('📱 [sendWhatsApp] DÉBUT');
	console.log('═══════════════════════════════════════');
	console.log(`📱 [sendWhatsApp] Destinataire brut: "${to}"`);
	console.log(`📱 [sendWhatsApp] Template: "${templateName}"`);
	console.log(`📱 [sendWhatsApp] Paramètres template:`, templateParameters);
	console.log(`📱 [sendWhatsApp] Corps du message (début): "${body?.substring(0, 80)}..."`);
	
	const phone = normalizePhone(to);
	console.log(`📱 [sendWhatsApp] Numéro normalisé: "${phone}"`);
	
	if (!phone) {
		console.error('❌ [sendWhatsApp] Numéro vide après normalisation');
		throw new Error('Numéro WhatsApp absent ou invalide');
	}
	
	// ✅ Mode manuel : si l'API Meta n'est pas configurée
	console.log('📱 [sendWhatsApp] Vérification config Meta...');
	console.log(`   - PHONE_NUMBER_ID: ${environment.whatsapp.phoneNumberId ? '✅ défini' : '❌ vide'}`);
	console.log(`   - ACCESS_TOKEN: ${environment.whatsapp.accessToken ? '✅ défini' : '❌ vide'}`);
	
	if (!environment.whatsapp.phoneNumberId || !environment.whatsapp.accessToken) {
		console.log('📱 [sendWhatsApp] ⚠️ MODE MANUEL activé (API Meta non configurée)');
		
		await prisma.notifications.create({
			data: { channel: 'whatsapp', body, status: 'manual', error_message: 'API WhatsApp non configurée' }
		});
		
		const link = `https://wa.me/${phone}?text=${encodeURIComponent(body)}`;
		console.log('🔗 [sendWhatsApp] Lien généré:', link);
		console.log(`📏 [sendWhatsApp] Longueur du lien: ${link.length}`);
		console.log('✅ [sendWhatsApp] Retour du lien manuel');
		console.log('═══════════════════════════════════════');
		
		return { manual: true, link };
	}

	console.log('📱 [sendWhatsApp] MODE API META activé');
	
	const notification = await prisma.notifications.create({
		data: { recipient_id: recipientId, channel: 'whatsapp', body, status: 'pending' }
	});

	try {
		const message = templateName ? {
			messaging_product: 'whatsapp',
			to: phone,
			type: 'template',
			template: {
				name: templateName,
				language: { code: environment.whatsapp.language },
				components: [{ type: 'body', parameters: templateParameters.map((text) => ({ type: 'text', text: String(text) })) }]
			}
		} : {
			messaging_product: 'whatsapp',
			to: phone,
			type: 'text',
			text: { preview_url: false, body }
		};
		
		console.log('📤 [sendWhatsApp] Envoi vers Meta API:', JSON.stringify(message, null, 2));
		
		const response = await fetch(`https://graph.facebook.com/${environment.whatsapp.apiVersion}/${environment.whatsapp.phoneNumberId}/messages`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${environment.whatsapp.accessToken}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(message)
		});
		
		console.log(`📥 [sendWhatsApp] Réponse Meta: ${response.status} ${response.statusText}`);
		
		if (!response.ok) {
			const errorText = await response.text();
			console.error(`❌ [sendWhatsApp] Erreur Meta API: ${response.status} - ${errorText}`);
			throw new Error(`WhatsApp API ${response.status}: ${errorText}`);
		}

		console.log('✅ [sendWhatsApp] Message envoyé avec succès');
		
		return prisma.notifications.update({
			where: { id: notification.id },
			data: { status: 'sent', sent_at: new Date(), delivered_at: new Date() }
		});
	} catch (error) {
		console.error('❌ [sendWhatsApp] ERREUR:', error.message);
		await prisma.notifications.update({ where: { id: notification.id }, data: { status: 'failed', error_message: error.message } });
		throw error;
	}
}

export async function notifyWelcome(person) {
	console.log('');
	console.log('═══════════════════════════════════════');
	console.log('👋 [notifyWelcome] DÉBUT');
	console.log('═══════════════════════════════════════');
	console.log('👤 [notifyWelcome] Personne:', {
		id: person?.id,
		first_name: person?.first_name,
		last_name: person?.last_name,
		email: person?.email,
		phone: person?.phone
	});
	
	const name = `${person.first_name || ''} ${person.last_name || ''}`.trim() || 'cher client';
	console.log(`📛 [notifyWelcome] Nom utilisé: "${name}"`);
	
	return notifyChannels({ 
		person, 
		subject: 'Bienvenue chez SIGB', 
		body: buildWelcomeMessage(name), 
		whatsappTemplate: environment.whatsapp.welcomeTemplate, 
		whatsappParameters: [name], 
		html: `<p>Bonjour ${name},</p><p>Bienvenue chez <strong>SIGB-CI</strong>, Société Immobilière de Gestion de Biens.</p><p>Nous vous accompagnons pour la gestion locative, la location, la vente, la construction et le suivi de vos biens immobiliers.</p><p>Notre équipe reste à votre écoute pour vous proposer un service fiable et personnalisé.</p><p>📞 Contact : ${environment.company.phone}<br>📧 Email : ${environment.company.email}<br>🌐 Site : ${environment.company.website}</p><p>L'équipe SIGB-CI</p>` 
	});
}

export async function notifyDemandCreated({ person, demandType, description, createdAt, status }) {
	console.log('');
	console.log('═══════════════════════════════════════');
	console.log('📋 [notifyDemandCreated] DÉBUT');
	console.log('═══════════════════════════════════════');
	console.log('👤 [notifyDemandCreated] Personne:', {
		id: person?.id,
		first_name: person?.first_name,
		last_name: person?.last_name,
		email: person?.email,
		phone: person?.phone
	});
	console.log('📋 [notifyDemandCreated] Type:', demandType);
	console.log('📋 [notifyDemandCreated] Description:', description);
	
	const name = `${person.first_name || ''} ${person.last_name || ''}`.trim() || 'cher client';
	console.log(`📛 [notifyDemandCreated] Nom utilisé: "${name}"`);
	
	return notifyChannels({ 
		person, 
		subject: 'Confirmation de votre demande SIGB', 
		body: buildDemandMessage(name, demandType, description, createdAt, status), 
		whatsappTemplate: environment.whatsapp.demandTemplate, 
		whatsappParameters: [name, demandType, description], 
		html: `<p>Bonjour ${name},</p><p>Nous avons bien reçu votre demande de type « ${demandType} ».</p><p><strong>Résumé :</strong><br><strong>Type :</strong> ${demandType}<br><strong>Détails :</strong> ${description}<br><strong>Date :</strong> ${formatDateTime(createdAt)}<br><strong>Statut :</strong> ${formatDemandStatus(status)}</p><p>SIGB-CI vous accompagne pour la location, la vente, la gestion de biens, la construction et le suivi de vos projets immobiliers. Notre équipe reviendra vers vous prochainement.</p><p>📞 Contact : ${environment.company.phone}<br>📧 Email : ${environment.company.email}<br>🌐 Site : ${environment.company.website}</p><p>L'équipe SIGB-CI</p>` 
	});
}

async function notifyChannels({ person, subject, body, html, whatsappTemplate, whatsappParameters }) {
	console.log('');
	console.log('═══════════════════════════════════════');
	console.log('📢 [notifyChannels] DÉBUT');
	console.log('═══════════════════════════════════════');
	console.log(`📧 [notifyChannels] Email: ${person.email ? '✅ présent' : '❌ absent'}`);
	console.log(`📱 [notifyChannels] Téléphone: ${person.phone ? '✅ présent' : '❌ absent'}`);
	console.log(`📋 [notifyChannels] Sujet: "${subject}"`);
	
	const results = await Promise.allSettled([
		person.email 
			? sendEmail({ to: person.email, subject, text: body, html }) 
			: Promise.reject(new Error('Adresse e-mail absente')),
		person.phone 
			? sendWhatsApp({ to: person.phone, body, templateName: whatsappTemplate, templateParameters: whatsappParameters }) 
			: Promise.reject(new Error('Numéro de téléphone absent'))
	]);
	
	console.log('');
	console.log('📊 [notifyChannels] RÉSULTATS:');
	results.forEach((result, index) => {
		const channel = index === 0 ? 'email' : 'whatsapp';
		if (result.status === 'fulfilled') {
			console.log(`   ✅ ${channel}: SUCCÈS`, result.value);
		} else {
			console.log(`   ❌ ${channel}: ÉCHEC -`, result.reason?.message);
		}
	});
	
	const mapped = results.map((result, index) => ({
		channel: index === 0 ? 'email' : 'whatsapp',
		status: result.status,
		error: result.status === 'rejected' ? result.reason.message : null,
		manualLink: result.status === 'fulfilled' ? result.value?.link || null : null
	}));
	
	console.log('');
	console.log('📤 [notifyChannels] Résultat final mappé:', JSON.stringify(mapped, null, 2));
	console.log('═══════════════════════════════════════');
	
	return mapped;
}

export async function sendEmail({ to, subject, text, html, recipientId = null }) {
	console.log('');
	console.log('═══════════════════════════════════════');
	console.log('📧 [sendEmail] DÉBUT');
	console.log('═══════════════════════════════════════');
	console.log(`📧 [sendEmail] Destinataire: "${to}"`);
	console.log(`📧 [sendEmail] Sujet: "${subject}"`);
	
	if (!environment.smtp.host || !environment.smtp.user || !environment.smtp.password) {
		console.error('❌ [sendEmail] Configuration SMTP incomplète');
		console.error(`   - HOST: ${environment.smtp.host ? '✅' : '❌'}`);
		console.error(`   - USER: ${environment.smtp.user ? '✅' : '❌'}`);
		console.error(`   - PASSWORD: ${environment.smtp.password ? '✅' : '❌'}`);
		
		const error = new Error('Configuration SMTP incomplete dans backend/.env');
		error.statusCode = 503;
		throw error;
	}
	
	console.log(`📧 [sendEmail] SMTP Host: ${environment.smtp.host}:${environment.smtp.port}`);
	console.log(`📧 [sendEmail] From: ${environment.smtp.from}`);

	const notification = await prisma.notifications.create({
		data: { recipient_id: recipientId, channel: 'email', subject, body: text || html || '', status: 'pending' }
	});
	
	console.log(`📧 [sendEmail] Notification créée en BDD: ${notification.id}`);

	try {
		console.log('📤 [sendEmail] Envoi via Nodemailer...');
		
		const info = await transporter.sendMail({
			from: environment.smtp.from,
			to,
			subject,
			text,
			html
		});
		
		console.log('✅ [sendEmail] Email envoyé !');
		console.log('📬 [sendEmail] Message ID:', info.messageId);
		console.log('📬 [sendEmail] Réponse:', info.response);

		return prisma.notifications.update({
			where: { id: notification.id },
			data: { status: 'sent', sent_at: new Date() }
		});
	} catch (error) {
		console.error('❌ [sendEmail] ERREUR:', error.message);
		console.error('❌ [sendEmail] Code:', error.code);
		console.error('❌ [sendEmail] Stack:', error.stack);
		
		await prisma.notifications.update({ where: { id: notification.id }, data: { status: 'failed', error_message: error.message } });
		throw error;
	}
}