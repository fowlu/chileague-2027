import {updatedBranchDetails} from './updated-branches.js';
import {addOfficialRegistration} from './registration-details.js';
const eastCampus = 'Cita Hati Christian School East Campus, Surabaya';

function eventBranch(id, name, category, description, details = {}) {
  return {
    id, name, category, description, eligibility: '', schedule: '', location: eastCampus, format: '', participantNotes: '',
    website: '', registration: '', rulebook: '', consent: '', resources: [], staff: '', ...details
  };
}

// The 12 names follow the fixed schedule workbook. Branch details come from the
// proposal and branch files. Empty strings represent information awaiting publication.
export const eventDefaults = {
  title: 'CHiLeague 2027',
  dates: '22–30 January 2027 · Planned event dates',
  about: 'CHiLeague is Cita Hati Christian School’s biennial interschool event for junior and senior secondary students. Its programme includes sports, games, dance and research. CHEMUN, the school’s Model United Nations conference, runs alongside CHiLeague. SPARK is also listed on the programme. Each branch has its own entry requirements.',
  announcement: '',
  categories: ['Sports & Games', 'Arts & Performance', 'Academics'],
  branches: [
    eventBranch('basketball', 'Basketball', '0', 'An interschool basketball tournament with separate junior and senior divisions.', {
      eligibility: 'Invitation only. Only schools and participants invited by the Basketball organizers may join. SMP boys, SMP girls, SMA boys and SMA girls.',
      schedule: '23–29 January 2027.'
    }),
    eventBranch('badminton', 'Badminton', '0', 'Badminton singles and doubles across junior and senior divisions.', {
      eligibility: 'Boys’ and girls’ singles and doubles for SMP and SMA students.',
      schedule: 'Play starts at 08:00 WIB on both competition days.',
      location: 'SSE Hall, fourth floor, Cita Hati East Campus.'
    }),
    eventBranch('futsal', 'Futsal', '0', 'An interschool futsal tournament with group matches followed by knockout rounds.', {
      eligibility: 'SMP and SMA school teams.'
    }),
    eventBranch('volleyball', 'Volleyball', '0', 'A friendly volleyball exhibition in a best-of-three format.', {
      eligibility: 'Up to 12 players per team, with six on court.'
    }),
    eventBranch('padel', 'Padel', '0', 'The CHiLeague interschool padel competition.', {
      eligibility: 'SMP and SMA students.'
    }),
    eventBranch('esports', 'Esports', '0', 'School teams compete in Mobile Legends.', {
      eligibility: 'SMP and SMA students.'
    }),
    eventBranch('arm-wrestling', 'Arm Wrestling', '0', 'An individual arm wrestling competition for senior secondary students.', {
      eligibility: 'SMA students.'
    }),
    eventBranch('chess', 'Chess', '0', 'An individual chess competition using Swiss-system pairings.', {
      eligibility: 'Active SMP and SMA students or equivalent.',
      schedule: 'January 2027.'
    }),
    eventBranch('dance', 'Dance', '1', 'A school dance competition with video auditions and live performances.', {
      eligibility: 'SMP and SMA students in teams of 6–12.'
    }),
    eventBranch('research', 'Research', '2', 'Explore Sustainable Cities and Communities (SDG 11) through Science & Technology or Social Sciences.', {
      website: '/research/',
      rulebook: 'https://chl-citahati-2027.netlify.app/guidebooks/CHiLeague_2027_Research_Official_Guidebook.pdf',
      eligibility: 'Grades 7–10 or equivalent. Individual entries or teams of two.',
      schedule: 'Registration: 16 November–18 December 2026. Poster Exhibition: 28 January 2027. Final Presentation: 29 January 2027.',
      location: 'Cita Hati East Campus, Surabaya.'
    }),
    eventBranch('chemun', 'CHEMUN', '2', 'Cita Hati Model United Nations is a companion conference. Students represent delegations, debate international issues and work toward resolutions.'),
    eventBranch('spark', 'SPARK', '2', 'A student innovation competition for environmental solutions using robotics, automation, or engineering.', {
      eligibility: 'SMP, SMA, and SMK students in teams of one to four.',
      schedule: '24 January 2027.',
      location: 'Cita Hati East Theater Room.'
    })
  ]
};

eventDefaults.branches.forEach(addOfficialRegistration);
for(const branch of eventDefaults.branches)Object.assign(branch,updatedBranchDetails[branch.id]||{});

function eventString(value, limit, required = false) {
  if (typeof value !== 'string' || value.trim().length > limit || (required && !value.trim())) {
    throw new Error('Complete the required fields and respect their length limits.');
  }
  return value.trim();
}

