export const SUBJECTS = ['Maths', 'Science', 'English', 'Hindi', 'SST', 'Computer'] as const;
export type Subject = typeof SUBJECTS[number];
export type Entry = { id: string; date: string; subject: Subject; minutes: number; confidence: number; order: number };
export type StudyData = { entries: Entry[]; goal: number; exam: string };
export const STORAGE_KEY = 'studysprint-v1';
export function dateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function dayNumber(date: string): number {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}
export function offsetDate(date: string, offset: number): string {
  const d = new Date(dayNumber(date) * 86400000);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
export function validateEntry(date: string, minutes: string, today: string): string {
  if (!date || !minutes.trim()) return 'Fill Date and Minutes!';
  if (!Number.isFinite(Number(minutes)) || Number(minutes) <= 0) return 'Minutes cannot be 0 or negative!';
  if (date > today) return 'Future date not allowed!';
  return '';
}
export function validateGoal(value: string): string {
  return !value.trim() || !Number.isFinite(Number(value)) || Number(value) <= 0 ? 'Enter a weekly goal greater than 0 hours!' : '';
}
export function initialData(today: string): StudyData {
  return { goal: 10, exam: '', entries: [
    { id: 'sample-maths', date: today, subject: 'Maths', minutes: 45, confidence: 3, order: 1 },
    { id: 'sample-science', date: today, subject: 'Science', minutes: 30, confidence: 2, order: 2 },
    { id: 'sample-english', date: offsetDate(today, -1), subject: 'English', minutes: 40, confidence: 4, order: 3 },
  ] };
}
export function summarize(entries: Entry[], goal: number, today: string) {
  const recent = entries.filter(e => e.date <= today && e.date >= offsetDate(today, -6));
  const minutes = recent.reduce((sum, e) => sum + e.minutes, 0);
  const weakest = entries.reduce<Entry | null>((low, e) => !low || e.confidence < low.confidence ? e : low, null);
  const short = Math.max(0, goal - minutes / 60);
  const percentage = goal > 0 ? Math.round(minutes / (goal * 60) * 100) : 0;
  const chart = SUBJECTS.map(subject => ({ subject, minutes: recent.filter(e => e.subject === subject).reduce((sum, e) => sum + e.minutes, 0) })).filter(s => s.minutes > 0).sort((a,b) => b.minutes - a.minutes);
  const days = new Set(entries.map(e => e.date));
  let streak = 0;
  while (days.has(offsetDate(today, -streak))) streak++;
  const revision = SUBJECTS.flatMap(subject => {
    const dates = entries.filter(e => e.subject === subject && e.date <= today).map(e => e.date).sort().reverse();
    const last = dates[0];
    if (!last) return [`You have never studied ${subject}. Time to revise it!`];
    const elapsed = dayNumber(today) - dayNumber(last);
    return elapsed >= 3 ? [`You haven't studied ${subject} for ${elapsed} days. Time to revise it!`] : [];
  });
  const goalMessage = short === 0 ? 'Goal Achieved!' : `You're ${short.toFixed(1)} hours short of this week's target.`;
  const coach = weakest ? `Your weakest subject is ${weakest.subject} (confidence ${weakest.confidence}). Study ${weakest.subject} for 30 minutes today. ${short === 0 ? 'You reached your weekly goal. Keep it up!' : `You still need ${short.toFixed(1)}h to reach your goal.`}` : `Add a study entry to discover your weakest subject and a personalized revision plan. ${short === 0 ? 'Goal Achieved!' : `You still need ${short.toFixed(1)}h to reach your goal.`}`;
  return { minutes, weakest, short, percentage, chart, streak, revision, goalMessage, coach };
}
export function filterEntries(entries: Entry[], q = '', subject = '', from = '', to = '') {
  return entries.filter(e => e.subject.toLowerCase().includes(q.toLowerCase()) && (!subject || e.subject === subject) && (!from || e.date >= from) && (!to || e.date <= to)).sort((a,b) => b.date.localeCompare(a.date) || b.order - a.order);
}
export function examMessage(exam: string, today: string): string {
  if (!exam) return 'Set exam date';
  const days = dayNumber(exam) - dayNumber(today);
  return days < 0 ? 'Exam date passed' : days === 0 ? 'Exam is today!' : `${days} days left`;
}
