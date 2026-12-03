export type SectionKey =
  | 'hero'
  | 'about'
  | 'education'
  | 'skills'
  | 'projects'
  | 'achievements'
  | 'certificates'
  | 'experience'
  | 'learning'
  | 'goals'
  | 'resume'
  | 'blog'
  | 'feedback'
  | 'contact';

export interface ProfileInfo {
  fullName: string;
  headline: string;
  introduction: string;
  nationality: string;
  currentEducation: string;
  university: string;
  academicYear: string;
  sscGpa: string;
  hscGpa: string;
  previousEducation: string;
  location: string;
  email: string;
  avatarUrl: string;
  heroBannerUrl: string;
  aboutBackground: string;
  aboutJourney: string;
  aboutInterests: string;
  aboutMindset: string;
  aboutAmbitions: string;
  aboutGoals: string;
  cvUrl: string | null;
  cvFileName: string | null;
  cvUpdatedAt: string | null;
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  period: string;
  grade: string;
  status: 'Completed' | 'Currently Pursuing';
  description: string;
  highlights: string[];
  order: number;
  published: boolean;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  proficiency: number;
  showProgress: boolean;
  levelLabel: string;
  status: string;
  description: string;
  order: number;
  published: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  technologies: string[];
  thumbnailUrl: string;
  screenshots: string[];
  githubUrl: string;
  demoUrl: string;
  status: 'Completed' | 'Ongoing' | 'Planned';
  createdDate: string;
  featured: boolean;
  order: number;
  published: boolean;
}

export interface AchievementItem {
  id: string;
  title: string;
  category: string;
  organization: string;
  date: string;
  description: string;
  imageUrl: string;
  certificateUrl: string;
  order: number;
  published: boolean;
}

export interface CertificateItem {
  id: string;
  name: string;
  issuer: string;
  issueDate: string;
  credentialId: string;
  verificationUrl: string;
  fileUrl: string;
  fileType: 'image' | 'pdf' | 'none';
  description: string;
  order: number;
  published: boolean;
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  type: 'Internship' | 'Work' | 'Volunteering' | 'Leadership' | 'Freelance' | 'Professional Activity';
  startDate: string;
  endDate: string;
  current: boolean;
  location: string;
  description: string;
  responsibilities: string[];
  order: number;
  published: boolean;
}

export interface LearningItem {
  id: string;
  topic: string;
  category: string;
  description: string;
  startDate: string;
  status: 'Active' | 'Exploring' | 'Completed';
  progress: number;
  order: number;
  published: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  type: 'Short-Term' | 'Long-Term' | 'Professional Interest' | 'Research Interest' | 'Personal Development';
  description: string;
  targetHorizon: string;
  order: number;
  published: boolean;
}

export interface SocialLinkItem {
  id: string;
  platform: 'Instagram' | 'X (Twitter)' | 'LinkedIn' | 'GitHub' | 'Gmail' | 'WhatsApp' | 'Website' | 'Other';
  label: string;
  url: string;
  handle: string;
  order: number;
  published: boolean;
}

export interface BlogPostItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  publishedAt: string;
  readTime: string;
  published: boolean;
  order: number;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email?: string;
  rating: number;
  message: string;
  suggestion: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface CustomSectionItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  body: string;
  published: boolean;
  order: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentPreset = 'sky' | 'cobalt' | 'cyan' | 'indigo' | 'teal' | 'custom';
export type BackgroundStyle =
  | 'crystal-prisms'
  | 'aurora-silk'
  | 'constellation-mesh'
  | 'kinetic-waves'
  | 'orbital-rings'
  | 'caustic-ripples'
  | 'prism-bokeh'
  | 'geometric-lattice'
  | 'minimal-grid'
  | 'mesh-3d'
  | 'aurora-glass';
export type BackgroundMotionSpeed = 'calm' | 'balanced' | 'dynamic' | 'still';
export type BackgroundDensity = 'low' | 'medium' | 'high';
export type FontPair = 'outfit-jakarta' | 'bricolage-manrope' | 'playfair-jakarta';
export type CardStyle = 'frosted-glass' | 'crystal-clear' | 'architectural-solid';
export type BorderRadiusPreset = 'rounded' | 'soft' | 'sharp';
export type AnimationIntensity = 'balanced' | 'subtle' | 'minimal';
export type NavLayout = 'top-glass' | 'floating-dock';
export type HeroLayout = 'split-3d' | 'centered-3d' | 'editorial-banner';
export type AvatarShape = 'circle' | 'rounded-square' | 'crystal-frame';
export type AvatarSize = 'sm' | 'md' | 'lg';

export interface SiteSettings {
  themeMode: ThemeMode;
  accentPreset: AccentPreset;
  customAccentHex: string;
  backgroundStyle: BackgroundStyle;
  bgMotionSpeed?: BackgroundMotionSpeed;
  bgDensity?: BackgroundDensity;
  bgInteractive?: boolean;
  fontPair: FontPair;
  cardStyle: CardStyle;
  borderRadius: BorderRadiusPreset;
  animationIntensity: AnimationIntensity;
  navLayout: NavLayout;
  heroLayout: HeroLayout;
  avatarShape: AvatarShape;
  avatarSize: AvatarSize;
  sectionOrder: SectionKey[];
  sectionVisibility: Record<SectionKey, boolean>;
  customSections: CustomSectionItem[];
}

export interface PortfolioData {
  schemaVersion: number;
  updatedAt: string;
  profile: ProfileInfo;
  education: EducationItem[];
  skills: SkillItem[];
  projects: ProjectItem[];
  achievements: AchievementItem[];
  certificates: CertificateItem[];
  experience: ExperienceItem[];
  learning: LearningItem[];
  goals: GoalItem[];
  socialLinks: SocialLinkItem[];
  blogPosts: BlogPostItem[];
  feedback: FeedbackItem[];
  contactMessages: ContactMessage[];
  settings: SiteSettings;
}

export type PublicPortfolioData = Omit<PortfolioData, 'contactMessages'>;
