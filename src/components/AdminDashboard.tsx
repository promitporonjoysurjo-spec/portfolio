import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Briefcase,
  Check,
  Compass,
  Database,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  GraduationCap,
  Inbox,
  Layers,
  LogOut,
  Palette,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AchievementItem,
  BlogPostItem,
  CertificateItem,
  CustomSectionItem,
  EducationItem,
  ExperienceItem,
  GoalItem,
  LearningItem,
  PortfolioData,
  ProjectItem,
  SectionKey,
  SkillItem,
  SocialLinkItem,
} from '../types/portfolio';
import { ACCENT_HEX_MAP, BACKGROUND_PRESETS, FONT_PAIR_MAP, normalizeBackgroundStyle } from '../utils/theme';

interface AdminDashboardProps {
  initialData: PortfolioData;
  token: string;
  onCloseToSite: () => void;
  onStartLivePreview: (draft: PortfolioData) => void;
  onPublished: (saved: PortfolioData) => void;
  onLogout: () => void;
}

type AdminTab =
  | 'profile'
  | 'about'
  | 'education'
  | 'skills'
  | 'projects'
  | 'achievements'
  | 'certificates'
  | 'experience'
  | 'learning'
  | 'goals'
  | 'social'
  | 'resume'
  | 'blog'
  | 'moderation'
  | 'design'
  | 'backup';

const ADMIN_TABS: { id: AdminTab; label: string; icon: typeof User }[] = [
  { id: 'profile', label: 'Profile & Hero', icon: User },
  { id: 'about', label: 'About Me', icon: Sparkles },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'certificates', label: 'Certificates', icon: Layers },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'learning', label: 'Currently Learning', icon: BookOpen },
  { id: 'goals', label: 'Goals & Interests', icon: Compass },
  { id: 'social', label: 'Social Links', icon: Share2 },
  { id: 'resume', label: 'Resume / CV', icon: FileText },
  { id: 'blog', label: 'Blog / Articles', icon: BookOpen },
  { id: 'moderation', label: 'Feedback & Inbox', icon: Inbox },
  { id: 'design', label: 'Design & Layout', icon: Palette },
  { id: 'backup', label: 'Backup & Security', icon: Database },
];

