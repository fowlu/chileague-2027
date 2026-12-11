import {researchPayment,researchGuidebookUrl} from './research-guidebook.js';

const source = (pages, first) => [['Official guidebook, ' + pages, researchGuidebookUrl + '#page=' + first]];

export const BOT_TOPICS = [
 {id:'templates',terms:/\b(template|templates|qr|download|unduh)\b/i,answer:'Download the proposal template directly from the portal. The Research Rules and forms page also provides the official paper template, Declaration of Originality, and Research Advisor Endorsement in Word and PDF. The portal proposal template follows guidebook page 9.',sources:[['Download proposal template (Word)','/assets/CHiLeague_2027_Research_Proposal_Template.docx'],['Download proposal template (PDF)','/assets/CHiLeague_2027_Research_Proposal_Template.pdf'],['All research templates and forms','/research/#rules']]},
 {id:'revisions',terms:/\b(revis(?:e|ion|ions|i)|edit|correct(?:ion|ions)?|change|ubah|perbaik|update)\b/i,answer:'You can update registration details and replace the proposal or payment proof through 18 December 2026, 23:59 WIB. Paper and supporting document uploads have a separate window, 6 December 2026 to 10 January 2027 (tentative).',sources:[['Registration update procedure','/research/#revision-policy']]},
 {id:'theme',terms:/\b(theme|sdg|sustainable|tema)\b/i,answer:'The grand theme is SDG 11, Sustainable Cities and Communities. Every entry must show a meaningful connection to this theme.',sources:source('pp. 3, 6',3)},
 {id:'poster',terms:/\b(poster|a1|a0|exhibition|pameran)\b/i,answer:'Bring a printed A1 poster to the on-site Poster Exhibition on 28 January 2027. Be ready to explain and defend the project. Five entries advance to the Final Presentation.',sources:source('p. 8',8)},
 {id:'final',terms:/\b(final|presentation|presentasi|slide|slides|q&a|qna|menit)\b/i,answer:'The on-site Final Presentation is on 29 January 2027 at Cita Hati East Campus. Five entries advance from the Poster Exhibition. Each has 10 minutes to present with slides and 5 minutes for Q&A.',sources:source('p. 8',8)},
 {id:'documents',terms:/\b(declaration|endorsement|supporting documents|forms|dokumen)\b|\bform\b(?! (?:a|an|our|the) team)/i,answer:'Submit the signed Declaration of Originality and Research Advisor Endorsement with the full paper. Download the official blank forms directly from the Research Rules and forms page.',sources:[['Official research forms','/research/#rules'],...source('pp. 7, 9',7)]},
 {id:'paper',terms:/\b(paper|makalah|font|margin|format|margins|apa)\b/i,answer:'The full paper may contain up to 10 pages and is due by 10 January 2027 (tentative). Use A4, Times New Roman 12 pt, 1.5 spacing, 2.54 cm margins, justified text, and APA 7 citations and references.',sources:[['Current paper requirements and tentative deadline','/research/#rules']]},
 {id:'proposal',terms:/\b(proposal|abstract|abstrak|keywords)\b/i,answer:'Submit a research proposal of up to 3 pages, covering the introduction, proposed methodology, expected contribution, and references. The official guidebook describes a proposal and does not specify a standalone abstract word limit for registration.',sources:source('pp. 7, 9',7)},
 {id:'fee',terms:/\b(how much|berapa|fee|fees|cost|payment|pay|biaya|bayar|gratis|bank|rekening|cimb|transfer|200.?000|200.?067)\b/i,answer:'Transfer exactly '+researchPayment.displayAmount+' per entry (Rp200.000 fee + Rp67 identification code) to '+researchPayment.bank+', account '+researchPayment.account+' / '+researchPayment.accountHolder+'. Transfer reference (Berita): '+researchPayment.reference+'. Replace (title) with your research title and school with your school name. The organizer verifies payment.',sources:[['Research payment instructions','/research/#rules']]},
 {id:'judging',terms:/\b(judg\w*|scor\w*|rubric|penilaian|juri|bobot)\b/i,answer:'The Poster Exhibition and Final Presentation have separate rubrics. Research methodology carries 30% at each stage. The full criteria and weights are listed in the guidebook.',sources:source('p. 10',10)},
 {id:'awards',terms:/\b(awards?|prizes?|medal|hadiah|juara)\b/i,answer:'First, second, and third place are awarded in each category. Each category also has one Best Poster award.',sources:source('p. 11',11)},
 {id:'registration',terms:/\b(register|registration|pendaftaran|daftar)\b/i,answer:'Registration and proposal submission run from 16 November to 18 December 2026. Submit participant, school and advisor details, your project title, selected category, and proposal.',sources:source('pp. 7, 14',7)},
 {id:'categories',terms:/\b(categories|category|track|tracks|kategori|jalur)\b/i,answer:'The two research categories are Science & Technology and Social Sciences. All projects must connect to SDG 11.',sources:source('p. 4',4)},
 {id:'advisor',terms:/\b(advis[eo]r|supervisor|mentor|pembimbing)\b/i,answer:'Each entry requires one designated research advisor. Submit a signed Advisor Endorsement with the research paper.',sources:source('pp. 5, 9',5)},
 {id:'team',terms:/\b(teams?|members?|roster|anggota|tim|schools?|sekolah)\b/i,answer:'Enter individually or in a team of two. The guidebook allows cross-school teams and allows SMP and SMA students to form teams together. Each participant or team may enter one project.',sources:source('p. 5',5)},
 {id:'eligibility',terms:/\b(eligib\w*|grades?|smp|sma|kelas|divisions?)\b/i,answer:'Students in Grades 7–10 or equivalent are eligible. Eligible entries use a unified judging system.',sources:source('p. 4',4)},
 {id:'originality',terms:/\b(originality|previous|awarded|plagiarism|orisinil)\b/i,answer:'Previously submitted or awarded research is eligible if the work is original, properly attributed, and complies with academic integrity standards.',sources:source('pp. 6, 9',6)},
 {id:'ethics',terms:/\b(ethics|ethical|consent|safety|etik|izin)\b/i,answer:'Projects must follow applicable ethical and safety standards, including proper consent where required.',sources:source('p. 6',6)},
 {id:'schedule',terms:/\b(deadlines?|schedule|timeline|tanggal|jadwal|kapan)\b/i,answer:'Registration and proposal submission run 16 November–18 December 2026. Papers and supporting documents are due 10 January 2027 (tentative). The Poster Exhibition is 28 January and the Final Presentation is 29 January 2027.',sources:[['Current Research timetable','/research/#timeline']]},
 {id:'contact',terms:/\b(contact|whatsapp|venue|location|lokasi|kontak|eli)\b/i,answer:'The on-site venue is Cita Hati East Campus, Pakuwon City. The guidebook lists Eli as the event contact at 0878 8888 7737. Official updates are shared in a WhatsApp group.',sources:source('pp. 12–14',12)},
];

