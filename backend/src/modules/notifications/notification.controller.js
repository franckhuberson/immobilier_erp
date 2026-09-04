import { successResponse } from '../../utils/response.js';
import { listNotifications, sendEmail } from './notification.service.js';

export async function getNotifications(_req, res, next) {
	try { return successResponse(res, await listNotifications()); } catch (error) { next(error); }
}

export async function postEmail(req, res, next) {
	try {
		const { to, subject, text, html } = req.body || {};
		if (!to || !subject || (!text && !html)) {
			return res.status(400).json({ success: false, error: 'Destinataire, objet et contenu requis' });
		}
		return successResponse(res, await sendEmail({ to, subject, text, html }), 201);
	} catch (error) { next(error); }
}





