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
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E2E8F0] shadow-[0_1px_4px_rgba(0,0,0,0.04)] no-print">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <span className="w-8 h-8 rounded-full bg-[#166534] text-[#FFFFFF] flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shadow-xs">
            <Compass className="w-4 h-4" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-[#0F172A]">
            AI-TravelMate
          </span>
        </button>

        {/* Center Editorial Links */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
          {CENTER_LINKS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`relative py-5 text-sm transition-colors ${
                  isActive
                    ? 'text-[#166534] font-bold'
                    : 'text-[#475569] font-medium hover:text-[#0F172A]'
                }`}
              >
                {getTabLabel(item.id)}
                {isActive && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#166534] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden lg:flex items-center gap-2">
          <button
            type="button"
            onClick={() => (onOpenSavedTrips ? onOpenSavedTrips() : navigate('itinerary'))}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium text-[#1E293B] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#CBD5E1] transition-colors"
          >
            <Bookmark className="w-4 h-4 text-[#166534]" />
            <span>{t('savedTrips', 'Saved Trips')}</span>
            {savedTripsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EA580C] text-[#FFFFFF] leading-none">
                {savedTripsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('budget')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'budget'
                ? 'bg-[#166534] text-[#FFFFFF] shadow-xs'
                : 'border border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] hover:border-[#166534] hover:bg-[#F8FAFC]'
            }`}
          >
            <Users className="w-4 h-4 text-[#166534]" />
            <span>{t('groupAndSplit', 'Group & Split')}</span>
          </button>

          {/* More Utilities Menu */}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                activeTab === 'vault'
                  ? 'bg-[#166534]/10 text-[#166534] border border-[#166534]/30'
                  : 'bg-[#F1F5F9] border border-[#CBD5E1] text-[#334155] hover:text-[#0F172A] hover:bg-[#E2E8F0]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
              <span>{t('more', 'More')}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-xl py-2 z-50">
                <button
                  type="button"
                  onClick={() => navigate('vault')}
                  className="w-full px-4 py-2.5 text-left text-sm text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-3 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#166534]" />
                  <div>
                    <div className="font-semibold text-xs text-[#0F172A]">{t('travelVault', 'Travel Vault')}</div>
                    <div className="text-[11px] text-[#475569]">Documents & reminders</div>
                  </div>
                </button>

                {onOpenPacking && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onOpenPacking();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-3 transition-colors"
                  >
                    <Briefcase className="w-4 h-4 text-[#166534]" />
                    <div>
                      <div className="font-semibold text-xs text-[#0F172A]">{t('packingList', 'Packing Checklist')}</div>
                      <div className="text-[11px] text-[#475569]">Weather-aware essentials</div>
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
                    className="w-full px-4 py-2.5 text-left text-sm text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-3 transition-colors"
                  >
                    <FileDown className="w-4 h-4 text-[#EA580C]" />
                    <div>
                      <div className="font-semibold text-xs text-[#0F172A]">{t('exportPdf', 'Export Trip PDF')}</div>
                      <div className="text-[11px] text-[#475569]">Printable offline itinerary</div>
                    </div>
                  </button>
                )}

                <div className="my-2 border-t border-[#E2E8F0]" />

                <div className="px-4 py-2 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#475569]">
                    <Coins className="w-3.5 h-3.5" /> {t('currency', 'Currency')}
                  </span>
                  <select
                    aria-label="Select currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#166534]"
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="px-4 py-2 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#475569]">
                    <Globe className="w-3.5 h-3.5" /> {t('language', 'Language')}
                  </span>
                  <select
                    aria-label="Select language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                    className="text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#166534]"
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
                    <div className="my-2 border-t border-[#E2E8F0]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onOpenDiagnostics();
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2.5"
                    >
                      <Activity className="w-3.5 h-3.5" />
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
                className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full text-xs font-semibold bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#166534] text-[#0F172A] transition-all shadow-xs"
              >
                {currentUser.preferences?.avatarUrl ? (
                  <img
                    src={currentUser.preferences.avatarUrl}
                    alt={currentUser.name}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#166534] text-[#FFFFFF] flex items-center justify-center font-bold text-[10px]">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[110px] truncate">{currentUser.name.split(' ')[0]}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#475569] transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-[#E2E8F0]">
                    <div className="font-semibold text-xs text-[#0F172A] truncate">{currentUser.name}</div>
                    <div className="text-[11px] text-[#475569] truncate">{currentUser.email}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('vault');
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#166534]" />
                    <span>{t('travelVault', 'Travel Vault & Documents')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      if (onOpenSavedTrips) onOpenSavedTrips();
                      else navigate('itinerary');
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-[#0F172A] hover:bg-[#F8FAFC] flex items-center gap-2.5"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-[#166534]" />
                    <span>{t('mySavedTrips', 'My Saved Trips')} ({savedTripsCount})</span>
                  </button>

                  <div className="my-1 border-t border-[#E2E8F0]" />

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      if (onLogout) onLogout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#EA580C] hover:bg-[#EA580C]/10 flex items-center gap-2.5"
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#166534] hover:bg-[#14532D] text-[#FFFFFF] shadow-sm hover:shadow transition-all ml-1"
            >
              <User className="w-3.5 h-3.5" />
              <span>{t('signUpLogIn', 'Sign Up / Log In')}</span>
            </button>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2 rounded-full text-[#0F172A] hover:bg-[#F1F5F9]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] bg-[#FFFFFF] px-5 py-4 space-y-1">
          {CENTER_LINKS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive ? 'bg-[#166534] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                {getTabLabel(item.id)}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate('budget')}
            className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'budget' ? 'bg-[#166534] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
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
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
          >
            {t('savedTrips', 'Saved Trips')} ({savedTripsCount})
          </button>
          <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate('vault')}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-white border border-slate-300 shadow-xs hover:border-[#166534]"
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
                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-white border border-slate-300 shadow-xs hover:border-[#166534]"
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
                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-300 shadow-xs hover:border-slate-400"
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
                className="px-3 py-2 rounded-xl text-xs font-semibold text-[#166534] bg-white border border-slate-300 shadow-xs hover:border-[#166534]"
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
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-full bg-[#166534] text-white flex items-center justify-center font-bold text-xs shadow-xs">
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
                  className="px-2.5 py-1.5 text-orange-600 hover:bg-orange-50 rounded-lg text-xs flex items-center gap-1 font-semibold transition-colors"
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
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#166534] hover:bg-[#14532D] text-white flex items-center justify-center gap-2 shadow-xs transition-colors"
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
