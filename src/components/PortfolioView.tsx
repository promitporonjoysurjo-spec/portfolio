import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderGit2,
  Github,
  Globe,
  GraduationCap,
  Instagram,
  Layers,
  Linkedin,
  Mail,
  MessageCircle,
  Monitor,
  Moon,
  Send,
  Star,
  Sun,
  Twitter,
} from 'lucide-react';
import type {
  BackgroundStyle,
  BlogPostItem,
  CertificateItem,
  ProjectItem,
  PublicPortfolioData,
  SectionKey,
  SocialLinkItem,
  ThemeMode,
} from '../types/portfolio';
import { BACKGROUND_PRESETS, getCardSurfaceClass, normalizeBackgroundStyle } from '../utils/theme';
import { CrystalScene3D } from './CrystalScene3D';
import {
  BlogDetailModal,
  CertificateModal,
  CvPreviewModal,
  ProjectDetailModal,
} from './DetailModals';

interface PortfolioViewProps {
  data: PublicPortfolioData;
  isDark: boolean;
  accentHex: string;
  userThemeOverride: ThemeMode | null;
  onChangeUserTheme: (mode: ThemeMode) => void;
  activeBgStyle: BackgroundStyle;
  onChangeUserBg: (style: BackgroundStyle) => void;
  isPreviewMode?: boolean;
  onOpenAdmin: () => void;
}

function getSocialIcon(platform: SocialLinkItem['platform']) {
  switch (platform) {
    case 'GitHub':
      return Github;
    case 'LinkedIn':
      return Linkedin;
    case 'Instagram':
      return Instagram;
    case 'X (Twitter)':
      return Twitter;
    case 'Gmail':
      return Mail;
    case 'WhatsApp':
      return MessageCircle;
    default:
      return Globe;
  }
}

