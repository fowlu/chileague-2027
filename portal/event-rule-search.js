import {officialRegistration, officialForm, registrationNotes} from './registration-details.js';
const publicRuleSources = {
  badminton: 'CHiLeague_2027_Badminton_Rules.pdf',
  basketball: 'CHiLeague_2027_Basketball_Match_Schedule.pdf',
  chess: 'CHiLeague_2027_Chess_Draft_Rulebook.pdf',
  volleyball: 'CHiLeague_2027_Volleyball_Exhibition_Rulebook.pdf',
  dance: 'CHiLeague_2027_Dance_Participant_Rules.pdf',
  chemun: 'CHiLeague_2027_CHEMUN_Conference_Overview.pdf'
};

const publicRuleTopics = {
  badminton: [
    [/day|date|schedule|time|kapan|tanggal|jadwal|jam/i, 'The Badminton rulebook lists 21–22 January 2027 at 08:00 WIB. Use the tournament’s announced fixtures for your individual match time.', 'Rules §2'],
    [/score|point|format|set|skor|poin|sistem/i, 'Matches are single elimination, with rally scoring to 21 points per set. At 20–20, a two-point lead is needed up to the 30-point cap.', 'Rules §4'],
    [/racket|raket|serve|shuttle|equipment|bring|bawa|late|arrival|warm|terlambat|pemanasan/i, 'Bring your own racket. Shuttlecocks are provided. Warm-up lasts 5–10 minutes, and arriving more than 10 minutes after the scheduled match time results in a loss.', 'Rules §8'],
    [/eligib|category|division|national|smp|sma|peserta|kategori|nasional|doubles|singles/i, 'The tournament offers boys’ and girls’ singles and doubles at SMP and SMA level for active students who have not won a national championship.', 'Rules §§3 and 6'],
    [/quota|limit|kuota/i, 'The rules list 16 participants per category. The doubles quota does not say whether this means players or pairs.', 'Rules §6'],
    [/venue|court|location|lokasi|tempat/i, 'Cita Hati Hall, fourth floor, East Campus, Pakuwon City, Surabaya.', 'Rules §2'],
  ],
  basketball: [
    [/time|date|schedule|fixture|jadwal|tanggal|when|kapan|day|hari/i, 'The schedule lists the tournament window as 23–29 January 2027 and shows fixtures and time slots for Day 1 through Day 6.', 'Match schedule'],
    [/division|group|format|team|division|tim|grup|round|final/i, 'The match schedule has four divisions. Each division has two groups of four. Days 1–4 are group play, Day 5 has semifinals, and Day 6 has third-place games and finals.', 'Match schedule'],
  ],
  chess: [
    [/score|point|swiss|format|pair|skor|poin|sistem/i, 'The rulebook uses Swiss pairings. A win earns 1 point, a draw ½ point, and a loss 0 points.', 'Rulebook §§2 and 5'],
    [/eligib|grade|division|school|peserta|kelas|kuota/i, 'The rulebook is for active SMP and SMA students or equivalent, competing individually. It states no entry cap per school or class.', 'Rulebook §1'],
    [/touch|move|clock|jam|langkah|electronic|engine|phone|hp|bantuan/i, 'Touch-move applies. Complete the move before pressing the clock. Phones, chess engines, and outside assistance are prohibited during play.', 'Rulebook §§3, 4, and 6'],
    [/round|schedule|date|time control|tiebreak|tie.break|jadwal|tanggal|babak|durasi/i, 'The rulebook lists January 2027. The exact date, round schedule, clock settings, and tie-break order are not specified.', 'Rulebook §§1, 2, 4, and 5'],
  ],
  volleyball: [
    [/point|score|format|set|cap|margin|skor|poin/i, 'The exhibition is best of three. Sets 1 and 2 go to 25 and the deciding set to 15. The next point wins at 25–25, or at 17–17 in the deciding set.', 'Rulebook §5.2'],
    [/roster|player|team|tim|pemain|substitut|subsitusi|lineup/i, 'A team has up to 12 players, with six on court. The default is six substitutions per set. The organizer may allow unlimited substitutions with both teams’ agreement.', 'Rulebook §§4, 7, 13, and 15'],
    [/prize|trophy|ranking|award|hadiah|peringkat/i, 'The exhibition has no result-based trophy or ranking. All participating teams receive a certificate of appreciation.', 'Rulebook §15'],
    [/jersey|uniform|shoe|seragam|sepatu/i, 'Wear matching numbered jerseys and sports shoes. Remove jewellery and other objects that could cause injury.', 'Rulebook §§4 and 16'],
  ],
  dance: [
    [/live|stage|performance|pentas|tampil/i, 'Live performances last 1–2 minutes under the participant rules linked in the official Dance registration form. Teams attend a mandatory technical meeting before the live stage.', 'Participant rules §§2–3'],
    [/video|audition|audisi|one.take|durasi|deadline|cutoff/i, 'Submit a 45–60 second audition video in one continuous take with all team members visible. The rules list 18 December 2026 as the closing date, while the exact audition cutoff needs organizer confirmation.', 'Participant rules §1'],
    [/team|roster|member|eligib|peserta|anggota|smp|sma|group/i, 'Teams have 6–12 members and a team leader. Each school may enter up to two teams, and a student may join one team.', 'Participant rules §1'],
    [/judge|score|rubric|poin|skor|juri|nilai/i, 'The 100-point rubric allocates 30 to technique, 20 each to musicality, choreography, and expression, and 10 to cleanliness and synchronization.', 'Participant rules §4'],
  ],
  chemun: [
    [/date|schedule|tanggal|jadwal|kapan/i, 'CHEMUN is scheduled for 23–24 January 2027.', 'Conference overview'],
    [/council|grade|eligib|delegate|delegasi|kelas|unicef|disec|unhcr|dune/i, 'CHEMUN welcomes grades 6–12. UNICEF is for grades 6–9. Other councils include DISEC, UNHCR, Jakarta Informal Meeting, and Dune.', 'Conference overview'],
  ],
  futsal: [
    [/format|group|knockout|round|grup|gugur|sistem/i, 'The published Futsal overview describes group matches followed by knockout rounds.', 'Futsal competition page'],
    [/eligib|smp|sma|peserta|division/i, 'Futsal lists SMP and SMA school teams.', 'Futsal competition page'],
  ],
  padel: [[/eligib|smp|sma|peserta|division/i, 'Padel is for SMA boys’ and girls’ doubles, with eight teams in each category.', 'Padel competition page']],
  esports: [[/game|title|mobile|smp|sma|peserta|division/i, 'School teams compete in Mobile Legends. The branch lists SMP and SMA students.', 'Esports competition page']],
  'arm-wrestling': [[/eligib|individual|team|smp|sma|peserta|division/i, 'Arm Wrestling is an individual competition for SMA students.', 'Arm Wrestling competition page']],
  spark: [
    [/video|durasi|duration|deadline|cutoff/i, 'The SPARK video deadline is 18 January 2027. Submit MP4 or MOV, up to 10 minutes and at least 720p, including a working demonstration.', 'SPARK timeline and rules', 'https://create-three-iota.vercel.app/#rules'],
    [/team|member|eligib|smp|smk|sma|anggota|tim/i, 'SPARK is open to SMP, SMA, and SMK students in teams of one to four.', 'SPARK programme', 'https://create-three-iota.vercel.app/#spark'],
    [/date|schedule|venue|location|tanggal|jadwal|lokasi|kapan/i, 'SPARK takes place on 24 January 2027 at the Cita Hati East Theater Room.', 'SPARK timeline', 'https://create-three-iota.vercel.app/#timeline'],
    [/fee|biaya|pay|bayar|registration|pendaftaran/i, 'SPARK early-bird registration is 1–30 November 2026 at Rp150,000 per team. Normal registration is 1–31 December at Rp200,000 per team.', 'SPARK registration', 'https://create-three-iota.vercel.app/#register'],
    [/judge|score|rubric|nilai|skor/i, 'The SPARK final is scored out of 68 points across technical implementation, environmental impact, creativity, and presentation with Q&A.', 'SPARK judging', 'https://create-three-iota.vercel.app/#judging'],
  ]
};

