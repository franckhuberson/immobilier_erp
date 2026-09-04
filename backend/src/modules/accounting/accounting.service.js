import prisma from '../../config/database.js';

export function getAccountingSummary() {
	return prisma.accounting_entries.findMany({ orderBy: { entry_date: 'desc' } });
}

export async function listAccountingEntries() {
	const entries = await prisma.accounting_entries.findMany({ orderBy: { entry_date: 'desc' } });
	return entries.map((entry) => ({ ...entry, journal: entry.entry_type || 'OD', accountCode: entry.account_number, label: entry.description, debit: entry.debit_amount, credit: entry.credit_amount }));
}