export function PortfolioView({
  data,
  isDark,
  accentHex,
  userThemeOverride,
  onChangeUserTheme,
  activeBgStyle,
  onChangeUserBg,
  isPreviewMode = false,
  onOpenAdmin,
}: PortfolioViewProps) {
  const { profile, settings } = data;
  const cardSurface = getCardSurfaceClass(settings.cardStyle);
  const effectiveTheme = userThemeOverride || settings.themeMode;

  // Interactive section states
  const [expandedEduIds, setExpandedEduIds] = useState<Record<string, boolean>>({
    'edu-btech-srm': true,
  });
  const [skillCategory, setSkillCategory] = useState<string>('All');
  const [projectCategory, setProjectCategory] = useState<string>('All');
  const [goalFilter, setGoalFilter] = useState<string>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedPost, setSelectedPost] = useState<BlogPostItem | null>(null);
  const [selectedCert, setSelectedCert] = useState<CertificateItem | null>(null);
  const [cvModalOpen, setCvModalOpen] = useState(false);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    website_url: '',
  });
  const [contactState, setContactState] = useState<{ status: 'idle' | 'submitting' | 'sent' | 'error'; error?: string }>({
    status: 'idle',
  });

  // Feedback form state
  const [feedbackForm, setFeedbackForm] = useState({
    name: '',
    email: '',
    rating: 5,
    message: '',
    suggestion: '',
    website_url: '',
  });
  const [feedbackState, setFeedbackState] = useState<{
    status: 'idle' | 'submitting' | 'sent' | 'error';
    error?: string;
  }>({ status: 'idle' });

  const skillCategories = useMemo(() => {
    const cats = Array.from(new Set(data.skills.map((s) => s.category).filter(Boolean)));
    return ['All', ...cats];
  }, [data.skills]);

  const filteredSkills = useMemo(() => {
    if (skillCategory === 'All') return data.skills;
    return data.skills.filter((s) => s.category === skillCategory);
  }, [data.skills, skillCategory]);

  const projectCategories = useMemo(() => {
    const cats = Array.from(new Set(data.projects.map((p) => p.category).filter(Boolean)));
    return ['All', ...cats];
  }, [data.projects]);

  const filteredProjects = useMemo(() => {
    if (projectCategory === 'All') return data.projects;
    return data.projects.filter((p) => p.category === projectCategory);
  }, [data.projects, projectCategory]);

  const goalTypes = useMemo(() => {
    const types = Array.from(new Set(data.goals.map((g) => g.type).filter(Boolean)));
    return ['All', ...types];
  }, [data.goals]);

  const filteredGoals = useMemo(() => {
    if (goalFilter === 'All') return data.goals;
    return data.goals.filter((g) => g.type === goalFilter);
  }, [data.goals, goalFilter]);

  const avatarSizeClass =
    settings.avatarSize === 'sm'
      ? 'w-20 h-20'
      : settings.avatarSize === 'md'
        ? 'w-28 h-28'
        : 'w-32 h-32 sm:w-36 sm:h-36';

  const avatarShapeClass =
    settings.avatarShape === 'circle'
      ? 'rounded-full'
      : settings.avatarShape === 'crystal-frame'
        ? 'rounded-3xl rotate-2 hover:rotate-0 transition-transform duration-300'
        : 'rounded-2xl';

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactState({ status: 'submitting' });
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not send message.');
      setContactState({ status: 'sent' });
      setContactForm({ name: '', email: '', subject: '', message: '', website_url: '' });
    } catch (err: unknown) {
      setContactState({
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to send message right now.',
      });
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackState({ status: 'submitting' });
    try {
      const res = await fetch('/api/public/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedbackForm),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not submit feedback.');
      setFeedbackState({ status: 'sent' });
      setFeedbackForm({ name: '', email: '', rating: 5, message: '', suggestion: '', website_url: '' });
    } catch (err: unknown) {
      setFeedbackState({
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to submit feedback right now.',
      });
    }
  };

  const renderSection = (key: SectionKey) => {
    if (!settings.sectionVisibility[key]) return null;

    switch (key) {
      case 'hero':
        return (
          <section key="hero" id="hero" className="relative pt-10 pb-14 sm:pt-14 sm:pb-20">
            <div className="mx-auto max-w-7xl px-6">
              {settings.heroLayout === 'centered-3d' ? (
                <div className="flex flex-col items-center text-center gap-8">
                  <div className="max-w-3xl flex flex-col items-center">
                    <div
                      className={`${avatarSizeClass} ${avatarShapeClass} overflow-hidden border border-sky-200/80 dark:border-sky-400/30 shadow-lg bg-sky-50 dark:bg-slate-900 mb-6`}
                    >
                      <img
                        src={profile.avatarUrl}
                        alt={profile.fullName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-sky-700 dark:text-sky-300">
                      {profile.nationality} · {profile.academicYear} · {profile.university}
                    </p>
                    <h1
                      className="font-display font-bold tracking-tight text-slate-900 dark:text-white mt-3 [text-wrap:balance]"
                      style={{ fontSize: 'clamp(2.15rem, 4.2vw, 3.75rem)', lineHeight: 1.08 }}
                    >
                      {profile.fullName}
                    </h1>
                    <p className="mt-3 text-base sm:text-lg font-medium text-slate-700 dark:text-slate-200 max-w-2xl">
                      {profile.headline}
                    </p>
                    <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                      {profile.introduction}
                    </p>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      <a
                        href="#contact"
                        style={{ backgroundColor: 'var(--accent-color)' }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Contact Me</span>
                      </a>
                      {profile.cvUrl ? (
                        <a
                          href={profile.cvUrl}
                          download={profile.cvFileName || 'Promit_Poronjoy_Surjo_CV.pdf'}
                          className="glass-panel inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download CV</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCvModalOpen(true)}
                          className="glass-panel inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
                        >
                          <FileText className="w-4 h-4" />
                          <span>View CV</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-full max-w-3xl">
                    <CrystalScene3D
                      isDark={isDark}
                      accentHex={accentHex}
                      reducedAnimation={settings.animationIntensity === 'minimal'}
                      heightClass="h-[360px] sm:h-[420px]"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                  {/* Hero Identity Card */}
                  <div className={`lg:col-span-12 ${cardSurface} p-7 sm:p-10 flex flex-col justify-between`}>
                    <div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                        <div
                          className={`${avatarSizeClass} ${avatarShapeClass} overflow-hidden border border-sky-200/80 dark:border-sky-400/30 shadow-md bg-sky-50 dark:bg-slate-900 shrink-0`}
                        >
                          <img
                            src={profile.avatarUrl}
                            alt={profile.fullName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-sky-700 dark:text-sky-300">
                            {profile.nationality} · {profile.academicYear} · {profile.currentEducation}
                          </p>
                          <h1
                            className="font-display font-bold tracking-tight text-slate-900 dark:text-white mt-2 [text-wrap:balance]"
                            style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3.2rem)', lineHeight: 1.08 }}
                          >
                            {profile.fullName}
                          </h1>
                          <p className="mt-2 text-sm sm:text-base font-medium text-slate-700 dark:text-slate-200">
                            {profile.headline}
                          </p>
                        </div>
                      </div>

                      <p className="mt-6 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                        {profile.introduction}
                      </p>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-200/70 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <a
                          href="#contact"
                          style={{ backgroundColor: 'var(--accent-color)' }}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                        >
                          <Mail className="w-4 h-4" />
                          <span>Contact Me</span>
                        </a>
                        {profile.cvUrl ? (
                          <a
                            href={profile.cvUrl}
                            download={profile.cvFileName || 'Promit_Poronjoy_Surjo_CV.pdf'}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Download className="w-4 h-4" />
                            <span>Download CV</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCvModalOpen(true)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
                          >
                            <FileText className="w-4 h-4" />
                            <span>CV / Resume</span>
                          </button>
                        )}
                      </div>

                      {/* Recognizable Social Profile Links */}
                      <div className="flex flex-wrap items-center gap-2">
                        {data.socialLinks.map((link) => {
                          const Icon = getSocialIcon(link.platform);
                          return (
                            <a
                              key={link.id}
                              href={link.url}
                              target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                              rel="noopener noreferrer"
                              title={link.label || link.platform}
                              aria-label={link.platform}
                              className="w-10 h-10 rounded-xl border border-slate-200/80 dark:border-slate-700/70 bg-white/60 dark:bg-slate-900/60 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400 hover:border-sky-400 transition-colors"
                            >
                              <Icon className="w-4 h-4" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 4-Column Academic Snapshot Strip + Theme Preference Bar */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className={`${cardSurface} p-5`}>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Current Program</p>
                  <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    B.Tech CSE Core
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    {profile.academicYear} · SRMIST, India
                  </p>
                </div>
                <div className={`${cardSurface} p-5`}>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">SSC Academic Record</p>
                  <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    GPA {profile.sscGpa}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">Completed in Bangladesh</p>
                </div>
                <div className={`${cardSurface} p-5`}>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">HSC Academic Record</p>
                  <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    GPA {profile.hscGpa}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">Completed in Bangladesh</p>
                </div>
                <div className={`${cardSurface} p-5 flex flex-col justify-between gap-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Appearance & Canvas</p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 w-fit">
                    {(
                      [
                        { id: 'light', icon: Sun, label: 'Light' },
                        { id: 'dark', icon: Moon, label: 'Dark' },
                        { id: 'system', icon: Monitor, label: 'Auto' },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = effectiveTheme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeUserTheme(opt.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <label className="block">
                    <span className="sr-only">Live Background Design</span>
                    <select
                      aria-label="Live Background Design"
                      value={normalizeBackgroundStyle(activeBgStyle)}
                      onChange={(e) => onChangeUserBg(e.target.value as BackgroundStyle)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/75 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      {BACKGROUND_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          Bg: {preset.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>
          </section>
        );

      case 'about':
        return (
          <section key="about" id="about" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Profile & Direction</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  About Me
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className={`lg:col-span-5 ${cardSurface} overflow-hidden flex flex-col`}>
                  <div className="relative h-56 sm:h-64 bg-sky-100 dark:bg-slate-800">
                    <img
                      src={profile.heroBannerUrl}
                      alt="Architectural minimalist workspace"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {profile.fullName}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Nationality: {profile.nationality} · {profile.university}
                      </p>
                      <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {profile.aboutBackground}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { title: 'Educational Journey', body: profile.aboutJourney },
                    { title: 'Technical Interests', body: profile.aboutInterests },
                    { title: 'Mindset & Work Ethic', body: profile.aboutMindset },
                    { title: 'Career Ambitions & Future Goals', body: `${profile.aboutAmbitions} ${profile.aboutGoals}` },
                  ].map((item) => (
                    <div key={item.title} className={`${cardSurface} p-6`}>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case 'education':
        return (
          <section key="education" id="education" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Academic Progression</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    Education Timeline
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select any milestone to expand academic details
                </p>
              </div>

              <div className="space-y-4">
                {data.education.map((edu, index) => {
                  const expanded = Boolean(expandedEduIds[edu.id]);
                  return (
                    <div key={edu.id} className={`${cardSurface} p-6 transition-shadow hover:shadow-md`}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEduIds((prev) => ({ ...prev, [edu.id]: !prev[edu.id] }))
                        }
                        className="w-full text-left flex items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-11 h-11 rounded-xl bg-sky-500/12 dark:bg-sky-400/15 border border-sky-300/40 dark:border-sky-400/30 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
                            <GraduationCap className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                              <span className="tabular-nums">0{index + 1}</span>
                              <span aria-hidden="true">·</span>
                              <span>{edu.status}</span>
                              <span aria-hidden="true">·</span>
                              <span>{edu.location}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums font-medium text-sky-700 dark:text-sky-300">
                                {edu.grade}
                              </span>
                            </div>
                            <h3 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                              {edu.degree}
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                              {edu.institution} · {edu.period}
                            </p>
                          </div>
                        </div>
                        <span className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </span>
                      </button>

                      {expanded && (
                        <div className="mt-5 pt-5 border-t border-slate-200/70 dark:border-slate-700/60 pl-0 sm:pl-15">
                          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            {edu.description}
                          </p>
                          {edu.highlights.length > 0 && (
                            <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                              Highlights: {edu.highlights.join('  ·  ')}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'skills':
        return (
          <section key="skills" id="skills" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Technical Inventory</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    Skills & Expertise
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-200/65 dark:bg-slate-800/70">
                  {skillCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSkillCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        skillCategory === cat
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredSkills.map((skill) => (
                  <div key={skill.id} className={`${cardSurface} p-6 flex flex-col justify-between`}>
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                        <span>{skill.category}</span>
                        <span>{skill.status || skill.levelLabel}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                        {skill.name}
                      </h3>
                      {skill.description && (
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {skill.description}
                        </p>
                      )}
                    </div>

                    {skill.showProgress && (
                      <div className="mt-5">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                          <span>{skill.levelLabel}</span>
                          <span className="tabular-nums font-medium">{skill.proficiency}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.min(100, Math.max(5, skill.proficiency))}%`,
                              backgroundColor: 'var(--accent-color)',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'projects':
        return (
          <section key="projects" id="projects" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Engineering Portfolio</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    Projects Showcase
                  </h2>
                </div>
                {projectCategories.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-200/65 dark:bg-slate-800/70">
                    {projectCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setProjectCategory(cat)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          projectCategory === cat
                            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProjects.map((project) => (
                    <article
                      key={project.id}
                      id={`project-${project.slug}`}
                      className={`${cardSurface} overflow-hidden flex flex-col justify-between group`}
                    >
                      <div>
                        <div className="relative h-48 overflow-hidden bg-sky-50 dark:bg-slate-900 border-b border-slate-200/60 dark:border-slate-800">
                          <img
                            src={project.thumbnailUrl || '/src/assets/images/project_fallback_mesh_1796315409767.jpg'}
                            alt={project.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                        <div className="p-6">
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span>{project.category || 'Project'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{project.status}</span>
                            {project.featured && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-sky-600 dark:text-sky-400">Featured</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                            {project.title}
                          </h3>
                          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-3">
                            {project.summary || project.description}
                          </p>
                          {project.technologies.length > 0 && (
                            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                              {project.technologies.join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect Project</span>
                        </button>
                        <div className="flex items-center gap-2">
                          {project.githubUrl && (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="GitHub repository"
                              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-sky-600"
                            >
                              <Github className="w-4 h-4" />
                            </a>
                          )}
                          {project.demoUrl && (
                            <a
                              href={project.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Live demo"
                              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-sky-600"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className={`${cardSurface} p-8 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center`}>
                  <div className="md:col-span-5 overflow-hidden rounded-xl border border-slate-200/70 dark:border-slate-700/60">
                    <img
                      src="/src/assets/images/project_fallback_mesh_1796315409767.jpg"
                      alt="Modular software engineering architecture"
                      referrerPolicy="no-referrer"
                      className="w-full h-48 object-cover"
                    />
                  </div>
                  <div className="md:col-span-7">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400">
                      <FolderGit2 className="w-4 h-4" />
                      <span>Project Archive Ready</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-2">
                      First-Year CSE Engineering Builds Coming Soon
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      As I progress through my B.Tech Computer Science and Engineering (CSE Core) studies at SRM Institute of Science and Technology, upcoming software projects, repositories, and live builds will be published directly here.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-400 transition-colors"
                    >
                      <span>Add Project in Admin Studio</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'achievements':
        return (
          <section key="achievements" id="achievements" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Milestones & Honors</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Achievements & Awards
                </h2>
              </div>

              {data.achievements.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.achievements.map((item) => (
                    <div key={item.id} className={`${cardSurface} overflow-hidden flex flex-col`}>
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-44 object-cover border-b border-slate-200/60 dark:border-slate-800"
                        />
                      )}
                      <div className="p-6 flex-1">
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                          <span>{item.category}</span>
                          {item.date && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{item.date}</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                          {item.title}
                        </h3>
                        {item.organization && (
                          <p className="text-xs font-medium text-sky-700 dark:text-sky-300 mt-0.5">
                            {item.organization}
                          </p>
                        )}
                        <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.description}
                        </p>
                        {item.certificateUrl && (
                          <a
                            href={item.certificateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View Record</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`${cardSurface} p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-sky-500/12 dark:bg-sky-400/15 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        Achievement Archive Initialized
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        Academic milestones (SSC GPA 5.00, HSC GPA 4.83) are recorded in Education. Future awards, hackathons, and university recognitions can be published here anytime.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'certificates':
        return (
          <section key="certificates" id="certificates" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Verified Credentials</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Certificates Gallery
                </h2>
              </div>

              {data.certificates.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.certificates.map((cert) => (
                    <div key={cert.id} className={`${cardSurface} p-6 flex flex-col justify-between`}>
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                          <span>{cert.issuer}</span>
                          {cert.issueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{cert.issueDate}</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                          {cert.name}
                        </h3>
                        {cert.credentialId && (
                          <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                            Credential ID: {cert.credentialId}
                          </p>
                        )}
                        {cert.description && (
                          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300">{cert.description}</p>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCert(cert)}
                          className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect Credential</span>
                        </button>
                        {cert.verificationUrl && (
                          <a
                            href={cert.verificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-sky-600 inline-flex items-center gap-1"
                          >
                            <span>Verify</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`${cardSurface} p-7 flex items-start gap-4`}>
                  <div className="w-11 h-11 rounded-xl bg-sky-500/12 dark:bg-sky-400/15 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Credential Vault Ready
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      Technical certifications, verified credential IDs, and PDF or image certificates uploaded through the Admin Studio will appear in this gallery.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'experience':
        return (
          <section key="experience" id="experience" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Career & Leadership</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Experience & Career
                </h2>
              </div>

              {data.experience.length > 0 ? (
                <div className="space-y-4">
                  {data.experience.map((exp) => (
                    <div key={exp.id} className={`${cardSurface} p-6`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span>{exp.type}</span>
                            {exp.location && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{exp.location}</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                            {exp.role}
                          </h3>
                          <p className="text-sm font-medium text-sky-700 dark:text-sky-300">{exp.organization}</p>
                        </div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {exp.startDate} — {exp.current ? 'Present' : exp.endDate}
                        </p>
                      </div>
                      {exp.description && (
                        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {exp.description}
                        </p>
                      )}
                      {exp.responsibilities.length > 0 && (
                        <ul className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                          {exp.responsibilities.map((resp, idx) => (
                            <li key={idx}>{resp}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`${cardSurface} p-7 flex items-start gap-4`}>
                  <div className="w-11 h-11 rounded-xl bg-sky-500/12 dark:bg-sky-400/15 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Open to Future Internships & University Roles
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      Currently focused on 1st-year B.Tech CSE Core academics at SRMIST. Upcoming internships, volunteering, club leadership, and engineering roles will be documented here.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'learning':
        return (
          <section key="learning" id="learning" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Continuous Growth</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Currently Learning
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {data.learning.map((item) => (
                  <div key={item.id} className={`${cardSurface} p-6 flex flex-col justify-between`}>
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                        <span>{item.category}</span>
                        <span>{item.status}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                        {item.topic}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Started: {item.startDate}</span>
                      <span className="tabular-nums font-medium">{item.progress}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'goals':
        return (
          <section key="goals" id="goals" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Vision & Research</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    Goals & Interests
                  </h2>
                </div>
                {goalTypes.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-200/65 dark:bg-slate-800/70">
                    {goalTypes.map((gt) => (
                      <button
                        key={gt}
                        type="button"
                        onClick={() => setGoalFilter(gt)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          goalFilter === gt
                            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {gt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {filteredGoals.map((goal) => (
                  <div key={goal.id} className={`${cardSurface} p-6`}>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{goal.type}</span>
                      <span className="tabular-nums">{goal.targetHorizon}</span>
                    </div>
                    <div className="mt-3 flex items-start gap-3">
                      <Compass className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {goal.title}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {goal.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'resume':
        return (
          <section key="resume" id="resume" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className={`${cardSurface} p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8`}>
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Curriculum Vitae</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    CV & Academic Resume
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {profile.cvUrl
                      ? `Latest PDF resume (${profile.cvFileName || 'CV.pdf'}) is ready for online inspection and instant download.`
                      : 'Interactive academic summary is active below. Upload a custom PDF resume inside the Admin Studio to enable instant PDF download and preview.'}
                  </p>
                  <div className="mt-4 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                    <span>{profile.fullName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.currentEducation}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">SSC {profile.sscGpa}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">HSC {profile.hscGpa}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCvModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Preview Resume</span>
                  </button>
                  {profile.cvUrl ? (
                    <a
                      href={profile.cvUrl}
                      download={profile.cvFileName || 'Promit_Poronjoy_Surjo_CV.pdf'}
                      style={{ backgroundColor: 'var(--accent-color)' }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download CV (PDF)</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      style={{ backgroundColor: 'var(--accent-color)' }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Upload CV in Admin</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        );

      case 'blog':
        return (
          <section key="blog" id="blog" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Writing & Notes</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Blog & Technical Articles
                </h2>
              </div>

              {data.blogPosts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {data.blogPosts.map((post) => (
                    <article
                      key={post.id}
                      id={`article-${post.slug}`}
                      className={`${cardSurface} overflow-hidden flex flex-col justify-between`}
                    >
                      <div>
                        {post.coverImageUrl && (
                          <img
                            src={post.coverImageUrl}
                            alt={post.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-44 object-cover border-b border-slate-200/60 dark:border-slate-800"
                          />
                        )}
                        <div className="p-6">
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span>{post.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{post.publishedAt}</span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                            {post.title}
                          </h3>
                          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-3">
                            {post.excerpt}
                          </p>
                        </div>
                      </div>
                      <div className="px-6 pb-6">
                        <button
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline inline-flex items-center gap-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Read Article</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className={`${cardSurface} p-7 flex items-start gap-4`}>
                  <div className="w-11 h-11 rounded-xl bg-sky-500/12 dark:bg-sky-400/15 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Editorial Notebook Ready
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      Technical articles, learning reflections, project walkthroughs, and research notes published from the Admin Studio will appear here.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'feedback':
        return (
          <section key="feedback" id="feedback" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Community & Mentors</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Visitor Feedback
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  {data.feedback.length > 0 ? (
                    data.feedback.map((fb) => (
                      <div key={fb.id} className={`${cardSurface} p-6`}>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                            {fb.name}
                          </h3>
                          <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${fb.rating} out of 5 stars`}>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${i < fb.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700'}`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {fb.message}
                        </p>
                        {fb.suggestion && (
                          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                            Suggestion: {fb.suggestion}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className={`${cardSurface} p-7`}>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        Approved Visitor Notes Appear Here
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                        Feedback submitted by professors, peers, and recruiters is reviewed in the Admin Studio before appearing publicly.
                      </p>
                    </div>
                  )}
                </div>

                <form onSubmit={handleFeedbackSubmit} className={`lg:col-span-5 ${cardSurface} p-6 space-y-4`}>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Share Feedback
                  </h3>
                  {/* Honeypot field for automated spam */}
                  <input
                    type="text"
                    name="website_url"
                    value={feedbackForm.website_url}
                    onChange={(e) => setFeedbackForm((f) => ({ ...f, website_url: e.target.value }))}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hidden"
                    aria-hidden="true"
                  />
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={feedbackForm.name}
                      onChange={(e) => setFeedbackForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Email (Optional, kept private)
                    </label>
                    <input
                      type="email"
                      value={feedbackForm.email}
                      onChange={(e) => setFeedbackForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      Rating
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedbackForm((f) => ({ ...f, rating: star }))}
                          className="p-1.5 rounded-lg hover:bg-sky-500/10"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= feedbackForm.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Feedback
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={feedbackForm.message}
                      onChange={(e) => setFeedbackForm((f) => ({ ...f, message: e.target.value }))}
                      placeholder="Share your thoughts on my portfolio or work..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Suggestions (Optional)
                    </label>
                    <input
                      type="text"
                      value={feedbackForm.suggestion}
                      onChange={(e) => setFeedbackForm((f) => ({ ...f, suggestion: e.target.value }))}
                      placeholder="Any improvements you recommend"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {feedbackState.status === 'error' && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{feedbackState.error}</p>
                  )}
                  {feedbackState.status === 'sent' && (
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Thank you! Your feedback has been submitted for review before publishing.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={feedbackState.status === 'submitting'}
                    style={{ backgroundColor: 'var(--accent-color)' }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{feedbackState.status === 'submitting' ? 'Submitting...' : 'Submit Feedback'}</span>
                  </button>
                </form>
              </div>
            </div>
          </section>
        );

      case 'contact':
        return (
          <section key="contact" id="contact" className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-8">
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Direct Reach</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Contact & Social Channels
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className={`lg:col-span-5 ${cardSurface} p-7 flex flex-col justify-between`}>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                      Get in Touch
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      Open to academic collaborations, internship opportunities, technical discussions, and university initiatives.
                    </p>
                    <div className="mt-6 space-y-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
                        <a
                          href={`mailto:${profile.email}`}
                          className="font-medium text-sky-700 dark:text-sky-300 hover:underline"
                        >
                          {profile.email}
                        </a>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Institution</p>
                        <p className="font-medium text-slate-800 dark:text-slate-200">{profile.university}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 pt-5 border-t border-slate-200/70 dark:border-slate-700/60">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                      Connected Platforms
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {data.socialLinks.map((link) => {
                        const Icon = getSocialIcon(link.platform);
                        return (
                          <a
                            key={link.id}
                            href={link.url}
                            target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-sky-400 transition-colors"
                          >
                            <Icon className="w-4 h-4" />
                            <span>{link.label || link.platform}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <form onSubmit={handleContactSubmit} className={`lg:col-span-7 ${cardSurface} p-7 space-y-4`}>
                  <input
                    type="text"
                    name="website_url"
                    value={contactForm.website_url}
                    onChange={(e) => setContactForm((f) => ({ ...f, website_url: e.target.value }))}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hidden"
                    aria-hidden="true"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Your full name"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Subject
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.subject}
                      onChange={(e) => setContactForm((f) => ({ ...f, subject: e.target.value }))}
                      placeholder="Internship, Collaboration, Academic Inquiry..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Message
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={contactForm.message}
                      onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                      placeholder="Write your message here..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {contactState.status === 'error' && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{contactState.error}</p>
                  )}
                  {contactState.status === 'sent' && (
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Message received! Thank you for reaching out.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={contactState.status === 'submitting'}
                    style={{ backgroundColor: 'var(--accent-color)' }}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{contactState.status === 'submitting' ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </form>
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <main className="relative">
      {isPreviewMode && (
        <div className="bg-sky-600 text-white text-xs font-medium py-2 px-4 text-center">
          Live Design & Content Preview — Changes shown here are staged until published in Admin Studio.
        </div>
      )}

      {settings.sectionOrder.map((secKey) => renderSection(secKey))}

      {/* Dynamically Created Future Custom Sections */}
      {settings.customSections &&
        settings.customSections.length > 0 &&
        settings.customSections.map((custom) => (
          <section key={custom.id} className="py-12 sm:py-16">
            <div className="mx-auto max-w-7xl px-6">
              <div className={`${cardSurface} p-7 sm:p-10`}>
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">{custom.category}</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  {custom.title}
                </h2>
                {custom.subtitle && (
                  <p className="mt-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">{custom.subtitle}</p>
                )}
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                  {custom.body}
                </p>
              </div>
            </div>
          </section>
        ))}

      <footer className="mt-12 border-t border-slate-200/70 dark:border-slate-800/70 py-8">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} {profile.fullName}. Permanent Digital Identity.
          </p>
          <div className="flex items-center gap-4">
            <a href="#hero" className="hover:text-sky-600 dark:hover:text-sky-400">
              Top
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-sky-600 dark:hover:text-sky-400 font-medium"
            >
              Admin Studio
            </button>
          </div>
        </div>
      </footer>

      <ProjectDetailModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      <BlogDetailModal post={selectedPost} onClose={() => setSelectedPost(null)} />
      <CertificateModal certificate={selectedCert} onClose={() => setSelectedCert(null)} />
      <CvPreviewModal
        open={cvModalOpen}
        cvUrl={profile.cvUrl}
        cvFileName={profile.cvFileName}
        fullName={profile.fullName}
        onClose={() => setCvModalOpen(false)}
      />
    </main>
  );
}
