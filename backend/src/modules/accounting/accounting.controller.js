import { getAccountingSummary, listAccountingEntries, getChartOfAccounts, getGeneralLedger, getTrialBalance, getIncomeStatement, getDailyJournal, closeAccountingPeriod } from './accounting.service.js';
import { successResponse } from '../../utils/response.js';

export async function getAccounting(_req, res, next) {
	try { return successResponse(res, { chartOfAccounts: getChartOfAccounts(), summary: await getAccountingSummary(), entries: await listAccountingEntries() }); } catch (error) { next(error); }
}

export async function getLedger(req, res, next) {
	try { return successResponse(res, await getGeneralLedger(req.query)); } catch (error) { next(error); }
}

export async function getBalance(req, res, next) {
	try { return successResponse(res, await getTrialBalance(req.query)); } catch (error) { next(error); }
}

export async function getResult(req, res, next) {
	try { return successResponse(res, await getIncomeStatement(req.query)); } catch (error) { next(error); }
}

export async function getJournal(req, res, next) {
	try { return successResponse(res, await getDailyJournal(req.query.date)); } catch (error) { next(error); }
}

export async function closePeriod(req, res, next) {
	try { return successResponse(res, await closeAccountingPeriod({ ...req.body, closedBy: req.user?.userId }), 201); } catch (error) { next(error); }
}