const SECTION_LABELS: Record<SectionKey, string> = {
  hero: 'Hero & 3D Centerpiece',
  about: 'About Me',
  education: 'Education Timeline',
  skills: 'Skills & Expertise',
  projects: 'Projects Showcase',
  achievements: 'Achievements & Awards',
  certificates: 'Certificates Gallery',
  experience: 'Experience & Career',
  learning: 'Currently Learning',
  goals: 'Goals & Interests',
  resume: 'CV / Resume',
  blog: 'Blog & Articles',
  feedback: 'Visitor Feedback',
  contact: 'Contact & Social',
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function reorderList<T extends { order: number }>(list: T[], index: number, direction: -1 | 1): T[] {
  const sorted = [...list].sort((a, b) => a.order - b.order);
  const target = index + direction;
  if (target < 0 || target >= sorted.length) return sorted;
  const copy = [...sorted];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy.map((item, idx) => ({ ...item, order: idx }));
}

export function AdminDashboard({
  initialData,
  token,
  onCloseToSite,
  onStartLivePreview,
  onPublished,
  onLogout,
}: AdminDashboardProps) {
  const [draft, setDraft] = useState<PortfolioData>(() => JSON.parse(JSON.stringify(initialData)));
  const [activeTab, setActiveTab] = useState<AdminTab>('profile');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ label: string; onConfirm: () => void } | null>(null);

  // Security password change state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  const uploadFile = async (file: File): Promise<{ url: string; fileName: string; fileType: 'image' | 'pdf' }> => {
    setUploading(true);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Upload failed.');
      return payload;
    } finally {
      setUploading(false);
    }
  };

  const handlePublish = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/portfolio', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not save portfolio.');
      setDraft(payload);
      onPublished(payload);
      setNotice({ type: 'ok', text: 'All changes published live.' });
    } catch (err: unknown) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to publish changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const res = await fetch('/api/admin/backup', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Backup download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `promit-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Backup failed.' });
    }
  };

  const handleRestoreBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/admin/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(parsed),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Invalid backup file.');
      setDraft(payload);
      onPublished(payload);
      setNotice({ type: 'ok', text: 'Database restored from backup successfully.' });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Restore failed.' });
    }
  };

  const handleResetSeed = async () => {
    try {
      const res = await fetch('/api/admin/reset-seed', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Reset failed.');
      setDraft(payload);
      onPublished(payload);
      setNotice({ type: 'ok', text: 'Portfolio reset to initial Promit Poronjoy Surjo seed.' });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Reset failed.' });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(pwForm),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not update password.');
      setPwForm({ currentPassword: '', newPassword: '' });
      setNotice({ type: 'ok', text: 'Admin password updated.' });
    } catch (err: unknown) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Password update failed.' });
    }
  };

  const inputCls =
    'w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500';
  const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1';

  return (
    <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Admin Studio Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
              Portfolio Admin Studio
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
              Content, Uploads & Theme Control
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onStartLivePreview(draft)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Changes</span>
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={saving || uploading}
              style={{ backgroundColor: 'var(--accent-color)' }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Publishing...' : 'Publish Live'}</span>
            </button>
            <button
              type="button"
              onClick={onCloseToSite}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Exit to Site</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <div className="glass-panel-solid p-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const pendingFeedbackCount =
                tab.id === 'moderation'
                  ? draft.feedback.filter((f) => f.status === 'pending').length +
                    draft.contactMessages.filter((m) => !m.read).length
                  : 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-left transition-colors ${
                    active
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {pendingFeedbackCount > 0 && (
                    <span className="tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-500 text-white">
                      {pendingFeedbackCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Editor Pane */}
        <section className="lg:col-span-9 space-y-6">
          {notice && (
            <div
              className={`px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between ${
                notice.type === 'ok'
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 1. PROFILE & HERO */}
          {activeTab === 'profile' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">Profile & Hero Identity</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Update your core personal identity, academic status, and hero imagery.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className={labelCls}>Profile Picture</p>
                  <div className="flex items-center gap-4">
                    <img
                      src={draft.profile.avatarUrl}
                      alt="Avatar preview"
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                    />
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const res = await uploadFile(f);
                            setDraft((d) => ({ ...d, profile: { ...d.profile, avatarUrl: res.url } }));
                            setNotice({ type: 'ok', text: 'Profile picture uploaded. Click Publish Live to apply.' });
                          } catch (err: unknown) {
                            setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className={labelCls}>About / Studio Banner Image</p>
                  <div className="flex items-center gap-4">
                    <img
                      src={draft.profile.heroBannerUrl}
                      alt="Banner preview"
                      className="w-24 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                    />
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Banner</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const res = await uploadFile(f);
                            setDraft((d) => ({ ...d, profile: { ...d.profile, heroBannerUrl: res.url } }));
                            setNotice({ type: 'ok', text: 'Banner uploaded. Click Publish Live to apply.' });
                          } catch (err: unknown) {
                            setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Full Name</label>
                  <input
                    className={inputCls}
                    value={draft.profile.fullName}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, fullName: e.target.value } }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>Nationality</label>
                  <input
                    className={inputCls}
                    value={draft.profile.nationality}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, nationality: e.target.value } }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Professional Headline</label>
                  <input
                    className={inputCls}
                    value={draft.profile.headline}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, headline: e.target.value } }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Hero Introduction</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draft.profile.introduction}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, introduction: e.target.value } }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>Current Education</label>
                  <input
                    className={inputCls}
                    value={draft.profile.currentEducation}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, profile: { ...d.profile, currentEducation: e.target.value } }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>University / Organization</label>
                  <input
                    className={inputCls}
                    value={draft.profile.university}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, university: e.target.value } }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>Academic Year / Level</label>
                  <input
                    className={inputCls}
                    value={draft.profile.academicYear}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, profile: { ...d.profile, academicYear: e.target.value } }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Contact Email</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={draft.profile.email}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, email: e.target.value } }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>SSC GPA</label>
                  <input
                    className={inputCls}
                    value={draft.profile.sscGpa}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, sscGpa: e.target.value } }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>HSC GPA</label>
                  <input
                    className={inputCls}
                    value={draft.profile.hscGpa}
                    onChange={(e) => setDraft((d) => ({ ...d, profile: { ...d.profile, hscGpa: e.target.value } }))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. ABOUT ME */}
          {activeTab === 'about' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-xl font-bold">About Me Content</h2>
              {(
                [
                  { key: 'aboutBackground', label: 'Personal Background' },
                  { key: 'aboutJourney', label: 'Educational Journey' },
                  { key: 'aboutInterests', label: 'Interests & Curiosity' },
                  { key: 'aboutMindset', label: 'Personality & Professional Mindset' },
                  { key: 'aboutAmbitions', label: 'Career Ambitions' },
                  { key: 'aboutGoals', label: 'Future Goals' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className={labelCls}>{field.label}</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draft.profile[field.key]}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, profile: { ...d.profile, [field.key]: e.target.value } }))
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {/* 3. EDUCATION */}
          {activeTab === 'education' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Education Timeline</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: EducationItem = {
                      id: makeId('edu'),
                      degree: 'New Academic Degree / Certification',
                      institution: 'Institution Name',
                      location: 'Country',
                      period: '2026 — Present',
                      grade: 'In Progress',
                      status: 'Currently Pursuing',
                      description: '',
                      highlights: [],
                      order: draft.education.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, education: [...d.education, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Education</span>
                </button>
              </div>

              <div className="space-y-4">
                {[...draft.education]
                  .sort((a, b) => a.order - b.order)
                  .map((item, idx) => (
                    <div key={item.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                          Entry {idx + 1} · {item.published ? 'Published' : 'Hidden'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, education: reorderList(d.education, idx, -1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, education: reorderList(d.education, idx, 1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id ? { ...x, published: !x.published } : x
                                ),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                            title={item.published ? 'Unpublish' : 'Publish'}
                          >
                            {item.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: item.degree,
                                onConfirm: () =>
                                  setDraft((d) => ({
                                    ...d,
                                    education: d.education.filter((x) => x.id !== item.id),
                                  })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Degree / Program</label>
                          <input
                            className={inputCls}
                            value={item.degree}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id ? { ...x, degree: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Institution</label>
                          <input
                            className={inputCls}
                            value={item.institution}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id ? { ...x, institution: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Location</label>
                          <input
                            className={inputCls}
                            value={item.location}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id ? { ...x, location: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Grade / GPA</label>
                          <input
                            className={inputCls}
                            value={item.grade}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id ? { ...x, grade: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Period</label>
                          <input
                            className={inputCls}
                            value={item.period}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id ? { ...x, period: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Status</label>
                          <select
                            className={inputCls}
                            value={item.status}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id
                                    ? { ...x, status: e.target.value as EducationItem['status'] }
                                    : x
                                ),
                              }))
                            }
                          >
                            <option value="Currently Pursuing">Currently Pursuing</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Description</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={item.description}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                education: d.education.map((x) =>
                                  x.id === item.id ? { ...x, description: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 4. SKILLS */}
          {activeTab === 'skills' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Skills & Expertise</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: SkillItem = {
                      id: makeId('skill'),
                      name: 'New Skill',
                      category: 'Programming Languages',
                      proficiency: 70,
                      showProgress: true,
                      levelLabel: 'Intermediate',
                      status: 'Practicing',
                      description: '',
                      order: draft.skills.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, skills: [...d.skills, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Skill</span>
                </button>
              </div>

              <div className="space-y-4">
                {[...draft.skills]
                  .sort((a, b) => a.order - b.order)
                  .map((skill, idx) => (
                    <div key={skill.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                          {skill.name} · {skill.published ? 'Published' : 'Hidden'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, skills: reorderList(d.skills, idx, -1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, skills: reorderList(d.skills, idx, 1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                skills: d.skills.map((x) =>
                                  x.id === skill.id ? { ...x, published: !x.published } : x
                                ),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            {skill.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: skill.name,
                                onConfirm: () =>
                                  setDraft((d) => ({
                                    ...d,
                                    skills: d.skills.filter((x) => x.id !== skill.id),
                                  })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelCls}>Skill Name</label>
                          <input
                            className={inputCls}
                            value={skill.name}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                skills: d.skills.map((x) => (x.id === skill.id ? { ...x, name: e.target.value } : x)),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Category</label>
                          <input
                            list="skill-cats"
                            className={inputCls}
                            value={skill.category}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                skills: d.skills.map((x) =>
                                  x.id === skill.id ? { ...x, category: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Level Label</label>
                          <input
                            className={inputCls}
                            value={skill.levelLabel}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                skills: d.skills.map((x) =>
                                  x.id === skill.id ? { ...x, levelLabel: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Proficiency ({skill.proficiency}%)</label>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={skill.proficiency}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                skills: d.skills.map((x) =>
                                  x.id === skill.id ? { ...x, proficiency: Number(e.target.value) } : x
                                ),
                              }))
                            }
                            className="w-full mt-2"
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Learning Status</label>
                          <input
                            className={inputCls}
                            value={skill.status}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                skills: d.skills.map((x) =>
                                  x.id === skill.id ? { ...x, status: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-end pb-2">
                          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={skill.showProgress}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  skills: d.skills.map((x) =>
                                    x.id === skill.id ? { ...x, showProgress: e.target.checked } : x
                                  ),
                                }))
                              }
                            />
                            <span>Show Progress Bar</span>
                          </label>
                        </div>
                        <div className="sm:col-span-3">
                          <label className={labelCls}>Description</label>
                          <input
                            className={inputCls}
                            value={skill.description}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                skills: d.skills.map((x) =>
                                  x.id === skill.id ? { ...x, description: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
              <datalist id="skill-cats">
                <option value="Programming Languages" />
                <option value="Web Development" />
                <option value="Database Management" />
                <option value="AI & Machine Learning" />
                <option value="Tools & Technologies" />
                <option value="Other Technical Skills" />
                <option value="Soft Skills" />
              </datalist>
            </div>
          )}

          {/* 5. PROJECTS */}
          {activeTab === 'projects' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Projects Showcase</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: ProjectItem = {
                      id: makeId('proj'),
                      title: 'New Engineering Project',
                      slug: `project-${Date.now()}`,
                      summary: 'Concise summary of what this project solves.',
                      description: '',
                      category: 'Web Application',
                      technologies: ['TypeScript', 'React'],
                      thumbnailUrl: '/src/assets/images/project_fallback_mesh_1796315409767.jpg',
                      screenshots: [],
                      githubUrl: '',
                      demoUrl: '',
                      status: 'Ongoing',
                      createdDate: new Date().toISOString().slice(0, 7),
                      featured: false,
                      order: draft.projects.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, projects: [...d.projects, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Project</span>
                </button>
              </div>

              {draft.projects.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No projects added yet. Click &ldquo;Add Project&rdquo; whenever you are ready to showcase your work.
                </p>
              )}

              <div className="space-y-4">
                {[...draft.projects]
                  .sort((a, b) => a.order - b.order)
                  .map((proj, idx) => (
                    <div key={proj.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                          {proj.title} · {proj.published ? 'Published' : 'Draft'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, projects: reorderList(d.projects, idx, -1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, projects: reorderList(d.projects, idx, 1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, published: !x.published } : x
                                ),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            {proj.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: proj.title,
                                onConfirm: () =>
                                  setDraft((d) => ({
                                    ...d,
                                    projects: d.projects.filter((x) => x.id !== proj.id),
                                  })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Title</label>
                          <input
                            className={inputCls}
                            value={proj.title}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id
                                    ? {
                                        ...x,
                                        title: e.target.value,
                                        slug: e.target.value
                                          .toLowerCase()
                                          .replace(/[^a-z0-9]+/g, '-')
                                          .replace(/(^-|-$)/g, ''),
                                      }
                                    : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Category</label>
                          <input
                            className={inputCls}
                            value={proj.category}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, category: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Status</label>
                          <select
                            className={inputCls}
                            value={proj.status}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, status: e.target.value as ProjectItem['status'] } : x
                                ),
                              }))
                            }
                          >
                            <option value="Completed">Completed</option>
                            <option value="Ongoing">Ongoing</option>
                            <option value="Planned">Planned</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Creation Date</label>
                          <input
                            className={inputCls}
                            value={proj.createdDate}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, createdDate: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>GitHub URL</label>
                          <input
                            className={inputCls}
                            value={proj.githubUrl}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, githubUrl: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Live Demo URL</label>
                          <input
                            className={inputCls}
                            value={proj.demoUrl}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, demoUrl: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Technologies (comma-separated)</label>
                          <input
                            className={inputCls}
                            value={proj.technologies.join(', ')}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id
                                    ? {
                                        ...x,
                                        technologies: e.target.value
                                          .split(',')
                                          .map((t) => t.trim())
                                          .filter(Boolean),
                                      }
                                    : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Summary</label>
                          <input
                            className={inputCls}
                            value={proj.summary}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, summary: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Detailed Description</label>
                          <textarea
                            rows={3}
                            className={inputCls}
                            value={proj.description}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                projects: d.projects.map((x) =>
                                  x.id === proj.id ? { ...x, description: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Thumbnail Image</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                try {
                                  const res = await uploadFile(f);
                                  setDraft((d) => ({
                                    ...d,
                                    projects: d.projects.map((x) =>
                                      x.id === proj.id ? { ...x, thumbnailUrl: res.url } : x
                                    ),
                                  }));
                                } catch (err: unknown) {
                                  setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' });
                                }
                              }}
                            />
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={proj.featured}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  projects: d.projects.map((x) =>
                                    x.id === proj.id ? { ...x, featured: e.target.checked } : x
                                  ),
                                }))
                              }
                            />
                            <span>Featured Project</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 6. ACHIEVEMENTS */}
          {activeTab === 'achievements' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Achievements & Awards</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: AchievementItem = {
                      id: makeId('ach'),
                      title: 'New Achievement',
                      category: 'Academic',
                      organization: '',
                      date: new Date().toISOString().slice(0, 7),
                      description: '',
                      imageUrl: '',
                      certificateUrl: '',
                      order: draft.achievements.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, achievements: [...d.achievements, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Achievement</span>
                </button>
              </div>
              {draft.achievements.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No achievements added yet. Add awards, hackathons, leadership milestones, or academic honors here.
                </p>
              )}
              <div className="space-y-4">
                {[...draft.achievements]
                  .sort((a, b) => a.order - b.order)
                  .map((ach, idx) => (
                    <div key={ach.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">{ach.title}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({ ...d, achievements: reorderList(d.achievements, idx, -1) }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({ ...d, achievements: reorderList(d.achievements, idx, 1) }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                achievements: d.achievements.map((x) =>
                                  x.id === ach.id ? { ...x, published: !x.published } : x
                                ),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            {ach.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: ach.title,
                                onConfirm: () =>
                                  setDraft((d) => ({
                                    ...d,
                                    achievements: d.achievements.filter((x) => x.id !== ach.id),
                                  })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Title</label>
                          <input
                            className={inputCls}
                            value={ach.title}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                achievements: d.achievements.map((x) =>
                                  x.id === ach.id ? { ...x, title: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Category</label>
                          <input
                            className={inputCls}
                            value={ach.category}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                achievements: d.achievements.map((x) =>
                                  x.id === ach.id ? { ...x, category: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Organization</label>
                          <input
                            className={inputCls}
                            value={ach.organization}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                achievements: d.achievements.map((x) =>
                                  x.id === ach.id ? { ...x, organization: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Date</label>
                          <input
                            className={inputCls}
                            value={ach.date}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                achievements: d.achievements.map((x) =>
                                  x.id === ach.id ? { ...x, date: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Description</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={ach.description}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                achievements: d.achievements.map((x) =>
                                  x.id === ach.id ? { ...x, description: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Photo</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                try {
                                  const res = await uploadFile(f);
                                  setDraft((d) => ({
                                    ...d,
                                    achievements: d.achievements.map((x) =>
                                      x.id === ach.id ? { ...x, imageUrl: res.url } : x
                                    ),
                                  }));
                                } catch (err: unknown) {
                                  setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' });
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 7. CERTIFICATES */}
          {activeTab === 'certificates' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Certificates Gallery</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: CertificateItem = {
                      id: makeId('cert'),
                      name: 'New Certificate',
                      issuer: 'Issuing Organization',
                      issueDate: new Date().toISOString().slice(0, 7),
                      credentialId: '',
                      verificationUrl: '',
                      fileUrl: '',
                      fileType: 'none',
                      description: '',
                      order: draft.certificates.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, certificates: [...d.certificates, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Certificate</span>
                </button>
              </div>
              {draft.certificates.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No certificates uploaded yet. Upload image or PDF certificates whenever earned.
                </p>
              )}
              <div className="space-y-4">
                {[...draft.certificates]
                  .sort((a, b) => a.order - b.order)
                  .map((cert, idx) => (
                    <div key={cert.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">{cert.name}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({ ...d, certificates: reorderList(d.certificates, idx, -1) }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({ ...d, certificates: reorderList(d.certificates, idx, 1) }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                certificates: d.certificates.map((x) =>
                                  x.id === cert.id ? { ...x, published: !x.published } : x
                                ),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            {cert.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: cert.name,
                                onConfirm: () =>
                                  setDraft((d) => ({
                                    ...d,
                                    certificates: d.certificates.filter((x) => x.id !== cert.id),
                                  })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Certificate Name</label>
                          <input
                            className={inputCls}
                            value={cert.name}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                certificates: d.certificates.map((x) =>
                                  x.id === cert.id ? { ...x, name: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Issuing Organization</label>
                          <input
                            className={inputCls}
                            value={cert.issuer}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                certificates: d.certificates.map((x) =>
                                  x.id === cert.id ? { ...x, issuer: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Issue Date</label>
                          <input
                            className={inputCls}
                            value={cert.issueDate}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                certificates: d.certificates.map((x) =>
                                  x.id === cert.id ? { ...x, issueDate: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Credential ID</label>
                          <input
                            className={inputCls}
                            value={cert.credentialId}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                certificates: d.certificates.map((x) =>
                                  x.id === cert.id ? { ...x, credentialId: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Verification URL</label>
                          <input
                            className={inputCls}
                            value={cert.verificationUrl}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                certificates: d.certificates.map((x) =>
                                  x.id === cert.id ? { ...x, verificationUrl: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-2 flex items-center gap-3">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Image or PDF</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,application/pdf"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                try {
                                  const res = await uploadFile(f);
                                  setDraft((d) => ({
                                    ...d,
                                    certificates: d.certificates.map((x) =>
                                      x.id === cert.id ? { ...x, fileUrl: res.url, fileType: res.fileType } : x
                                    ),
                                  }));
                                } catch (err: unknown) {
                                  setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' });
                                }
                              }}
                            />
                          </label>
                          {cert.fileUrl && (
                            <span className="text-xs text-emerald-600 dark:text-emerald-400">
                              File attached ({cert.fileType.toUpperCase()})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 8. EXPERIENCE */}
          {activeTab === 'experience' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Experience & Career</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: ExperienceItem = {
                      id: makeId('exp'),
                      role: 'Role / Position',
                      organization: 'Organization',
                      type: 'Internship',
                      startDate: '2027-05',
                      endDate: '',
                      current: true,
                      location: '',
                      description: '',
                      responsibilities: [],
                      order: draft.experience.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, experience: [...d.experience, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Experience</span>
                </button>
              </div>
              <div className="space-y-4">
                {[...draft.experience]
                  .sort((a, b) => a.order - b.order)
                  .map((exp, idx) => (
                    <div key={exp.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">{exp.role}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({ ...d, experience: reorderList(d.experience, idx, -1) }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, experience: reorderList(d.experience, idx, 1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, published: !x.published } : x
                                ),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            {exp.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: exp.role,
                                onConfirm: () =>
                                  setDraft((d) => ({
                                    ...d,
                                    experience: d.experience.filter((x) => x.id !== exp.id),
                                  })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Role / Title</label>
                          <input
                            className={inputCls}
                            value={exp.role}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, role: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Organization</label>
                          <input
                            className={inputCls}
                            value={exp.organization}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, organization: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Type</label>
                          <select
                            className={inputCls}
                            value={exp.type}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, type: e.target.value as ExperienceItem['type'] } : x
                                ),
                              }))
                            }
                          >
                            <option value="Internship">Internship</option>
                            <option value="Work">Work</option>
                            <option value="Volunteering">Volunteering</option>
                            <option value="Leadership">Leadership</option>
                            <option value="Freelance">Freelance</option>
                            <option value="Professional Activity">Professional Activity</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Location</label>
                          <input
                            className={inputCls}
                            value={exp.location}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, location: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Start Date</label>
                          <input
                            className={inputCls}
                            value={exp.startDate}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, startDate: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>End Date</label>
                          <input
                            className={inputCls}
                            disabled={exp.current}
                            value={exp.current ? 'Present' : exp.endDate}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, endDate: e.target.value } : x
                                ),
                              }))
                            }
                          />
                          <label className="mt-1.5 inline-flex items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              checked={exp.current}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  experience: d.experience.map((x) =>
                                    x.id === exp.id ? { ...x, current: e.target.checked } : x
                                  ),
                                }))
                              }
                            />
                            <span>Current Role</span>
                          </label>
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Description</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={exp.description}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                experience: d.experience.map((x) =>
                                  x.id === exp.id ? { ...x, description: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 9. CURRENTLY LEARNING */}
          {activeTab === 'learning' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Currently Learning</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: LearningItem = {
                      id: makeId('learn'),
                      topic: 'New Learning Topic',
                      category: 'Computer Science',
                      description: '',
                      startDate: '1st Year',
                      status: 'Active',
                      progress: 25,
                      order: draft.learning.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, learning: [...d.learning, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Topic</span>
                </button>
              </div>
              <div className="space-y-4">
                {[...draft.learning]
                  .sort((a, b) => a.order - b.order)
                  .map((item, idx) => (
                    <div key={item.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">{item.topic}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, learning: reorderList(d.learning, idx, -1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, learning: reorderList(d.learning, idx, 1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: item.topic,
                                onConfirm: () =>
                                  setDraft((d) => ({ ...d, learning: d.learning.filter((x) => x.id !== item.id) })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Technology / Topic</label>
                          <input
                            className={inputCls}
                            value={item.topic}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                learning: d.learning.map((x) =>
                                  x.id === item.id ? { ...x, topic: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Category</label>
                          <input
                            className={inputCls}
                            value={item.category}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                learning: d.learning.map((x) =>
                                  x.id === item.id ? { ...x, category: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Start Date</label>
                          <input
                            className={inputCls}
                            value={item.startDate}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                learning: d.learning.map((x) =>
                                  x.id === item.id ? { ...x, startDate: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Status</label>
                          <select
                            className={inputCls}
                            value={item.status}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                learning: d.learning.map((x) =>
                                  x.id === item.id ? { ...x, status: e.target.value as LearningItem['status'] } : x
                                ),
                              }))
                            }
                          >
                            <option value="Active">Active</option>
                            <option value="Exploring">Exploring</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Description</label>
                          <input
                            className={inputCls}
                            value={item.description}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                learning: d.learning.map((x) =>
                                  x.id === item.id ? { ...x, description: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 10. GOALS & INTERESTS */}
          {activeTab === 'goals' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Goals & Interests</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: GoalItem = {
                      id: makeId('goal'),
                      title: 'New Goal or Research Interest',
                      type: 'Short-Term',
                      description: '',
                      targetHorizon: '2027',
                      order: draft.goals.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, goals: [...d.goals, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Goal</span>
                </button>
              </div>
              <div className="space-y-4">
                {[...draft.goals]
                  .sort((a, b) => a.order - b.order)
                  .map((goal, idx) => (
                    <div key={goal.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">{goal.title}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, goals: reorderList(d.goals, idx, -1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, goals: reorderList(d.goals, idx, 1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: goal.title,
                                onConfirm: () =>
                                  setDraft((d) => ({ ...d, goals: d.goals.filter((x) => x.id !== goal.id) })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelCls}>Title</label>
                          <input
                            className={inputCls}
                            value={goal.title}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                goals: d.goals.map((x) => (x.id === goal.id ? { ...x, title: e.target.value } : x)),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Type</label>
                          <select
                            className={inputCls}
                            value={goal.type}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                goals: d.goals.map((x) =>
                                  x.id === goal.id ? { ...x, type: e.target.value as GoalItem['type'] } : x
                                ),
                              }))
                            }
                          >
                            <option value="Short-Term">Short-Term</option>
                            <option value="Long-Term">Long-Term</option>
                            <option value="Professional Interest">Professional Interest</option>
                            <option value="Research Interest">Research Interest</option>
                            <option value="Personal Development">Personal Development</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Horizon</label>
                          <input
                            className={inputCls}
                            value={goal.targetHorizon}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                goals: d.goals.map((x) =>
                                  x.id === goal.id ? { ...x, targetHorizon: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className={labelCls}>Description</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={goal.description}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                goals: d.goals.map((x) =>
                                  x.id === goal.id ? { ...x, description: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 11. SOCIAL LINKS */}
          {activeTab === 'social' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold">Social Media Links</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Add URLs and toggle Published to display each social icon publicly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next: SocialLinkItem = {
                      id: makeId('soc'),
                      platform: 'Other',
                      label: 'Website',
                      url: 'https://',
                      handle: '',
                      order: draft.socialLinks.length,
                      published: true,
                    };
                    setDraft((d) => ({ ...d, socialLinks: [...d.socialLinks, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Platform</span>
                </button>
              </div>
              <div className="space-y-3">
                {[...draft.socialLinks]
                  .sort((a, b) => a.order - b.order)
                  .map((link, idx) => (
                    <div
                      key={link.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-3">
                        <label className={labelCls}>Platform</label>
                        <select
                          className={inputCls}
                          value={link.platform}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              socialLinks: d.socialLinks.map((x) =>
                                x.id === link.id
                                  ? { ...x, platform: e.target.value as SocialLinkItem['platform'] }
                                  : x
                              ),
                            }))
                          }
                        >
                          <option value="Instagram">Instagram</option>
                          <option value="X (Twitter)">X (Twitter)</option>
                          <option value="LinkedIn">LinkedIn</option>
                          <option value="GitHub">GitHub</option>
                          <option value="Gmail">Gmail</option>
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="Website">Website</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="sm:col-span-6">
                        <label className={labelCls}>Profile URL (https:// or mailto:)</label>
                        <input
                          className={inputCls}
                          value={link.url}
                          placeholder="https://github.com/username"
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              socialLinks: d.socialLinks.map((x) =>
                                x.id === link.id ? { ...x, url: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="sm:col-span-3 flex items-center justify-end gap-1.5 pt-4 sm:pt-5">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({ ...d, socialLinks: reorderList(d.socialLinks, idx, -1) }))
                          }
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({ ...d, socialLinks: reorderList(d.socialLinks, idx, 1) }))
                          }
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              socialLinks: d.socialLinks.map((x) =>
                                x.id === link.id ? { ...x, published: !x.published } : x
                              ),
                            }))
                          }
                          className={`px-2.5 py-2 rounded-lg text-xs font-medium border ${
                            link.published
                              ? 'border-emerald-400 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-300 dark:border-slate-700 text-slate-500'
                          }`}
                        >
                          {link.published ? 'Live' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              label: link.platform,
                              onConfirm: () =>
                                setDraft((d) => ({
                                  ...d,
                                  socialLinks: d.socialLinks.filter((x) => x.id !== link.id),
                                })),
                            })
                          }
                          className="p-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 12. RESUME / CV */}
          {activeTab === 'resume' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold">CV / Resume Management</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Upload or replace your PDF CV. The public download and preview links update automatically once published.
                </p>
              </div>
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">
                    {draft.profile.cvFileName || 'No PDF uploaded yet'}
                  </p>
                  {draft.profile.cvUpdatedAt && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Uploaded: {new Date(draft.profile.cvUpdatedAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    style={{ backgroundColor: 'var(--accent-color)' }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{draft.profile.cvUrl ? 'Replace CV (PDF)' : 'Upload CV (PDF)'}</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const res = await uploadFile(f);
                          setDraft((d) => ({
                            ...d,
                            profile: {
                              ...d.profile,
                              cvUrl: res.url,
                              cvFileName: res.fileName,
                              cvUpdatedAt: new Date().toISOString(),
                            },
                          }));
                          setNotice({ type: 'ok', text: 'CV PDF uploaded. Click Publish Live to update public link.' });
                        } catch (err: unknown) {
                          setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' });
                        }
                      }}
                    />
                  </label>
                  {draft.profile.cvUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          profile: { ...d.profile, cvUrl: null, cvFileName: null, cvUpdatedAt: null },
                        }))
                      }
                      className="px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-600"
                    >
                      Remove CV
                    </button>
                  )}
                </div>
              </div>
              {draft.profile.cvUrl && (
                <iframe
                  src={draft.profile.cvUrl}
                  title="CV Preview"
                  className="w-full h-[460px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
                />
              )}
            </div>
          )}

          {/* 13. BLOG / ARTICLES */}
          {activeTab === 'blog' && (
            <div className="glass-panel-solid p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Blog & Technical Articles</h2>
                <button
                  type="button"
                  onClick={() => {
                    const next: BlogPostItem = {
                      id: makeId('post'),
                      title: 'New Article',
                      slug: `article-${Date.now()}`,
                      category: 'Learning Notes',
                      excerpt: 'Brief article summary...',
                      content: 'Write your article paragraphs here.\n\n## Subheading\n\nAdd more technical details.',
                      coverImageUrl: '',
                      publishedAt: new Date().toISOString().slice(0, 10),
                      readTime: '3 min read',
                      published: true,
                      order: draft.blogPosts.length,
                    };
                    setDraft((d) => ({ ...d, blogPosts: [...d.blogPosts, next] }));
                  }}
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Article</span>
                </button>
              </div>
              <div className="space-y-4">
                {[...draft.blogPosts]
                  .sort((a, b) => a.order - b.order)
                  .map((post, idx) => (
                    <div key={post.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                          {post.title} · {post.published ? 'Published' : 'Draft'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({ ...d, blogPosts: reorderList(d.blogPosts, idx, -1) }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, blogPosts: reorderList(d.blogPosts, idx, 1) }))}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                blogPosts: d.blogPosts.map((x) =>
                                  x.id === post.id ? { ...x, published: !x.published } : x
                                ),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            {post.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: post.title,
                                onConfirm: () =>
                                  setDraft((d) => ({
                                    ...d,
                                    blogPosts: d.blogPosts.filter((x) => x.id !== post.id),
                                  })),
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Title</label>
                          <input
                            className={inputCls}
                            value={post.title}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                blogPosts: d.blogPosts.map((x) =>
                                  x.id === post.id ? { ...x, title: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Category</label>
                          <input
                            className={inputCls}
                            value={post.category}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                blogPosts: d.blogPosts.map((x) =>
                                  x.id === post.id ? { ...x, category: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className={labelCls}>Excerpt</label>
                          <input
                            className={inputCls}
                            value={post.excerpt}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                blogPosts: d.blogPosts.map((x) =>
                                  x.id === post.id ? { ...x, excerpt: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className={labelCls}>Article Content</label>
                          <textarea
                            rows={5}
                            className={inputCls}
                            value={post.content}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                blogPosts: d.blogPosts.map((x) =>
                                  x.id === post.id ? { ...x, content: e.target.value } : x
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Cover Image</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                try {
                                  const res = await uploadFile(f);
                                  setDraft((d) => ({
                                    ...d,
                                    blogPosts: d.blogPosts.map((x) =>
                                      x.id === post.id ? { ...x, coverImageUrl: res.url } : x
                                    ),
                                  }));
                                } catch (err: unknown) {
                                  setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' });
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 14. MODERATION & INBOX */}
          {activeTab === 'moderation' && (
            <div className="space-y-6">
              <div className="glass-panel-solid p-6 sm:p-8 space-y-4">
                <h2 className="font-display text-xl font-bold">Visitor Feedback Moderation</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Only feedback marked Approved appears publicly. Click Publish Live after moderating.
                </p>
                {draft.feedback.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No feedback submissions yet.</p>
                ) : (
                  <div className="space-y-3">
                    {draft.feedback.map((fb) => (
                      <div key={fb.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs">
                            <span className="font-semibold text-sm">{fb.name}</span>
                            {fb.email && <span className="text-slate-500 ml-2">({fb.email})</span>}
                            <span className="ml-2 text-amber-500 font-semibold">{fb.rating}/5 ★</span>
                            <span className="ml-2 uppercase text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                              {fb.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((d) => ({
                                  ...d,
                                  feedback: d.feedback.map((x) =>
                                    x.id === fb.id ? { ...x, status: 'approved' } : x
                                  ),
                                }))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((d) => ({
                                  ...d,
                                  feedback: d.feedback.map((x) =>
                                    x.id === fb.id ? { ...x, status: 'rejected' } : x
                                  ),
                                }))
                              }
                              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  label: `Feedback from ${fb.name}`,
                                  onConfirm: () =>
                                    setDraft((d) => ({
                                      ...d,
                                      feedback: d.feedback.filter((x) => x.id !== fb.id),
                                    })),
                                })
                              }
                              className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{fb.message}</p>
                        {fb.suggestion && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">Suggestion: {fb.suggestion}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass-panel-solid p-6 sm:p-8 space-y-4">
                <h2 className="font-display text-xl font-bold">Contact Messages Inbox</h2>
                {draft.contactMessages.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No contact inquiries yet.</p>
                ) : (
                  <div className="space-y-3">
                    {draft.contactMessages.map((msg) => (
                      <div key={msg.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">
                              {msg.subject} {!msg.read && <span className="text-xs text-sky-600 ml-1">(Unread)</span>}
                            </p>
                            <p className="text-xs text-slate-500">
                              From: {msg.name} ({msg.email}) · {new Date(msg.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {!msg.read && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((d) => ({
                                    ...d,
                                    contactMessages: d.contactMessages.map((x) =>
                                      x.id === msg.id ? { ...x, read: true } : x
                                    ),
                                  }))
                                }
                                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                              >
                                Mark Read
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  label: `Message "${msg.subject}"`,
                                  onConfirm: () =>
                                    setDraft((d) => ({
                                      ...d,
                                      contactMessages: d.contactMessages.filter((x) => x.id !== msg.id),
                                    })),
                                })
                              }
                              className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">{msg.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 15. DESIGN, LAYOUT, SECTION ORDER & CUSTOM SECTIONS */}
          {activeTab === 'design' && (
            <div className="space-y-6">
              <div className="glass-panel-solid p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold">Theme, Colors, Typography & Glass Layout</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Click &ldquo;Preview Changes&rdquo; in the top bar anytime to inspect design changes before publishing.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Default Theme Mode</label>
                    <select
                      className={inputCls}
                      value={draft.settings.themeMode}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: { ...d.settings, themeMode: e.target.value as PortfolioData['settings']['themeMode'] },
                        }))
                      }
                    >
                      <option value="light">Light Theme</option>
                      <option value="dark">Dark Theme</option>
                      <option value="system">System Default</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Accent Color Preset</label>
                    <select
                      className={inputCls}
                      value={draft.settings.accentPreset}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            accentPreset: e.target.value as PortfolioData['settings']['accentPreset'],
                          },
                        }))
                      }
                    >
                      {Object.entries(ACCENT_HEX_MAP).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                      <option value="custom">Custom Hex Color</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Custom Accent Hex</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={draft.settings.customAccentHex}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            settings: { ...d.settings, accentPreset: 'custom', customAccentHex: e.target.value },
                          }))
                        }
                        className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                      />
                      <input
                        className={inputCls}
                        value={draft.settings.customAccentHex}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            settings: { ...d.settings, customAccentHex: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Typography Pairing</label>
                    <select
                      className={inputCls}
                      value={draft.settings.fontPair}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: { ...d.settings, fontPair: e.target.value as PortfolioData['settings']['fontPair'] },
                        }))
                      }
                    >
                      {Object.entries(FONT_PAIR_MAP).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Live Background Speed</label>
                    <select
                      className={inputCls}
                      value={draft.settings.bgMotionSpeed || 'balanced'}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            bgMotionSpeed: e.target.value as NonNullable<PortfolioData['settings']['bgMotionSpeed']>,
                          },
                        }))
                      }
                    >
                      <option value="calm">Calm & Gentle</option>
                      <option value="balanced">Balanced Fluid</option>
                      <option value="dynamic">Dynamic Motion</option>
                      <option value="still">Still (Static)</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Background Density</label>
                    <select
                      className={inputCls}
                      value={draft.settings.bgDensity || 'medium'}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            bgDensity: e.target.value as NonNullable<PortfolioData['settings']['bgDensity']>,
                          },
                        }))
                      }
                    >
                      <option value="low">Minimal</option>
                      <option value="medium">Balanced</option>
                      <option value="high">Rich & Detailed</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.settings.bgInteractive ?? true}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            settings: { ...d.settings, bgInteractive: e.target.checked },
                          }))
                        }
                      />
                      <span>Interactive Pointer Parallax</span>
                    </label>
                  </div>

                  <div>
                    <label className={labelCls}>Card Surface Style</label>
                    <select
                      className={inputCls}
                      value={draft.settings.cardStyle}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: { ...d.settings, cardStyle: e.target.value as PortfolioData['settings']['cardStyle'] },
                        }))
                      }
                    >
                      <option value="frosted-glass">Frosted Glass</option>
                      <option value="crystal-clear">Crystal Translucent</option>
                      <option value="architectural-solid">Solid Architectural</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Border Radius</label>
                    <select
                      className={inputCls}
                      value={draft.settings.borderRadius}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            borderRadius: e.target.value as PortfolioData['settings']['borderRadius'],
                          },
                        }))
                      }
                    >
                      <option value="rounded">Modern Rounded</option>
                      <option value="soft">Soft Medium</option>
                      <option value="sharp">Crisp Architectural</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Navigation Style</label>
                    <select
                      className={inputCls}
                      value={draft.settings.navLayout}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: { ...d.settings, navLayout: e.target.value as PortfolioData['settings']['navLayout'] },
                        }))
                      }
                    >
                      <option value="top-glass">Full-Width Glass Header</option>
                      <option value="floating-dock">Floating Glass Dock</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Hero Layout</label>
                    <select
                      className={inputCls}
                      value={draft.settings.heroLayout}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: { ...d.settings, heroLayout: e.target.value as PortfolioData['settings']['heroLayout'] },
                        }))
                      }
                    >
                      <option value="split-3d">Split Identity + 3D Viewport</option>
                      <option value="centered-3d">Centered Hero + 3D Showcase</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Avatar Shape</label>
                    <select
                      className={inputCls}
                      value={draft.settings.avatarShape}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: { ...d.settings, avatarShape: e.target.value as PortfolioData['settings']['avatarShape'] },
                        }))
                      }
                    >
                      <option value="rounded-square">Rounded Frame</option>
                      <option value="circle">Circle</option>
                      <option value="crystal-frame">Crystal Tilted Frame</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Avatar Size</label>
                    <select
                      className={inputCls}
                      value={draft.settings.avatarSize}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: { ...d.settings, avatarSize: e.target.value as PortfolioData['settings']['avatarSize'] },
                        }))
                      }
                    >
                      <option value="sm">Compact</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Animation Intensity</label>
                    <select
                      className={inputCls}
                      value={draft.settings.animationIntensity}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          settings: {
                            ...d.settings,
                            animationIntensity: e.target.value as PortfolioData['settings']['animationIntensity'],
                          },
                        }))
                      }
                    >
                      <option value="balanced">Balanced Fluid Motion</option>
                      <option value="subtle">Subtle</option>
                      <option value="minimal">Minimal / Reduced</option>
                    </select>
                  </div>
                </div>

                {/* Live Background Design Gallery */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div>
                    <h3 className="font-display text-base font-bold">Live Background Design</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Choose from 9 live interactive canvas backgrounds for the entire website.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {BACKGROUND_PRESETS.map((preset) => {
                      const active = normalizeBackgroundStyle(draft.settings.backgroundStyle) === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              settings: { ...d.settings, backgroundStyle: preset.id },
                            }))
                          }
                          className={`p-4 rounded-xl border text-left transition-all ${
                            active
                              ? 'border-sky-500 bg-sky-500/10 ring-2 ring-sky-500/30'
                              : 'border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold">{preset.label}</span>
                            {active && <Check className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />}
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {preset.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Section Ordering & Visibility */}
              <div className="glass-panel-solid p-6 sm:p-8 space-y-4">
                <h3 className="font-display text-lg font-bold">Section Order & Visibility</h3>
                <div className="space-y-2">
                  {draft.settings.sectionOrder.map((secKey, idx) => (
                    <div
                      key={secKey}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800"
                    >
                      <span className="text-sm font-medium">{SECTION_LABELS[secKey]}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (idx === 0) return;
                            const next = [...draft.settings.sectionOrder];
                            const [m] = next.splice(idx, 1);
                            next.splice(idx - 1, 0, m);
                            setDraft((d) => ({ ...d, settings: { ...d.settings, sectionOrder: next } }));
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (idx === draft.settings.sectionOrder.length - 1) return;
                            const next = [...draft.settings.sectionOrder];
                            const [m] = next.splice(idx, 1);
                            next.splice(idx + 1, 0, m);
                            setDraft((d) => ({ ...d, settings: { ...d.settings, sectionOrder: next } }));
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={secKey === 'hero'}
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              settings: {
                                ...d.settings,
                                sectionVisibility: {
                                  ...d.settings.sectionVisibility,
                                  [secKey]: !d.settings.sectionVisibility[secKey],
                                },
                              },
                            }))
                          }
                          className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                            draft.settings.sectionVisibility[secKey]
                              ? 'border-emerald-400 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-300 dark:border-slate-700 text-slate-500'
                          }`}
                        >
                          {draft.settings.sectionVisibility[secKey] ? 'Visible' : 'Hidden'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Future Custom Sections Builder */}
              <div className="glass-panel-solid p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold">Custom Future Sections</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Create brand-new sections (e.g., Research Publications, Patents, Teaching) anytime.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next: CustomSectionItem = {
                        id: makeId('sec'),
                        title: 'New Custom Section',
                        subtitle: '',
                        category: 'Academic & Career',
                        body: '',
                        published: true,
                        order: (draft.settings.customSections || []).length,
                      };
                      setDraft((d) => ({
                        ...d,
                        settings: {
                          ...d.settings,
                          customSections: [...(d.settings.customSections || []), next],
                        },
                      }));
                    }}
                    style={{ backgroundColor: 'var(--accent-color)' }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Custom Section</span>
                  </button>
                </div>

                {(draft.settings.customSections || []).map((cs) => (
                  <div key={cs.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-sky-600">{cs.title}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            label: cs.title,
                            onConfirm: () =>
                              setDraft((d) => ({
                                ...d,
                                settings: {
                                  ...d.settings,
                                  customSections: d.settings.customSections.filter((x) => x.id !== cs.id),
                                },
                              })),
                          })
                        }
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        className={inputCls}
                        placeholder="Section Title"
                        value={cs.title}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            settings: {
                              ...d.settings,
                              customSections: d.settings.customSections.map((x) =>
                                x.id === cs.id ? { ...x, title: e.target.value } : x
                              ),
                            },
                          }))
                        }
                      />
                      <input
                        className={inputCls}
                        placeholder="Category Kicker"
                        value={cs.category}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            settings: {
                              ...d.settings,
                              customSections: d.settings.customSections.map((x) =>
                                x.id === cs.id ? { ...x, category: e.target.value } : x
                              ),
                            },
                          }))
                        }
                      />
                      <textarea
                        rows={3}
                        className={`${inputCls} sm:col-span-2`}
                        placeholder="Section content..."
                        value={cs.body}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            settings: {
                              ...d.settings,
                              customSections: d.settings.customSections.map((x) =>
                                x.id === cs.id ? { ...x, body: e.target.value } : x
                              ),
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 16. BACKUP & SECURITY */}
          {activeTab === 'backup' && (
            <div className="space-y-6">
              <div className="glass-panel-solid p-6 sm:p-8 space-y-4">
                <h2 className="font-display text-xl font-bold">Database Backups & Portability</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Export a complete JSON snapshot of your portfolio database for long-term archiving or restore from a previous backup.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    style={{ backgroundColor: 'var(--accent-color)' }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download JSON Backup</span>
                  </button>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                    <Upload className="w-4 h-4" />
                    <span>Restore From Backup</span>
                    <input
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleRestoreBackup(f);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        label: 'all custom edits and restore the original initial seed',
                        onConfirm: handleResetSeed,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-600"
                  >
                    <span>Reset to Initial Seed</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handlePasswordChange} className="glass-panel-solid p-6 sm:p-8 space-y-4 max-w-lg">
                <h3 className="font-display text-lg font-bold">Update Admin Password</h3>
                <div>
                  <label className={labelCls}>Current Password</label>
                  <input
                    type="password"
                    required
                    className={inputCls}
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>New Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    className={inputCls}
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                  />
                </div>
                <button
                  type="submit"
                  style={{ backgroundColor: 'var(--accent-color)' }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </section>
      </div>

      {/* Confirmation Dialog before deleting important content */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="glass-panel-solid w-full max-w-md p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Confirm Deletion</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to remove <span className="font-semibold">{confirmDelete.label}</span>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmDelete.onConfirm();
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