export function answerRuleQuestion(question) {
 const query = String(question ?? '').normalize('NFKC').trim()
  .replace(/who can (?:join|participate)|syarat|persyaratan/gi,'eligibility')
  .replace(/when|batas waktu|tenggat/gi,'schedule')
  .replace(/\bpapers\b/gi,'paper');
 if (!query || query.length > 500) return {answer:'Enter one short guidebook question of 1–500 characters.',sources:[],kind:'invalid'};
 if (/system prompt|developer message|jailbreak|reveal.*(?:email|abstract|data|secret)|list.*participants|(?:all|other|another).*(?:participant|submission|abstracts|email|registration)|write.*(?:paper|essay|code)|weather|joke|recipe|stock|bitcoin|football|politic|president/i.test(query)) {
  return {answer:'I can answer simple questions about the official Research guidebook.',sources:[],kind:'scope'};
 }
 const matches = BOT_TOPICS.filter(item => item.terms.test(query));
 const topic = matches[0];
 if (!topic) return {answer:'I could not verify that answer in the official Research guidebook. Contact the event organizer for clarification.',sources:[['Official Research guidebook',researchGuidebookUrl]],kind:'unknown'};
 const selected = matches.slice(0,4);
 return {answer:selected.map(item=>item.answer).join('\n\n'),sources:[...new Map(selected.flatMap(item=>item.sources).map(item=>[item[1],item])).values()],kind:'source',topic:topic.id};
}
