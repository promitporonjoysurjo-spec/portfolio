import { useCallback, useEffect, useState } from 'react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminDashboard } from './components/AdminDashboard';
import { LiveBackground } from './components/LiveBackground';
import { Navbar } from './components/Navbar';
import { PortfolioView } from './components/PortfolioView';
import type { BackgroundStyle, PortfolioData, PublicPortfolioData, ThemeMode } from './types/portfolio';
import { applySiteTheme, getAccentHex } from './utils/theme';

const USER_THEME_STORAGE_KEY = 'pps_theme_preference';
const USER_BG_STORAGE_KEY = 'pps_bg_preference';

function projectDraftToPublic(draft: PortfolioData): PublicPortfolioData {
  const sortPub = <T extends { published: boolean; order: number }>(items: T[]) =>
    items.filter((i) => i.published).sort((a, b) => a.order - b.order);
  return {
    schemaVersion: draft.schemaVersion,
    updatedAt: draft.updatedAt,
    profile: draft.profile,
    education: sortPub(draft.education),
    skills: sortPub(draft.skills),
    projects: sortPub(draft.projects),
    achievements: sortPub(draft.achievements),
    certificates: sortPub(draft.certificates),
    experience: sortPub(draft.experience),
    learning: sortPub(draft.learning),
    goals: sortPub(draft.goals),
    socialLinks: sortPub(draft.socialLinks).filter((s) => Boolean(s.url && s.url.trim().length > 0)),
    blogPosts: sortPub(draft.blogPosts),
    feedback: draft.feedback
      .filter((f) => f.status === 'approved')
      .map(({ email: _omit, ...rest }) => rest),
    settings: {
      ...draft.settings,
      customSections: sortPub(draft.settings.customSections || []),
    },
  };
}

