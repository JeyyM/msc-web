export interface HomeHero {
  id?: string;
  badge_text: string;
  heading_prefix: string;
  heading_accent: string;
  subtext: string;
  cta1_label: string;
  cta1_link: string;
  cta2_label: string;
  cta2_link: string;
  marquee_terms: string;
  features_title: string;
  features_title_accent: string;
  features_subtitle: string;
  banner_title: string;
  banner_cta_label: string;
  banner_cta_link: string;
}

export type HomeCardVariant = 'large' | 'dark' | 'accent' | 'light';

export interface HomeCard {
  id: string;
  title: string;
  description: string;
  icon_name: string;
  variant: HomeCardVariant | string;
  sort_order: number;
}

export interface AboutPage {
  id?: string;
  heading_prefix: string;
  heading_accent: string;
  subtitle: string;
  image_url: string;
  mission_title: string;
  mission_body: string;
  vision_title: string;
  vision_body: string;
  credits_label: string;
  credits_title: string;
  credits_heads: string;
  credits_devs: string;
}

export interface CoreValue {
  id: string;
  title: string;
  description: string;
  icon_name: string;
  color: string;
  sort_order: number;
}

export interface OfficersPage {
  id?: string;
  heading_prefix: string;
  heading_accent: string;
  subtitle: string;
}

/** Matches the current public Home copy so the page looks unchanged until CMS data exists. */
export const FALLBACK_HOME_HERO: HomeHero = {
  badge_text: 'Empowering Student Innovators',
  heading_prefix: 'Build the Future with',
  heading_accent: 'Microsoft Technologies',
  subtext:
    'Join the official Microsoft Student Clubs at De La Salle University. Learn, connect, and innovate with a community of passionate tech enthusiasts.',
  cta1_label: 'Explore Projects',
  cta1_link: '/projects',
  cta2_label: 'Become a Member',
  cta2_link: '#join',
  marquee_terms: 'INNOVATE,BUILD,CONNECT,EMPOWER,AZURE,.NET,POWER PLATFORM,GITHUB',
  features_title: 'More than just a',
  features_title_accent: 'student club.',
  features_subtitle:
    'We provide a platform for students to explore Microsoft technologies, develop professional skills, and build innovative solutions.',
  banner_title: 'Ready to start your journey?',
  banner_cta_label: 'View Upcoming Events',
  banner_cta_link: '/events',
};

export const FALLBACK_HOME_CARDS: HomeCard[] = [
  {
    id: 'fallback-1',
    title: 'Technical Workshops',
    description:
      'Hands-on sessions covering Azure, .NET, Power Platform, and more. Learn directly from industry experts and certified student partners.',
    icon_name: 'Terminal',
    variant: 'large',
    sort_order: 0,
  },
  {
    id: 'fallback-2',
    title: 'Community',
    description: 'Connect with like-minded peers, mentors, and professionals.',
    icon_name: 'Users',
    variant: 'dark',
    sort_order: 1,
  },
  {
    id: 'fallback-3',
    title: 'Innovation',
    description: 'Collaborate on real-world projects and participate in hackathons.',
    icon_name: 'Rocket',
    variant: 'accent',
    sort_order: 2,
  },
];

export const FALLBACK_ABOUT: AboutPage = {
  heading_prefix: 'We are',
  heading_accent: 'DLSU MSC.',
  subtitle:
    'A community of passionate students at De La Salle University, dedicated to exploring, learning, and innovating with Microsoft technologies.',
  image_url: 'https://picsum.photos/seed/dlsu/1200/900',
  mission_title: 'Our Mission',
  mission_body:
    "To empower DLSU students with the skills, resources, and community needed to thrive in the digital age. We bridge the gap between academic learning and industry demands through hands-on experience with Microsoft's ecosystem.",
  vision_title: 'Our Vision',
  vision_body:
    'To be the premier student technology organization at De La Salle University, recognized for producing innovative leaders who leverage technology to solve real-world problems.',
  credits_label: 'Developed By:',
  credits_title: 'Technology Development Committee',
  credits_heads: 'Project Heads & Lead Developers',
  credits_devs: 'Developers',
};

export const FALLBACK_CORE_VALUES: CoreValue[] = [
  {
    id: 'fallback-v1',
    title: 'Innovation',
    description: 'Embracing new technologies to create impactful solutions.',
    icon_name: 'Lightbulb',
    color: '#00A4EF',
    sort_order: 0,
  },
  {
    id: 'fallback-v2',
    title: 'Community',
    description: 'Fostering an inclusive environment where everyone can learn and grow.',
    icon_name: 'Heart',
    color: '#F25022',
    sort_order: 1,
  },
  {
    id: 'fallback-v3',
    title: 'Excellence',
    description: 'Striving for the highest standards in our projects and initiatives.',
    icon_name: 'Award',
    color: '#FFB900',
    sort_order: 2,
  },
  {
    id: 'fallback-v4',
    title: 'Leadership',
    description: 'Developing student leaders who inspire and guide others.',
    icon_name: 'Target',
    color: '#7FBA00',
    sort_order: 3,
  },
];

export const FALLBACK_OFFICERS: OfficersPage = {
  heading_prefix: 'Meet the',
  heading_accent: 'Officers',
  subtitle:
    'Meet the student leaders shaping a culture of innovation, collaboration, and growth at DLSU Microsoft Student Communities.',
};

export function mergeWithFallback<T extends object>(row: Partial<T> | null, fallback: T): T {
  if (!row) return { ...fallback };
  const out = { ...fallback };
  for (const [key, value] of Object.entries(row)) {
    if (value === '' || value == null) continue;
    (out as Record<string, unknown>)[key] = value;
  }
  return out;
}

export function parseMarqueeTerms(raw: string): string[] {
  const terms = raw
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  return terms.length > 0 ? terms : FALLBACK_HOME_HERO.marquee_terms.split(',');
}

export function stripForUpsert(row: object): Record<string, unknown> {
  const copy = { ...row } as Record<string, unknown>;
  delete copy.updated_at;
  delete copy.created_at;
  if (!copy.id || String(copy.id).startsWith('new-')) {
    delete copy.id;
  }
  return copy;
}
