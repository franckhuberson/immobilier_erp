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

async function sendReminder(schedule, type, overdue) {
  const message = reminderMessage(schedule, overdue);
  const results = await Promise.allSettled([
    schedule.tenants?.email ? sendEmail({ to: schedule.tenants.email, subject: overdue ? 'Relance de loyer impayé - SIGB-CI' : 'Rappel de loyer - SIGB-CI', text: message, html: `<p>${message.replace(/\n/g, '<br>')}</p>` }) : Promise.resolve(null),
    schedule.tenants?.phone ? sendWhatsApp({ to: schedule.tenants.phone, body: message }) : Promise.resolve(null)
  ]);
  const sentVia = results.filter((result) => result.status === 'fulfilled' && result.value).map((_result, index) => index === 0 ? 'email' : 'whatsapp').join(',') || 'none';
  await prisma.reminders.create({
    data: {
      payment_period_id: schedule.id,
      tenant_id: schedule.tenant_id,
      property_id: schedule.property_id,
      reminder_type: type,
      sent_via: sentVia,
      message,
      status: results.some((result) => result.status === 'fulfilled' && result.value) ? 'sent' : 'failed'
    }
  });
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
      properties: { select: { reference: true, address: true } }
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