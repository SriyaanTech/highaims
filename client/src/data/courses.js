import { PHOTOS } from './site.js';

/* Course content. Slugs must match server/src/config.js */
export const COURSES = {
  'preparing-meo-class-1': {
    title: 'MEO Class 1 Preparation',
    short: 'MEO Class 1',
    badge: 'Class 1',
    level: 'Management Level',
    cat: 'meo',
    image: PHOTOS.controlRoom,
    summary: "Chief Engineer CoC. Written papers and the oral exam, with focus on management, regulations and the surveyor's line of questioning.",
    intro: 'The Class 1 certificate is the top of the engineering ladder. Our programme covers the written papers and the oral exam, taught by chief engineers and surveyors who know what the MMD expects from a Chief Engineer candidate.',
    covers: ['Function-wise preparation for the written papers', 'Management, regulations and ship operations', 'Mock oral interviews conducted by surveyors', 'Guidance on CoC documentation'],
  },
  'preparing-meo-class-2': {
    title: 'MEO Class 2 Preparation',
    short: 'MEO Class 2',
    badge: 'Class 2',
    level: 'Management Level',
    cat: 'meo',
    image: PHOTOS.machinery,
    summary: 'Second Engineer CoC. Strong fundamentals in motor, electrical and safety, built up for both the written and oral rounds.',
    intro: 'Class 2 is where the theory gets deep. We build your fundamentals topic by topic, then test them with exam-pattern papers and mock orals until you are ready for the real thing.',
    covers: ['Concept-first teaching of each subject', 'Regular exam-pattern mock tests', 'One-to-one doubt-clearing sessions', 'Mock oral interviews'],
  },
  'preparing-meo-class-4': {
    title: 'MEO Class 4 Preparation',
    short: 'MEO Class 4',
    badge: 'Class 4',
    level: 'Operational Level',
    cat: 'meo',
    image: PHOTOS.pipes,
    summary: 'Your first CoC. We walk you through the exam pattern, the paperwork and the orals step by step.',
    intro: 'Your first certificate of competency can feel overwhelming. We explain the exam pattern and the paperwork, then prepare you for the written and oral rounds one step at a time.',
    covers: ['Walkthrough of the exam pattern and process', 'Help with documentation', 'Practice question bank and mock tests', 'Oral confidence building'],
  },
  'eto-coaching-classes': {
    title: 'ETO Coaching Classes',
    short: 'ETO',
    badge: 'ETO',
    level: 'Electro-Technical',
    cat: 'eto',
    image: PHOTOS.machineClose,
    summary: 'For Electro-Technical Officers preparing for their CoC, covering shipboard electrical, electronics and automation.',
    intro: 'Coaching for Electro-Technical Officers, focused on shipboard electrical systems, electronics and automation, with mock tests and orals in the exam pattern.',
    covers: ['Shipboard electrical systems', 'Electronics and automation', 'Mock tests and mock orals', 'Online or in-person classes'],
  },
  'uk-preparatory-coaching': {
    title: 'UK Preparatory Coaching',
    short: 'UK CoC',
    badge: 'UK',
    level: 'International',
    cat: 'intl',
    image: PHOTOS.ship,
    summary: 'Preparation for the UK MCA CoC orals, so you arrive knowing what the examiner expects.',
    intro: 'Preparation for the UK MCA oral examination: the format, the line of questioning and plenty of mock interviews so nothing on the day is a surprise.',
    covers: ['MCA oral exam format', 'Mock interviews', 'Guidance on the process', 'Live online sessions available'],
  },
};

export const courseName = (slug) => COURSES[slug]?.title ?? slug ?? '';
