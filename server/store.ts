import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { PortfolioData, PublicPortfolioData, SectionKey } from '../src/types/portfolio.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'portfolio.db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  'hero',
  'about',
  'education',
  'skills',
  'projects',
  'achievements',
  'certificates',
  'experience',
  'learning',
  'goals',
  'resume',
  'blog',
  'feedback',
  'contact',
];

export function createInitialSeedData(): PortfolioData {
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    profile: {
      fullName: 'PROMIT PORONJOY SURJO',
      headline: 'B.Tech CSE Core Undergraduate · SRM Institute of Science and Technology',
      introduction:
        'Bangladeshi Computer Science and Engineering (CSE Core) student currently in my 1st Year at SRM Institute of Science and Technology, India. Building a lasting foundation in software engineering, problem solving, and modern computing.',
      nationality: 'Bangladeshi',
      currentEducation: 'B.Tech in Computer Science and Engineering (CSE Core)',
      university: 'SRM Institute of Science and Technology, India',
      academicYear: '1st Year',
      sscGpa: '5.00',
      hscGpa: '4.83',
      previousEducation: 'Completed SSC and HSC in Bangladesh.',
      location: 'SRM Institute of Science and Technology, India',
      email: 'promitporonjoysurjo@gmail.com',
      avatarUrl: '/src/assets/images/profile_crystal_avatar_1796315408601.jpg',
      heroBannerUrl: '/src/assets/images/hero_glass_atelier_1796315410167.jpg',
      aboutBackground:
        'I am Promit Poronjoy Surjo, a Bangladeshi student currently pursuing a B.Tech in Computer Science and Engineering (CSE Core) at SRM Institute of Science and Technology, India.',
      aboutJourney:
        'I completed my Secondary School Certificate (SSC) with a GPA of 5.00 and my Higher Secondary Certificate (HSC) with a GPA of 4.83 in Bangladesh before joining SRM Institute of Science and Technology as a first-year CSE Core undergraduate.',
      aboutInterests:
        'Core computer science principles, structured problem solving, software architecture, modern web engineering, and emerging computing technologies.',
      aboutMindset:
        'Consistent, curious, and focused on long-term depth—treating every semester, project, and challenge as a permanent building block.',
      aboutAmbitions:
        'To grow into a versatile software engineer and researcher capable of building reliable, impactful technology from foundational systems to user-facing applications.',
      aboutGoals:
        'Strengthen my core programming and mathematical foundations during my 1st year, build meaningful engineering projects, and prepare for future research and industry internships.',
      cvUrl: null,
      cvFileName: null,
      cvUpdatedAt: null,
    },
    education: [
      {
        id: 'edu-btech-srm',
        degree: 'B.Tech in Computer Science and Engineering (CSE Core)',
        institution: 'SRM Institute of Science and Technology',
        location: 'India',
        period: 'Currently Pursuing · 1st Year',
        grade: '1st Year Undergraduate',
        status: 'Currently Pursuing',
        description:
          'Pursuing undergraduate studies in Computer Science and Engineering (CSE Core), focusing on programming fundamentals, mathematics, and core computing systems.',
        highlights: ['CSE Core Track', '1st Year Undergraduate'],
        order: 0,
        published: true,
      },
      {
        id: 'edu-hsc-bd',
        degree: 'Higher Secondary Certificate (HSC)',
        institution: 'Bangladesh',
        location: 'Bangladesh',
        period: 'Completed',
        grade: 'GPA 4.83',
        status: 'Completed',
        description: 'Completed Higher Secondary Certificate (HSC) education in Bangladesh.',
        highlights: ['GPA 4.83 / 5.00'],
        order: 1,
        published: true,
      },
      {
        id: 'edu-ssc-bd',
        degree: 'Secondary School Certificate (SSC)',
        institution: 'Bangladesh',
        location: 'Bangladesh',
        period: 'Completed',
        grade: 'GPA 5.00',
        status: 'Completed',
        description: 'Completed Secondary School Certificate (SSC) education in Bangladesh with a perfect GPA.',
        highlights: ['GPA 5.00 / 5.00'],
        order: 2,
        published: true,
      },
    ],
    skills: [
      {
        id: 'skill-c',
        name: 'C',
        category: 'Programming Languages',
        proficiency: 75,
        showProgress: true,
        levelLabel: 'Foundational',
        status: 'Active Coursework',
        description: 'Structured programming, memory fundamentals, and algorithmic problem solving.',
        order: 0,
        published: true,
      },
      {
        id: 'skill-cpp',
        name: 'C++',
        category: 'Programming Languages',
        proficiency: 70,
        showProgress: true,
        levelLabel: 'Foundational',
        status: 'Practicing',
        description: 'Object-oriented principles and foundational problem solving.',
        order: 1,
        published: true,
      },
      {
        id: 'skill-python',
        name: 'Python',
        category: 'Programming Languages',
        proficiency: 70,
        showProgress: true,
        levelLabel: 'Foundational',
        status: 'Practicing',
        description: 'Scripting, logical prototyping, and core computer science exercises.',
        order: 2,
        published: true,
      },
      {
        id: 'skill-js',
        name: 'JavaScript',
        category: 'Web Development',
        proficiency: 65,
        showProgress: true,
        levelLabel: 'Exploring',
        status: 'Learning',
        description: 'Interactive web fundamentals and modern frontend development.',
        order: 3,
        published: true,
      },
      {
        id: 'skill-problem-solving',
        name: 'Analytical Problem Solving',
        category: 'Soft Skills',
        proficiency: 85,
        showProgress: false,
        levelLabel: 'Core Strength',
        status: 'Continuous',
        description: 'Structured reasoning developed through mathematics and computer science study.',
        order: 4,
        published: true,
      },
    ],
    projects: [],
    achievements: [],
    certificates: [],
    experience: [],
    learning: [
      {
        id: 'learn-cse-core',
        topic: 'CSE Core Foundations',
        category: 'Academic Core',
        description: 'First-year B.Tech Computer Science and Engineering curriculum at SRMIST.',
        startDate: '1st Year',
        status: 'Active',
        progress: 40,
        order: 0,
        published: true,
      },
      {
        id: 'learn-dsa',
        topic: 'Data Structures & Problem Solving',
        category: 'Computer Science',
        description: 'Building algorithmic thinking and clean implementation habits.',
        startDate: '1st Year',
        status: 'Active',
        progress: 35,
        order: 1,
        published: true,
      },
      {
        id: 'learn-web',
        topic: 'Modern Web Architecture',
        category: 'Web Development',
        description: 'Understanding full-stack TypeScript, APIs, and responsive UI engineering.',
        startDate: '1st Year',
        status: 'Exploring',
        progress: 30,
        order: 2,
        published: true,
      },
    ],
    goals: [
      {
        id: 'goal-short-1',
        title: 'Excel in 1st Year B.Tech CSE Core',
        type: 'Short-Term',
        description: 'Maintain strong academic standing and master foundational programming and mathematics.',
        targetHorizon: 'Academic Year 1',
        order: 0,
        published: true,
      },
      {
        id: 'goal-long-1',
        title: 'Software Engineering & Research Readiness',
        type: 'Long-Term',
        description: 'Build a verified portfolio of engineering projects, internships, and technical contributions throughout university.',
        targetHorizon: '4-Year Degree & Beyond',
        order: 1,
        published: true,
      },
      {
        id: 'goal-interest-1',
        title: 'Systems, Web Engineering & Applied AI',
        type: 'Professional Interest',
        description: 'Exploring how reliable backend engineering and intelligent interfaces intersect.',
        targetHorizon: 'Ongoing',
        order: 2,
        published: true,
      },
    ],
    socialLinks: [
      {
        id: 'social-gmail',
        platform: 'Gmail',
        label: 'Email',
        url: 'mailto:promitporonjoysurjo@gmail.com',
        handle: 'promitporonjoysurjo@gmail.com',
        order: 0,
        published: true,
      },
      {
        id: 'social-github',
        platform: 'GitHub',
        label: 'GitHub',
        url: '',
        handle: '',
        order: 1,
        published: false,
      },
      {
        id: 'social-linkedin',
        platform: 'LinkedIn',
        label: 'LinkedIn',
        url: '',
        handle: '',
        order: 2,
        published: false,
      },
      {
        id: 'social-instagram',
        platform: 'Instagram',
        label: 'Instagram',
        url: '',
        handle: '',
        order: 3,
        published: false,
      },
      {
        id: 'social-x',
        platform: 'X (Twitter)',
        label: 'X (Twitter)',
        url: '',
        handle: '',
        order: 4,
        published: false,
      },
      {
        id: 'social-whatsapp',
        platform: 'WhatsApp',
        label: 'WhatsApp',
        url: '',
        handle: '',
        order: 5,
        published: false,
      },
    ],
    blogPosts: [],
    feedback: [],
    contactMessages: [],
    settings: {
      themeMode: 'system',
      accentPreset: 'sky',
      customAccentHex: '#0284c7',
      backgroundStyle: 'crystal-prisms',
      bgMotionSpeed: 'balanced',
      bgDensity: 'medium',
      bgInteractive: true,
      fontPair: 'outfit-jakarta',
      cardStyle: 'frosted-glass',
      borderRadius: 'rounded',
      animationIntensity: 'balanced',
      navLayout: 'top-glass',
      heroLayout: 'split-3d',
      avatarShape: 'rounded-square',
      avatarSize: 'lg',
      sectionOrder: [...DEFAULT_SECTION_ORDER],
      sectionVisibility: {
        hero: true,
        about: true,
        education: true,
        skills: true,
        projects: true,
        achievements: true,
        certificates: true,
        experience: true,
        learning: true,
        goals: true,
        resume: true,
        blog: true,
        feedback: true,
        contact: true,
      },
      customSections: [],
    },
  };
}

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function readPortfolioData(): PortfolioData {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeedData();
    writePortfolioData(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortfolioData;
    if (!parsed || !parsed.profile || !parsed.settings) {
      throw new Error('Malformed portfolio database');
    }
    return parsed;
  } catch (err) {
    console.error('Error reading portfolio store, re-seeding defaults:', err);
    const seed = createInitialSeedData();
    writePortfolioData(seed);
    return seed;
  }
}

