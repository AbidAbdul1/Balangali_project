import React, { useState, useRef, useEffect } from 'react';
import {
  Compass,
  Menu,
  X,
  Bookmark,
  Users,
  MoreHorizontal,
  ShieldCheck,
  Briefcase,
  FileDown,
  Globe,
  Coins,
  Activity,
  ChevronDown,
  User,
  LogOut,
} from 'lucide-react';
import { useLanguage, CurrencyCode } from '../context/LanguageContext';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../i18n/translations';
import { AuthUser } from '../types/travel';

export type NavTabId =
  | 'explore'
  | 'nearby'
  | 'recommendations'
  | 'itinerary'
  | 'assistant'
  | 'budget'
  | 'vault'
  | 'saved';

export type NavTab = NavTabId;

export interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  savedTripsCount?: number;
  onOpenSavedTrips?: () => void;
  onOpenPacking?: () => void;
  onOpenDiagnostics?: () => void;
  onExportPdf?: () => void;
  currentUser?: AuthUser | null;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onLogout?: () => void;
}

const CENTER_LINKS: Array<{ id: NavTabId; label: string }> = [
  { id: 'explore', label: 'Explore' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'recommendations', label: 'AI Planner' },
  { id: 'itinerary', label: 'My Trips' },
  { id: 'assistant', label: 'Travel Advisor' },
];

