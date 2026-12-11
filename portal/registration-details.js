// Public registration information verified against the seven forms in the
// official CHiLeague registration hub on 28 November 2026.
export const officialRegistration = {
 basketball:{form:'1FAIpQLSeHKATROf4gjdGN0hpUFDgJ3bgT8hYaj4v0wbSsiubn5zBpDw',fee:'Rp400,003 per invited team',prizes:'First Rp3,500,000 · Second Rp2,000,000 · Third Rp1,500,000 · Final MVP Rp500,000',memo:'BASKET'},
 'arm-wrestling': {form:'1FAIpQLSevTmDZOHqyyAv_gYkFEL3hbdcVzPOdiIqYn8DbelxYoB_kFQ', fee:'Rp60,001', prizes:'First Rp500,000 · Second Rp300,000 · Third Rp200,000', memo:'ARMWRESTLING'},
 badminton: {form:'1FAIpQLSeJ7rGkQsSnvgUU7qMG1l9C-KIrERRxhA-235IIZ_LolikJYQ', fee:'Singles Rp150,002 per student · Doubles Rp250,002 per team', prizes:'Singles: first Rp1,000,000, second Rp750,000, third Rp500,000. Doubles: first Rp1,500,000, second Rp1,250,000, third Rp1,000,000', memo:'BADMINTON'},
 chess: {form:'1FAIpQLScUzhKpwMBc8UGom7dtYt3IPhMsNxWrXjJ5Jwd7baCw7Gm6SQ', fee:'Rp50,004 per student', prizes:'First Rp750,000 · Second Rp500,000 · Third Rp300,000', memo:'CATUR'},
 dance: {form:'1FAIpQLSeKwQGzE-jHPOQYeZx8XhSc3YGdDhN5O4_tSKPcWLcPaKE2aw', fee:'See the current official registration form for the fee and payment unit', prizes:'First Rp1,000,000 · Second Rp750,000 · Third Rp500,000', memo:'DANCE'},
 esports: {form:'1FAIpQLScKAkt_6dDsdRZOIecZJobzMH0KbaxM0IZJf9EAJGFzEu8Law', fee:'See the current official registration form for the fee and payment unit', prizes:'First Rp1,500,000 · Second Rp1,000,000 · Third Rp800,000', memo:'ESPORTS'},
 futsal: {form:'1FAIpQLSdu8JM_4FIeXhYRjLi21-qiBmkVjT2uGvfzwcjALLQXV3iX3A', fee:'Rp300,007 per team', prizes:'First Rp2,000,000 · Second Rp1,500,000 · Third Rp1,000,000', memo:'FUTSAL'},
 padel: {form:'1FAIpQLScZ_eYN7-is2N4jYo3O-EFpCnx9Iyx1P-dwKN5d6boGEFa5uw', fee:'Rp250,008 per team', prizes:'First Rp1,500,000 · Second Rp1,000,000 · Third Rp750,000', memo:'PADEL'},
};

export function officialForm(details) {
 return 'https://docs.google.com/forms/d/e/' + details.form + '/viewform';
}

export function registrationNotes(details) {
 return [
  'Registration fee: ' + details.fee + '.',
  'Awards: ' + details.prizes + '.',
  'Payment: CIMB Niaga · 800148889100 · PENDIDIKAN KRISTEN BUAH HATI.',
  'Transfer description: Registrasi_' + details.memo + '_Nama Sekolah. Replace Nama Sekolah with your school name.',
  'Complete one official form for this competition. Entry is subject to slot availability and payment verification. Submitting the form does not automatically secure a place.',
 ].join('\n');
}

export function addOfficialRegistration(branch) {
 const details = officialRegistration[branch.id];
 if (!details) return branch;
 branch.registration = officialForm(details);
 branch.participantNotes = [branch.participantNotes,registrationNotes(details)].filter(Boolean).join('\n');
 if (branch.id !== 'badminton') branch.resources.push({label:'Blank school roster and advisor confirmation (Word)',url:'https://chl-citahati-2027.netlify.app/assets/chileague-team-roster-2027.docx'});
 if (branch.id === 'dance') {
  branch.rulebook = 'https://chl-citahati-2027.netlify.app/downloads/competition/CHiLeague_2027_Dance_Participant_Rules.pdf';
  branch.format = '45–60 second audition video in one continuous take, followed by live performances lasting 1–2 minutes.';
  branch.schedule = 'Registration and video auditions: 16 November–18 December 2026. Selected teams announced 21 December 2026. Live performances are planned for 29 January 2027 for SMP and 30 January 2027 for SMA. Selected teams must send a representative to the technical meeting.';
 }
 if (branch.id === 'esports') branch.resources.push({label:'Explore SMP and SMA tournament brackets',url:'https://chl-citahati-2027.netlify.app/api/event/tournaments#bracket'});
 return branch;
}