export default function App() {
  const [publicData, setPublicData] = useState<PublicPortfolioData | null>(null);
  const [adminData, setAdminData] = useState<PortfolioData | null>(null);
  const [previewDraft, setPreviewDraft] = useState<PortfolioData | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Admin auth token held strictly in memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'public' | 'admin' | 'preview'>('public');

  const [userThemeOverride, setUserThemeOverride] = useState<ThemeMode | null>(() => {
    try {
      const saved = localStorage.getItem(USER_THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore storage unavailability
    }
    return null;
  });

  const [userBgOverride, setUserBgOverride] = useState<BackgroundStyle | null>(() => {
    try {
      const saved = localStorage.getItem(USER_BG_STORAGE_KEY);
      if (saved) return saved as BackgroundStyle;
    } catch {
      // ignore
    }
    return null;
  });

  const [isDark, setIsDark] = useState(false);

  const fetchPublicPortfolio = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/portfolio');
      if (!res.ok) throw new Error('Unable to load portfolio data.');
      const payload = (await res.json()) as PublicPortfolioData;
      setPublicData(payload);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load portfolio.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicPortfolio();
  }, [fetchPublicPortfolio]);

  const activePublicViewData =
    viewMode === 'preview' && previewDraft ? projectDraftToPublic(previewDraft) : publicData;

  const activeSettings =
    viewMode === 'admin' && adminData
      ? adminData.settings
      : activePublicViewData?.settings;

  useEffect(() => {
    if (!activeSettings) return;
    setIsDark(applySiteTheme(activeSettings, userThemeOverride));

    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => {
        setIsDark(applySiteTheme(activeSettings, userThemeOverride));
      };
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
  }, [activeSettings, userThemeOverride]);

  useEffect(() => {
    if (activePublicViewData?.profile?.fullName) {
      document.title = `${activePublicViewData.profile.fullName} — Portfolio & Digital Identity`;
    }
  }, [activePublicViewData?.profile?.fullName]);

  const handleChangeUserTheme = (mode: ThemeMode) => {
    setUserThemeOverride(mode);
    try {
      localStorage.setItem(USER_THEME_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const handleChangeUserBg = (style: BackgroundStyle) => {
    setUserBgOverride(style);
    try {
      localStorage.setItem(USER_BG_STORAGE_KEY, style);
    } catch {
      // ignore
    }
  };

  const openAdminWorkspace = async (tokenToUse?: string) => {
    const activeToken = tokenToUse || adminToken;
    if (!activeToken) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch('/api/admin/portfolio', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAuthModalOpen(true);
        return;
      }
      if (!res.ok) throw new Error('Unable to open Admin Studio.');
      const full = (await res.json()) as PortfolioData;
      setAdminData(full);
      setViewMode('admin');
    } catch {
      setAuthModalOpen(true);
    }
  };

  if (loading && !activePublicViewData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f9fc] dark:bg-[#060b16] px-6">
        <div className="glass-panel p-8 max-w-md w-full text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 mx-auto animate-pulse" />
          <p className="font-display text-base font-semibold text-slate-800 dark:text-slate-100">
            Loading Portfolio
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Preparing 3D workspace and profile records...
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !activePublicViewData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f9fc] dark:bg-[#060b16] px-6">
        <div className="glass-panel p-8 max-w-md w-full text-center space-y-4">
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Unable to Load Portfolio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{loadError}</p>
          <button
            type="button"
            onClick={fetchPublicPortfolio}
            className="px-5 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (viewMode === 'admin' && adminData && adminToken) {
    return (
      <AdminDashboard
        initialData={adminData}
        token={adminToken}
        onCloseToSite={() => {
          setPreviewDraft(null);
          setViewMode('public');
        }}
        onStartLivePreview={(draft) => {
          setPreviewDraft(draft);
          setAdminData(draft);
          setViewMode('preview');
        }}
        onPublished={(saved) => {
          setAdminData(saved);
          setPublicData(projectDraftToPublic(saved));
          setPreviewDraft(null);
        }}
        onLogout={() => {
          setAdminToken(null);
          setAdminData(null);
          setPreviewDraft(null);
          setViewMode('public');
        }}
      />
    );
  }

  const accentHex = getAccentHex(activePublicViewData.settings, isDark);
  const bgStyle =
    viewMode === 'preview'
      ? activePublicViewData.settings.backgroundStyle
      : userBgOverride || activePublicViewData.settings.backgroundStyle;

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      <LiveBackground
        style={bgStyle}
        isDark={isDark}
        accentHex={accentHex}
        motionSpeed={
          activePublicViewData.settings.bgMotionSpeed ||
          (activePublicViewData.settings.animationIntensity === 'minimal'
            ? 'still'
            : activePublicViewData.settings.animationIntensity === 'subtle'
              ? 'calm'
              : 'balanced')
        }
        density={activePublicViewData.settings.bgDensity || 'medium'}
        interactive={activePublicViewData.settings.bgInteractive ?? true}
      />

      {viewMode === 'preview' && (
        <div className="sticky top-0 z-50 bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium">Live Preview Mode — Inspecting unpublished changes</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('admin')}
              className="px-3.5 py-1.5 rounded-lg bg-white text-slate-900 font-semibold"
            >
              Return to Admin Studio
            </button>
          </div>
        </div>
      )}

      <Navbar
        brandName={activePublicViewData.profile.fullName}
        navLayout={activePublicViewData.settings.navLayout}
        isAdminAuthenticated={Boolean(adminToken)}
        onOpenAdmin={() => openAdminWorkspace()}
      />

      <PortfolioView
        data={activePublicViewData}
        isDark={isDark}
        accentHex={accentHex}
        userThemeOverride={userThemeOverride}
        onChangeUserTheme={handleChangeUserTheme}
        activeBgStyle={bgStyle}
        onChangeUserBg={handleChangeUserBg}
        isPreviewMode={viewMode === 'preview'}
        onOpenAdmin={() => openAdminWorkspace()}
      />

      <AdminAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(newToken) => {
          setAdminToken(newToken);
          setAuthModalOpen(false);
          openAdminWorkspace(newToken);
        }}
      />
    </div>
  );
}
