import prisma from '../../config/database.js';
import { Prisma } from '@prisma/client';
import { sendEmail, sendWhatsApp } from '../notifications/notification.service.js';

export const LATE_FEE_RATE = 0.10;

function dateOnly(date) {
  const value = new Date(date);
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function addMonths(date, months) {
  const value = new Date(date);
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + months, 1));
}

function dueDateForMonth(year, month, day) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
}

function formatDate(date) {
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(date));
}

function formatAmount(amount) {
  return `${Number(amount).toLocaleString('fr-FR')} FCFA`;
}

function reminderMessage(schedule, overdue = false) {
  const name = `${schedule.tenants?.first_name || ''} ${schedule.tenants?.last_name || ''}`.trim() || 'cher locataire';
  const penalty = Number(schedule.late_fee || 0);
  return overdue
    ? `Bonjour ${name}, votre loyer de ${formatAmount(schedule.amount)} arrivé à échéance le ${formatDate(schedule.due_date)} reste impayé. Une pénalité de retard de 10 %, soit ${formatAmount(penalty)}, est maintenant applicable. Merci de régulariser votre situation auprès de SIGB-CI.`
    : `Bonjour ${name}, rappel : votre loyer de ${formatAmount(schedule.amount)} arrive à échéance le ${formatDate(schedule.due_date)}. Merci de prévoir votre règlement auprès de SIGB-CI.`;
}

export async function createRentSchedule(contract) {
  const amount = Number(contract.total_amount || 0);
  if (!contract.tenant_id || amount <= 0) return { created: 0 };

  const start = dateOnly(contract.start_date);
  const end = dateOnly(contract.end_date || addMonths(start, 11));
  const dueDay = start.getUTCDate();
  let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  let created = 0;

  while (cursor <= end) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth() + 1;
    const dueDate = dueDateForMonth(year, month - 1, dueDay);
    await prisma.payment_periods.upsert({
      where: { contract_id_year_month: { contract_id: contract.id, year, month } },
      create: {
        contract_id: contract.id,
        tenant_id: contract.tenant_id,
        property_id: contract.property_id || null,
        month,
        year,
        due_date: dueDate,
        amount: new Prisma.Decimal(amount),
        status: 'pending'
      },
      update: {
        tenant_id: contract.tenant_id,
        property_id: contract.property_id || null,
        due_date: dueDate,
        amount: new Prisma.Decimal(amount)
      }
    });
    created += 1;
    cursor = addMonths(cursor, 1);
  }

  return { created };
}

async function sendReminder(schedule, type, overdue, customMessage = null) {
  const message = customMessage || reminderMessage(schedule, overdue);
  const results = await Promise.allSettled([
    schedule.tenants?.email ? sendEmail({ to: schedule.tenants.email, subject: overdue ? 'Relance de loyer impayé - SIGB-CI' : 'Rappel de loyer - SIGB-CI', text: message, html: `<p>${message.replace(/\n/g, '<br>')}</p>` }) : Promise.resolve(null),
    schedule.tenants?.phone ? sendWhatsApp({ to: schedule.tenants.phone, body: message }) : Promise.resolve(null)
  ]);
  const sentVia = results.filter((result) => result.status === 'fulfilled' && result.value).map((_result, index) => index === 0 ? 'email' : 'whatsapp').join(',') || 'none';
  const status = results.some((result) => result.status === 'fulfilled' && result.value) ? 'sent' : 'failed';
  const data = {
    payment_period_id: schedule.id,
    tenant_id: schedule.tenant_id,
    property_id: schedule.property_id,
    reminder_type: type,
    sent_via: sentVia,
    message,
    status
  };
  await prisma.reminders.upsert({
    where: { payment_period_id_reminder_type: { payment_period_id: schedule.id, reminder_type: type } },
    create: data,
    update: { sent_via: sentVia, message, status, sent_at: new Date() }
  });
  return { sentVia, status };
}

/**
 * Envoi manuel d'une relance (email + WhatsApp) pour une échéance impayée,
 * avec rappel de la pénalité de retard de 10 % applicable à partir du 5 du mois.
 */
export async function sendManualOverdueReminder(paymentPeriodId) {
  const schedule = await prisma.payment_periods.findUnique({
    where: { id: String(paymentPeriodId) },
    include: { tenants: { select: { first_name: true, last_name: true, email: true, phone: true } } }
  });
  if (!schedule) throw new Error('Échéance introuvable');
  if (schedule.is_paid) throw new Error('Cette échéance est déjà réglée');

  const lateFee = Number(schedule.late_fee || 0) > 0
    ? schedule.late_fee
    : new Prisma.Decimal(Number(schedule.amount) * LATE_FEE_RATE);

  const { sentVia, status } = await sendReminder({ ...schedule, late_fee: lateFee }, 'manual_overdue', true);
  return { sentVia, status };
}

function isConsecutiveMonth(previous, next) {
  return (previous.year === next.year && previous.month + 1 === next.month) ||
    (next.year === previous.year + 1 && previous.month === 12 && next.month === 1);
}

function advanceEndingMessage(schedule) {
  const name = `${schedule.tenants?.first_name || ''} ${schedule.tenants?.last_name || ''}`.trim() || 'cher locataire';
  const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date(schedule.year, schedule.month - 1, 1));
  return `Bonjour ${name}, votre avance sur loyer couvre jusqu'au mois de ${monthName} ${schedule.year} inclus. À partir du mois prochain, vous devrez régler votre loyer normalement, sous peine d'une pénalité de retard de 10 % applicable à partir du 5 du mois. Merci de vous rapprocher de SIGB-CI pour organiser votre prochain règlement.`;
}