function eventUrl(value, kind) {
  const raw = eventString(value, 1600);
  if (!raw) return '';
  if(kind==='image'&&/^\/api\/event\/files\/[a-zA-Z0-9-]+$/.test(raw))return raw;
  let url;
  try { url = new URL(raw); } catch { throw new Error('Enter a complete HTTPS resource link.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw new Error('Use HTTPS resource links without credentials.');
  }
  if (kind !== 'staff' && url.hostname === 'docs.google.com' && /\/forms\//.test(url.pathname)
      && !/\/viewform\/?$/.test(url.pathname)) {
    throw new Error('Use the Google Form responder link for participant resources.');
  }
  if (kind !== 'staff' && /\/(?:edit|formResponse|analytics)\/?$/.test(url.pathname) && kind === 'registration') {
    throw new Error('Use the participant registration link.');
  }
  return url.href;
}

export function validateEventContent(data) {
  if (!data || !Array.isArray(data.categories) || data.categories.length !== 3
      || !Array.isArray(data.branches) || !data.branches.length || data.branches.length > 12) {
    throw new Error('Provide three category slots and between one and twelve branches.');
  }
  const categories = data.categories.map(value => eventString(value, 60));
  const populated = categories.filter(Boolean);
  if (new Set(populated.map(value => value.toLowerCase())).size !== populated.length) {
    throw new Error('Use distinct category names.');
  }
  const ids = new Set();
  const names = new Set();
  const branches = data.branches.map(branch => {
    const id = eventString(branch?.id, 72, true);
    const name = eventString(branch.name, 100, true);
    const category = eventString(branch.category, 1);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || ids.has(id) || names.has(name.toLowerCase())) {
      throw new Error('Each branch must have a distinct name and identifier.');
    }
    if (category && (!/^[0-2]$/.test(category) || !categories[Number(category)])) {
      throw new Error('Name the category before assigning branches to it.');
    }
    ids.add(id);
    names.add(name.toLowerCase());
    const resources = branch.resources ?? [];
    if (!Array.isArray(resources) || resources.length > 8) throw new Error('Each branch may have up to eight additional resource links.');
    return {
      id, name, category,
      backgroundImage:eventUrl(branch.backgroundImage||'','image'),
      headerImage:eventUrl(branch.headerImage||'','image'),
      overviewImage:eventUrl(branch.overviewImage||'','image'),
      backgroundMode:['repeat','cover'].includes(branch.backgroundMode)?branch.backgroundMode:'repeat',
      contentLayout: ['original','cards','split','stacked'].includes(branch.contentLayout)?branch.contentLayout:'original',
      tabs: (()=>{const tabs=branch.tabs||[];if(!Array.isArray(tabs)||tabs.length>8)throw Error('Use up to eight custom tabs.');return tabs.map((t,i)=>({id:'custom-'+i,title:eventString(t.title,70,true),body:eventString(t.body||'',6000),image:eventUrl(t.image||'','image'),caption:eventString(t.caption||'',300)}));})(),
      layout: ['standard','image-left','stacked'].includes(branch.layout)?branch.layout:'standard',
      banner: ["chileague-arm-wrestling-banner-2027-v2.png","chileague-dance-banner-2027-v2.png","chileague-spark-banner-2027-v2.png","chileague-research-banner-2027-v2.png","chileague-research-banner-2027.png","chileague-spark-banner-2027.png","chileague-chemun-banner-2027.png","chileague-chess-banner-2027.png","jose-basketball-2027.png","jose-badminton-2027.png","jose-futsal-2027.png","jose-volleyball-2027.png","jose-padel-2027.png","jose-esports-2027.png",'','school-sports.webp','school-arts.jpg','research-microscopy.jpg','research-experiment.webp','badminton-banner-v2.jpg','campus.png'].includes(branch.banner||'')?(branch.banner||''):'',
      description: eventString(branch.description, 1600),
      eligibility: eventString(branch.eligibility, 1000),
      schedule: eventString(branch.schedule, 1000),
      location: eventString(branch.location, 400),
      format: eventString(branch.format ?? '', 1000),
      participantNotes: eventString(branch.participantNotes ?? '', 1600),
      website: id === 'research' && branch.website === '/research/' ? '/research/' : eventUrl(branch.website ?? '', 'website'),
      registration: eventUrl(branch.registration, 'registration'),
      rulebook: eventUrl(branch.rulebook, 'rulebook'),
      consent: eventUrl(branch.consent, 'consent'),
      resources: resources.map(resource => ({
        label: eventString(resource?.label, 100, true),
        url: eventUrl(eventString(resource?.url, 1600, true), 'resource')
      })),
      staff: eventUrl(branch.staff, 'staff')
    };
  });
  if (!ids.has('research')) throw new Error('The Research branch is required.');
  return {
    title: eventString(data.title, 100, true),
    dates: eventString(data.dates ?? '', 140),
    about: eventString(data.about, 1800, true),
    announcement: eventString(data.announcement, 750),
    categories, branches
  };
}
