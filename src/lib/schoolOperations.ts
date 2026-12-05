import { z } from 'zod';

export const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'sick', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUSES[number];
export const feeEntrySchema = z.object({
  student_id: z.string().uuid(), academic_year_id: z.string().uuid(),
  term: z.enum(['Term 1', 'Term 2', 'Term 3']), kind: z.enum(['charge', 'payment']),
  amount: z.number().finite().positive('Amount must be greater than zero'),
  reference: z.string().trim().min(1).max(100),
  method: z.enum(['Cash', 'Bank', 'Mobile money', 'Invoice']),
});
export function feeSummary(entries: { kind: string; amount: number }[]) {
  const charges = entries.filter(e => e.kind === 'charge').reduce((sum, e) => sum + Number(e.amount), 0);
  const payments = entries.filter(e => e.kind === 'payment').reduce((sum, e) => sum + Number(e.amount), 0);
  return { charges, payments, balance: charges - payments, collection: charges ? Math.round(payments / charges * 100) : null };
}
export function attendanceSummary(rows: { status: string }[]) {
  const present = rows.filter(r => r.status === 'present').length;
  const late = rows.filter(r => r.status === 'late').length;
  return { present, late, absent: rows.filter(r => r.status === 'absent').length,
    rate: rows.length ? Math.round((present + late) / rows.length * 1000) / 10 : null };
}
export function schoolDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kampala', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function money(value: number) { return `UGX ${Number(value).toLocaleString('en-UG', { maximumFractionDigits: 2 })}`; }
export const guardianSchema = z.object({ student_id: z.string().uuid(), guardian_name: z.string().trim().min(1).max(120),
  phone: z.string().regex(/^\+[1-9][0-9]{7,14}$/, 'Use an international phone number, e.g. +256…'),
  email: z.union([z.string().email(), z.literal('')]).optional() });