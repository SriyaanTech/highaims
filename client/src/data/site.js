/* Institute details shown across the site. Edit these. */
export const SITE = {
  name: 'High AIMS Training Center',
  short: 'HATC',
  phone: '088889797697',
  phoneTel: '088889797697',
  email: 'info@highaimstraining.in', // TODO: confirm
  hours: 'Mon – Sat, 8 AM – 5 PM', // TODO: confirm
  whatsapp: '91XXXXXXXXXX', // TODO: country code + number, no + or 0
};

export const MMD_CENTRES = ['Mumbai', 'Noida', 'Chennai', 'Kochi', 'Kolkata', 'Delhi'];

/** Free stock photos from Unsplash. Replace with your own whenever you like. */
export const unsplash = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

export const PHOTOS = {
  bridge: '1573014089159-8ee711dc5a8e',
  ship: '1592063648619-7e520034f357',
  controlRoom: '1685720543547-cc4873188c75',
  machinery: '1660543228631-3f2341090afe',
  pipes: '1652837135894-cd1d7f74588a',
  machineClose: '1660543228680-748e1abd1f9e',
  lecture: '1758270704602-9d4103704ad4',
  classroom: '1758270703813-2ecf235a6462',
  question: '1758270704851-adff797a2010',
  room: '1702255489644-392758161f1f',
};

/* Home page hero slider. Edit the text or swap the photos here. */
export const HERO_SLIDES = [
  {
    image: PHOTOS.ship,
    eyebrow: 'CoC exam preparation · Online & Offline',
    title: 'Not just a coaching centre —',
    accent: 'an ocean of knowledge.',
    lead: 'Chief engineers and surveyors preparing marine officers to clear their MMD exams in the earliest attempt, from MEO Class 4 all the way to Class 1, ETO and UK CoC.',
    cta: ['Explore Courses', '/courses'],
    cta2: ['See who passed →', '/achievers'],
  },
  {
    image: PHOTOS.controlRoom,
    eyebrow: 'MEO Class 1 · Class 2 · Class 4',
    title: 'Mock orals run the way',
    accent: 'surveyors run them.',
    lead: 'Practise in the real exam pattern with chief engineers and surveyors, until you are calm in the chair on exam day.',
    cta: ['View MEO courses', '/courses'],
    cta2: ['Talk to us →', '/contact'],
  },
  {
    image: PHOTOS.classroom,
    eyebrow: 'Live online classes',
    title: 'Learn from home or',
    accent: 'between contracts.',
    lead: 'Live classes with two-way interaction, plus study material, mock tests and help with your CoC documentation.',
    cta: ['Book a free counselling call', '/contact'],
    cta2: ['Read our blog →', '/blog'],
  },
];
