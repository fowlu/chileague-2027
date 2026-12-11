export const RESEARCH_VERSION = '2026-11-14';
export const RESEARCH_CATEGORIES = {
 'science-technology': 'Science & Technology',
 'social-sciences': 'Social Sciences',
};
export const APPLICATION_OPEN = Date.parse('2026-11-16T00:00:00+07:00');
export const APPLICATION_CLOSE = Date.parse('2026-12-18T23:59:59.999+07:00');
export const APPLICATION_CLOSE_LABEL = '18 December 2026, 23:59 WIB';
export const PAPER_OPEN = Date.parse('2026-12-06T00:00:00+07:00');
export const PAPER_CLOSE = Date.parse('2027-01-10T23:59:59.999+07:00');

export function normalizeResearchDraft(data = {}) {
 return {
  ...data,
  title: data.title || '',
  category: data.category || '',
  school: data.school || '',
  city: data.city || '',
  province: data.province || '',
  supervisor: data.supervisor || '',
  supervisorContact: data.supervisorContact || '',
  contact: data.contact || '',
  members: (Array.isArray(data.members) && data.members.length ? data.members : [{name:'',grade:'',school:''}])
   .map(member => ({...member, school:member.school || data.school || ''})),
  ack: data.rulebookVersion === RESEARCH_VERSION && !!data.ack,
  paymentDeclared: !!data.paymentDeclared,
 };
}

export function applicationIssues(data = {}) {
 const issues = [];
 const add = (field,message) => issues.push({field,message});
 for (const [field,label] of Object.entries({
  title:'Research title', category:'Research category', supervisor:'Research advisor',
  supervisorContact:'Advisor contact', contact:'Team Leader contact',
 })) {
  if (!String(data[field] ?? '').trim()) add(field,label + ' is required.');
 }
 if (data.category && !Object.hasOwn(RESEARCH_CATEGORIES,data.category)) add('category','Choose Science & Technology or Social Sciences.');
 if (!Array.isArray(data.members) || data.members.length < 1 || data.members.length > 2) {
  add('members','Enter individually or as a team of two students.');
 }
 for (const [index,member] of (Array.isArray(data.members) ? data.members : []).entries()) {
  if (!String(member.name ?? '').trim()) add('members','Enter the name of student ' + (index+1) + '.');
  if (!['7','8','9','10'].includes(String(member.grade))) add('members','Student ' + (index+1) + ' must be in Grade 7, 8, 9, or 10.');
  if (!String(member.school ?? '').trim()) add('members','Enter the school of student ' + (index+1) + '.');
 }
 for (const field of ['contact','supervisorContact']) {
  const value = String(data[field] ?? '').trim();
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      && !(/^\+?[\d\s().-]+$/.test(value) && value.replace(/\D/g,'').length >= 8 && value.replace(/\D/g,'').length <= 15)) {
   add(field,'Enter a valid email address or telephone / WhatsApp number.');
  }
 }
 if (!data.ack || data.rulebookVersion !== RESEARCH_VERSION) add('ack','Confirm the current official guidebook and the one-project requirement.');
 if (!data.paymentDeclared) add('paymentDeclared','Confirm the Rp200.067 transfer (Rp200.000 fee + Rp67 identification code) using the published bank instructions.');
 return issues;
}

export function revisionState(entry, now = Date.now()) {
 const open = now <= APPLICATION_CLOSE;
 const canSave = open && (!entry || ['draft','registered'].includes(entry.status));
 return {open, canSave, researchEditable:canSave, rosterLocked:!canSave, classificationLocked:!canSave, deadline:APPLICATION_CLOSE_LABEL};
}