/**
 * Repère les locataires dont l'avance sur loyer (plusieurs mois payés d'avance)
 * arrive à son terme ce mois-ci : le mois en cours est payé mais pas le suivant,
 * après au moins 2 mois consécutifs réglés d'avance.
 */
export async function getAdvanceEndingTenants(referenceDate = new Date()) {
  const today = dateOnly(referenceDate);
  const currentYear = today.getUTCFullYear();
  const currentMonth = today.getUTCMonth() + 1;

  const periods = await prisma.payment_periods.findMany({
    where: { contract_id: { not: null } },
    include: {
      tenants: { select: { first_name: true, last_name: true, email: true, phone: true } },
      contracts: { select: { reference: true } },
      properties: { select: { reference: true, address: true } }
    },
    orderBy: [{ contract_id: 'asc' }, { year: 'asc' }, { month: 'asc' }]
  });

  const byContract = new Map();
  for (const period of periods) {
    if (!byContract.has(period.contract_id)) byContract.set(period.contract_id, []);
    byContract.get(period.contract_id).push(period);
  }

  const results = [];
  for (const list of byContract.values()) {
    const idx = list.findIndex((p) => p.year === currentYear && p.month === currentMonth);
    if (idx === -1 || !list[idx].is_paid) continue;

    const next = list[idx + 1];
    if (next && next.is_paid) continue; // encore couvert le mois prochain

    let backCount = 1;
    let cursor = idx;
    while (cursor > 0 && list[cursor - 1].is_paid && isConsecutiveMonth(list[cursor - 1], list[cursor])) {
      backCount += 1;
      cursor -= 1;
    }

    if (backCount >= 2) {
      results.push({ ...list[idx], monthsCovered: backCount });
    }
  }

  return results;
}

export async function sendAdvanceEndingReminder(paymentPeriodId) {
  const schedule = await prisma.payment_periods.findUnique({
    where: { id: String(paymentPeriodId) },
    include: { tenants: { select: { first_name: true, last_name: true, email: true, phone: true } } }
  });
  if (!schedule) throw new Error('Échéance introuvable');

  const message = advanceEndingMessage(schedule);
  const { sentVia, status } = await sendReminder(schedule, 'advance_ending', false, message);
  return { sentVia, status };
}

export async function processRentSchedules(referenceDate = new Date()) {
  const today = dateOnly(referenceDate);
  const schedules = await prisma.payment_periods.findMany({
    where: { is_paid: false, due_date: { not: null } },
    include: { tenants: { select: { first_name: true, last_name: true, email: true, phone: true } } }
  });
  let overdue = 0;
  let reminders = 0;

  for (const schedule of schedules) {
    const dueDate = dateOnly(schedule.due_date);
    const daysUntilDue = Math.round((dueDate - today) / 86400000);
    let current = schedule;

    if (daysUntilDue < 0 && schedule.status !== 'overdue') {
      const lateFee = new Prisma.Decimal(Number(schedule.amount) * LATE_FEE_RATE);
      current = await prisma.payment_periods.update({
        where: { id: schedule.id },
        data: { status: 'overdue', late_fee: lateFee }
      });
      overdue += 1;
    }

    if (daysUntilDue === 5 || daysUntilDue === -1) {
      const type = daysUntilDue === 5 ? 'rent_due_minus_5' : 'rent_late_plus_1';
      const existing = await prisma.reminders.findUnique({ where: { payment_period_id_reminder_type: { payment_period_id: schedule.id, reminder_type: type } } });
      if (!existing) {
        await sendReminder({ ...schedule, ...current }, type, daysUntilDue === -1);
        reminders += 1;
      }
    }
  }

  return { overdue, reminders };
}

export async function listRentSchedules(filters = {}) {
  return prisma.payment_periods.findMany({
    where: {
      ...(filters.contractId ? { contract_id: String(filters.contractId) } : {}),
      ...(filters.status ? { status: filters.status } : {})
    },
    include: {
      tenants: { select: { first_name: true, last_name: true, phone: true, email: true } },
      contracts: { select: { reference: true } },
      properties: { select: { reference: true, address: true } },
      reminders: { orderBy: { sent_at: 'desc' }, take: 3 }
    },
    orderBy: { due_date: 'asc' }
  });
}

export async function getRentDashboard(filters = {}) {
  const schedules = await listRentSchedules(filters);
  const totalDue = schedules.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalLateFees = schedules.reduce((sum, item) => sum + Number(item.late_fee || 0), 0);
  const paid = schedules.filter((item) => item.is_paid);
  const overdue = schedules.filter((item) => item.status === 'overdue');
  const paidAmount = paid.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return {
    totalSchedules: schedules.length,
    paidSchedules: paid.length,
    pendingSchedules: schedules.filter((item) => !item.is_paid && item.status !== 'overdue').length,
    overdueSchedules: overdue.length,
    totalDue,
    paidAmount,
    outstandingAmount: Math.max(totalDue - paidAmount, 0),
    lateFees: totalLateFees,
    collectionRate: totalDue ? Number(((paidAmount / totalDue) * 100).toFixed(2)) : 0,
    schedules
  };
}