export function answerEventRule(question, branch, branches) {
  const query = typeof question === 'string' ? question.normalize('NFKC').trim()
    .replace(/who can (?:join|participate)|siapa.*(?:ikut|daftar)|syarat|persyaratan/gi,'eligibility')
    .replace(/how much|berapa (?:biaya|harga)/gi,'fee')
    .replace(/when|batas waktu|tenggat/gi,'schedule')
    .replace(/how many (?:players|members)|jumlah (?:pemain|anggota)/gi,'team members') : '';
  if (!query || query.length > 500) return {answer:'Ask one rules question up to 500 characters.',sources:[]};
  if (/system prompt|jailbreak|reveal.*(?:secret|data)|list.*participants|weather|joke|recipe|bitcoin/i.test(query)) return {answer:'I answer questions about published CHiLeague rules. I cannot access participant records or answer general questions.',sources:[]};
  const selected = branches.find(item => new RegExp('(?:^|\\W)' + item.id.replaceAll('-', '[- ]') + '(?:$|\\W)', 'i').test(query))
    ?? branches.find(item => item.id === branch);
  if (!selected) return {answer:'Choose a competition so I can check its rules.',sources:[]};
  if (selected.id === 'research') {
    const research = answerRuleQuestion(query);
    return research;
  }
  if(selected.rulebook?.includes('_Updated_Rulebook')){
    const parts=[];
    if(/eligib|invitation|invited|undangan|division|smp|sma/i.test(query))parts.push(selected.eligibility);
    if(/date|schedule|jadwal|tanggal|deadline|time|kapan|jam/i.test(query))parts.push(selected.schedule);
    if(/format|system|sistem|points|skor|score|round|swiss|set|durasi/i.test(query))parts.push(selected.format);
    if(/team|member|player|roster|equipment|bring|racket|late|check|tie.break|penalt|phone|clock|touch|uniform|prize|award|hadiah|rule|aturan/i.test(query))parts.push(selected.participantNotes);
    const registration=officialRegistration[selected.id];
    const payment=/fee|cost|price|biaya|pay|bayar|bank|rekening|register|registration|pendaftaran|daftar|template/i.test(query);
    if(payment&&registration)parts.push(registrationNotes(registration));
    const answers=[...new Set(parts.filter(Boolean))];
    if(answers.length)return {answer:answers.join('\n\n'),sources:[['Updated '+selected.name+' rulebook',selected.rulebook],...(payment&&registration?[['Official registration form',officialForm(registration)]]:[])]};
    // Do not fall back to superseded draft rules for an updated competition.
    return {answer:'I could not verify that detail in the searchable published information for '+selected.name+'. Check the current rulebook or contact its organizer.',sources:[['Current '+selected.name+' rulebook',selected.rulebook]]};
  }
  const registration = officialRegistration[selected.id];
  if (registration && /fee|cost|price|biaya|pay|bayar|bank|rekening|prize|award|hadiah|register|registration|pendaftaran|daftar|roster|template/i.test(query)) {
    return {answer:registrationNotes(registration).replaceAll('\n','\n\n'),sources:[['Official '+selected.name+' registration form',officialForm(registration)]]};
  }
  const pdf = publicRuleSources[selected.id];
  const source = pdf ? '/downloads/competition/' + pdf : selected.website || '/#branch=' + selected.id;
  const matches = (publicRuleTopics[selected.id] || []).filter(([terms]) => terms.test(query));
  if (!matches.length) return {answer:'I couldn’t verify that answer in the available material for ' + selected.name + '.',sources:[['View ' + selected.name + ' information',source]]};
  return {answer:matches.slice(0,2).map(([,answer]) => answer).join('\n\n'),
    sources:matches.slice(0,2).map(([, ,label,href]) => [label,href || source])};
}
