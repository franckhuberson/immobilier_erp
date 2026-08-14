import nodemailer from 'nodemailer';
import { database } from '../../config/database.js';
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
	return database.notifications.findMany({ orderBy: { created_at: 'desc' } });
}

export async function sendEmail({ to, subject, text, html }) {
	if (!environment.smtp.host || !environment.smtp.user || !environment.smtp.password) {
		const error = new Error('Configuration SMTP incomplete dans backend/.env');
		error.statusCode = 503;
		throw error;
	}

	const notification = await database.notifications.create({
		data: { channel: 'email', subject, body: text || html || '', status: 'pending' }
	});

	try {
		await transporter.sendMail({
			from: environment.smtp.from,
			to,
			subject,
			text,
			html
		});

		return database.notifications.update({
			where: { id: notification.id },
			data: { status: 'sent', sent_at: new Date() }
		});
	} catch (error) {
		await database.notifications.update({ where: { id: notification.id }, data: { status: 'failed', error_message: error.message } });
		throw error;
	}
}
