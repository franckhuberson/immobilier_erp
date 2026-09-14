import prisma from '../../config/database.js';

export const SYSCOHADA_PLAN = [
	{ accountNumber: '401', name: 'Fournisseurs', class: 4 },
	{ accountNumber: '411', name: 'Clients', class: 4 },
	{ accountNumber: '421', name: 'Personnel - rémunérations dues', class: 4 },
	{ accountNumber: '447', name: 'État - impôts et taxes', class: 4 },
	{ accountNumber: '467', name: 'Dettes envers les propriétaires', class: 4 },
	{ accountNumber: '512', name: 'Banque et caisse', class: 5 },
	{ accountNumber: '601', name: 'Achats de biens et services', class: 6 },
	{ accountNumber: '706', name: 'Produits des services immobiliers', class: 7 },
	{ accountNumber: '758', name: 'Produits divers - pénalités', class: 7 }
];

export function getChartOfAccounts() {
	return SYSCOHADA_PLAN;
}

function periodRange(month, year) {
	const start = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
	const end = new Date(Date.UTC(Number(year), Number(month), 1));
	return { gte: start, lt: end };
}

export async function getGeneralLedger({ accountNumber, from, to } = {}) {
	return prisma.accounting_entries.findMany({
		where: {
			...(accountNumber ? { account_number: String(accountNumber) } : {}),
			...(from || to ? { entry_date: { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(to) } : {}) } } : {})
		},
		orderBy: [{ account_number: 'asc' }, { entry_date: 'asc' }]
	});
}

export async function getTrialBalance({ month, year } = {}) {
	const entries = await prisma.accounting_entries.findMany({
		where: month && year ? { entry_date: periodRange(month, year) } : undefined
	});
	const grouped = new Map();
	for (const entry of entries) {
		const current = grouped.get(entry.account_number) || { accountNumber: entry.account_number, accountName: entry.account_name, debit: 0, credit: 0 };
		current.debit += Number(entry.debit_amount || 0);
		current.credit += Number(entry.credit_amount || 0);
		grouped.set(entry.account_number, current);
	}
	return [...grouped.values()].map((item) => ({ ...item, balance: item.debit - item.credit }));
}

export async function getIncomeStatement({ month, year } = {}) {
	const balance = await getTrialBalance({ month, year });
	const income = balance.filter((item) => item.accountNumber.startsWith('7'));
	const expenses = balance.filter((item) => item.accountNumber.startsWith('6'));
	const totalIncome = income.reduce((sum, item) => sum + item.credit - item.debit, 0);
	const totalExpenses = expenses.reduce((sum, item) => sum + item.debit - item.credit, 0);
	return { income, expenses, totalIncome, totalExpenses, netResult: totalIncome - totalExpenses };
}

export async function getDailyJournal(date = new Date()) {
	const day = new Date(date);
	const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
	const end = new Date(start);
	end.setUTCDate(end.getUTCDate() + 1);
	return prisma.accounting_entries.findMany({ where: { entry_date: { gte: start, lt: end } }, orderBy: { created_at: 'asc' } });
}

export async function closeAccountingPeriod({ month, year, closedBy, notes } = {}) {
	const periodMonth = Number(month);
	const periodYear = Number(year);
	if (!periodMonth || periodMonth < 1 || periodMonth > 12 || !periodYear) throw new Error('Période comptable invalide');
	return prisma.accounting_closures.upsert({
		where: { period_year_period_month: { period_year: periodYear, period_month: periodMonth } },
		create: { period_month: periodMonth, period_year: periodYear, closed_by: closedBy || null, notes: notes || null },
		update: { closed_by: closedBy || null, notes: notes || null, closed_at: new Date() }
	});
}

export function getAccountingSummary() {
	return prisma.accounting_entries.findMany({ orderBy: { entry_date: 'desc' } });
}

export async function listAccountingEntries() {
	const entries = await prisma.accounting_entries.findMany({ orderBy: { entry_date: 'desc' } });
	return entries.map((entry) => ({ ...entry, journal: entry.entry_type || 'OD', accountCode: entry.account_number, label: entry.description, debit: entry.debit_amount, credit: entry.credit_amount }));
}