export function writePortfolioData(data: PortfolioData): PortfolioData {
  ensureDirectories();
  const next: PortfolioData = {
    ...data,
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  };
  const tmp = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
  return next;
}

export function toPublicPortfolioData(data: PortfolioData): PublicPortfolioData {
  const sortPublished = <T extends { published: boolean; order: number }>(items: T[]) =>
    items.filter((item) => item.published).sort((a, b) => a.order - b.order);

  return {
    schemaVersion: data.schemaVersion,
    updatedAt: data.updatedAt,
    profile: data.profile,
    education: sortPublished(data.education),
    skills: sortPublished(data.skills),
    projects: sortPublished(data.projects),
    achievements: sortPublished(data.achievements),
    certificates: sortPublished(data.certificates),
    experience: sortPublished(data.experience),
    learning: sortPublished(data.learning),
    goals: sortPublished(data.goals),
    socialLinks: sortPublished(data.socialLinks).filter((s) => Boolean(s.url && s.url.trim().length > 0)),
    blogPosts: sortPublished(data.blogPosts),
    feedback: data.feedback
      .filter((item) => item.status === 'approved')
      .map(({ email: _omit, ...rest }) => rest),
    settings: {
      ...data.settings,
      customSections: sortPublished(data.settings.customSections || []),
    },
  };
}

export function isSafeUrl(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}
