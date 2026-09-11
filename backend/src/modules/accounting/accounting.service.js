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

export function getAccountingSummary() {
	return prisma.accounting_entries.findMany({ orderBy: { entry_date: 'desc' } });
}

export async function listAccountingEntries() {
	const entries = await prisma.accounting_entries.findMany({ orderBy: { entry_date: 'desc' } });
	return entries.map((entry) => ({ ...entry, journal: entry.entry_type || 'OD', accountCode: entry.account_number, label: entry.description, debit: entry.debit_amount, credit: entry.credit_amount }));
}