const CURRENCY_OPTIONS: Array<{ code: CurrencyCode; label: string }> = [
  { code: 'INR', label: 'INR (₹)' },
  { code: 'USD', label: 'USD ($)' },
  { code: 'EUR', label: 'EUR (€)' },
  { code: 'GBP', label: 'GBP (£)' },
  { code: 'JPY', label: 'JPY (¥)' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  savedTripsCount = 0,
  onOpenSavedTrips,
  onOpenPacking,
  onOpenDiagnostics,
  onExportPdf,
  currentUser,
  onOpenAuth,
  onLogout,
}) => {
  const { language, setLanguage, currency, setCurrency, t } = useLanguage();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const getTabLabel = (id: NavTabId): string => {
    switch (id) {
      case 'explore': return t('explore', 'Explore');
      case 'nearby': return t('nearby', 'Nearby');
      case 'recommendations': return t('aiPlanner', 'AI Planner');
      case 'itinerary': return t('myTrips', 'My Trips');
      case 'assistant': return t('travelAdvisor', 'Travel Advisor');
      case 'budget': return t('groupAndSplit', 'Group & Split');
      case 'vault': return t('travelVault', 'Travel Vault');
      case 'saved': return t('savedTrips', 'Saved Trips');
      default: return id;
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navigate = (tab: NavTabId) => {
    setActiveTab(tab);
    setMoreOpen(false);
    setMobileOpen(false);
    setUserMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_1px_8px_rgba(15,23,42,0.04)] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="flex items-center gap-2.5 text-left group focus:outline-none shrink-0"
        >
          <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shadow-md shadow-indigo-500/25 shrink-0">
            <Compass className="w-4 h-4" />
          </span>
          <span className="font-display text-base sm:text-[17px] font-extrabold tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors whitespace-nowrap">
            AI-TravelMate
          </span>
        </button>

        {/* Center Navigation Links — Single-Line, Zero Wrapping */}
        <nav aria-label="Primary" className="hidden xl:flex items-center gap-1 shrink-0">
          {CENTER_LINKS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/70 shadow-2xs'
                    : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80'
                }`}
              >
                {getTabLabel(item.id)}
              </button>
            );
          })}
        </nav>

        {/* Compact Center Nav for Medium-Large Laptops (1024px - 1279px) */}
        <nav aria-label="Primary compact" className="hidden lg:flex xl:hidden items-center gap-1 shrink-0">
          {CENTER_LINKS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
                    : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls — Single-Line, Zero Wrapping */}
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => (onOpenSavedTrips ? onOpenSavedTrips() : navigate('itinerary'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-indigo-300 shadow-2xs transition-all whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>{t('savedTrips', 'Saved')}</span>
            {savedTripsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-rose-500 to-pink-500 text-white leading-none">
                {savedTripsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('budget')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all shadow-2xs whitespace-nowrap shrink-0 ${
              activeTab === 'budget'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'border border-slate-200/90 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50/30'
            }`}
          >
            <Users className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'budget' ? 'text-white' : 'text-indigo-600'}`} />
            <span>{t('groupAndSplit', 'Group & Split')}</span>
          </button>

          {/* More Utilities Menu */}
          <div className="relative shrink-0" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all shadow-2xs whitespace-nowrap ${
                activeTab === 'vault'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  : 'bg-white border border-slate-200/90 text-slate-700 hover:text-indigo-600 hover:border-indigo-200 hover:bg-slate-50'
              }`}
            >
              <MoreHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>{t('more', 'More')}</span>
              <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl shadow-xl py-2 z-50">
                <button
                  type="button"
                  onClick={() => navigate('vault')}
                  className="w-full px-4 py-2.5 text-left text-sm text-slate-800 hover:bg-indigo-50/50 flex items-center gap-3 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <div>
                    <div className="font-semibold text-xs text-slate-900">{t('travelVault', 'Travel Vault')}</div>
                    <div className="text-[11px] text-slate-500">Documents & reminders</div>
                  </div>
                </button>

                {onOpenPacking && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onOpenPacking();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-800 hover:bg-indigo-50/50 flex items-center gap-3 transition-colors"
                  >
                    <Briefcase className="w-4 h-4 text-indigo-600" />
                    <div>
                      <div className="font-semibold text-xs text-slate-900">{t('packingList', 'Packing Checklist')}</div>
                      <div className="text-[11px] text-slate-500">Weather-aware essentials</div>
                    </div>
                  </button>
                )}

                {onExportPdf && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onExportPdf();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-800 hover:bg-indigo-50/50 flex items-center gap-3 transition-colors"
                  >
                    <FileDown className="w-4 h-4 text-indigo-600" />
                    <div>
                      <div className="font-semibold text-xs text-slate-900">{t('exportPdf', 'Export Trip PDF')}</div>
                      <div className="text-[11px] text-slate-500">Printable offline itinerary</div>
                    </div>
                  </button>
                )}

                <div className="my-2 border-t border-slate-100" />

                <div className="px-4 py-2 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Coins className="w-3.5 h-3.5 text-indigo-600" /> {t('currency', 'Currency')}
                  </span>
                  <select
                    aria-label="Select currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-600"
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="px-4 py-2 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Globe className="w-3.5 h-3.5 text-indigo-600" /> {t('language', 'Language')}
                  </span>
                  <select
                    aria-label="Select language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                    className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-600"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nativeName} ({l.name})
                      </option>
                    ))}
                  </select>
                </div>

                {onOpenDiagnostics && (
                  <>
                    <div className="my-2 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onOpenDiagnostics();
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50 flex items-center gap-2.5"
                    >
                      <Activity className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{t('systemDiagnostics', 'System Diagnostics')}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* User Account / Sign In */}
          {currentUser ? (
            <div className="relative ml-1" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200/80 hover:border-indigo-300 text-slate-800 transition-all shadow-xs"
              >
                {currentUser.preferences?.avatarUrl ? (
                  <img
                    src={currentUser.preferences.avatarUrl}
                    alt={currentUser.name}
                    className="w-6 h-6 rounded-full object-cover ring-2 ring-indigo-500/20"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-[10px] shadow-xs">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[110px] truncate">{currentUser.name.split(' ')[0]}</span>
                <ChevronDown className={`w-3 h-3 text-slate-500 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl shadow-xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <div className="font-semibold text-xs text-slate-900 truncate">{currentUser.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('vault');
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-slate-800 hover:bg-indigo-50/50 flex items-center gap-2.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{t('travelVault', 'Travel Vault & Documents')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      if (onOpenSavedTrips) onOpenSavedTrips();
                      else navigate('itinerary');
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-slate-800 hover:bg-indigo-50/50 flex items-center gap-2.5"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{t('mySavedTrips', 'My Saved Trips')} ({savedTripsCount})</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      if (onLogout) onLogout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('signOut', 'Sign Out')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth && onOpenAuth('signup')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-md shadow-indigo-500/20 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span>{t('signUpLogIn', 'Sign In')}</span>
            </button>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2 rounded-full text-slate-800 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl px-5 py-4 space-y-1 shadow-lg">
          {CENTER_LINKS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-800 hover:bg-slate-50'
                }`}
              >
                {getTabLabel(item.id)}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate('budget')}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'budget'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-800 hover:bg-slate-50'
            }`}
          >
            {t('groupAndSplit', 'Group & Budget Split')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              if (onOpenSavedTrips) onOpenSavedTrips();
              else navigate('itinerary');
            }}
            className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            {t('savedTrips', 'Saved Trips')} ({savedTripsCount})
          </button>
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate('vault')}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-indigo-500"
            >
              {t('travelVault', 'Travel Vault')}
            </button>
            {onOpenPacking && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenPacking();
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-indigo-400"
              >
                {t('packingList', 'Packing List')}
              </button>
            )}
            {onOpenDiagnostics && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenDiagnostics();
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 shadow-xs hover:border-slate-300"
              >
                {t('systemDiagnostics', 'Diagnostics')}
              </button>
            )}
            {onExportPdf && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onExportPdf();
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-indigo-600 bg-white border border-slate-200 shadow-xs hover:border-indigo-300"
              >
                {t('exportPdf', 'Export PDF')}
              </button>
            )}
          </div>

          {/* Mobile User Section */}
          <div className="pt-3 border-t border-slate-200">
            {currentUser ? (
              <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {currentUser.preferences?.avatarUrl ? (
                    <img
                      src={currentUser.preferences.avatarUrl}
                      alt={currentUser.name}
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-500/20"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      {currentUser.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-900">{currentUser.name}</div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[150px]">{currentUser.email}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    if (onLogout) onLogout();
                  }}
                  className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs flex items-center gap-1 font-semibold transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('signOut', 'Sign Out')}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  if (onOpenAuth) onOpenAuth('signup');
                }}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <User className="w-3.5 h-3.5" />
                <span>{t('signUpLogIn', 'Sign Up / Log In')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
