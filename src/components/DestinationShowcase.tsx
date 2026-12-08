import React, { useState, useRef } from 'react';
import { WorldRegion, ALL_REGIONS } from '../data/destinations';
import { Heart, Search, ArrowRight, Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { scopedStorageKey } from '../utils/userSession';

export interface DestinationShowcaseProps {
  onSelectRegion: (region: WorldRegion) => void;
  onSearchCustomCity: (query: string) => void;
  isSearching: boolean;
}

export const REGION_COVER_IMAGES: Record<string, string> = {
  goa: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80',
  hyderabad: 'https://images.unsplash.com/photo-1609137144822-0d33e536136e?auto=format&fit=crop&w=1000&q=80',
  mumbai: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1000&q=80',
  jaipur: 'https://images.unsplash.com/photo-1603228254119-e6a4d095dc59?auto=format&fit=crop&w=1000&q=80',
  delhi: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1000&q=80',
  agra: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1000&q=80',
  varanasi: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80',
  visakhapatnam: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
  bengaluru: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1000&q=80',
  paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1000&q=80',
  tokyo: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1000&q=80',
  dubai: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1000&q=80',
  rome: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1000&q=80',
  london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1000&q=80',
  'new-york': 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1000&q=80',
  singapore: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1000&q=80',
  sydney: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1000&q=80',
  vijayawada: '/images/travelmate_kanakadurga_temple_1793036233893.jpg',
};

type ShowcaseFilterType =
  | 'all'
  | 'india'
  | 'international'
  | 'beach'
  | 'mountains'
  | 'culture'
  | 'city'
  | 'food'
  | 'favorites';

const CATEGORY_TABS: Array<{ id: ShowcaseFilterType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'india', label: 'India' },
  { id: 'international', label: 'International' },
  { id: 'beach', label: 'Coast & Beaches' },
  { id: 'mountains', label: 'Mountains & Hills' },
  { id: 'culture', label: 'Heritage & Culture' },
  { id: 'city', label: 'Cities' },
  { id: 'food', label: 'Culinary' },
  { id: 'favorites', label: 'Saved' },
];

function getRegionCategories(region: WorldRegion): ShowcaseFilterType[] {
  const cats: ShowcaseFilterType[] = ['all'];
  if (region.isInternational) cats.push('international');
  else cats.push('india');

  const text = `${region.id} ${region.name} ${region.tagline}`.toLowerCase();
  if (text.includes('beach') || text.includes('coast') || text.includes('island') || region.id === 'goa' || region.id === 'visakhapatnam' || region.id === 'sydney') {
    cats.push('beach');
  }
  if (text.includes('hill') || text.includes('valley') || text.includes('araku') || text.includes('park')) {
    cats.push('mountains');
  }
  if (text.includes('temple') || text.includes('heritage') || text.includes('royal') || text.includes('history') || text.includes('culture') || ['jaipur', 'agra', 'varanasi', 'rome', 'paris', 'vijayawada'].includes(region.id)) {
    cats.push('culture');
  }
  if (text.includes('food') || text.includes('cuisine') || text.includes('culinary') || ['hyderabad', 'tokyo', 'paris', 'delhi', 'mumbai'].includes(region.id)) {
    cats.push('food');
  }
  if (region.isInternational || ['mumbai', 'delhi', 'bengaluru', 'hyderabad', 'dubai', 'singapore', 'new-york', 'london', 'tokyo'].includes(region.id)) {
    cats.push('city');
  }
  return cats;
}

export const DestinationShowcase: React.FC<DestinationShowcaseProps> = ({
  onSelectRegion,
  onSearchCustomCity,
  isSearching,
}) => {
  const { t } = useLanguage();
  const [filterType, setFilterType] = useState<ShowcaseFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(scopedStorageKey('travelmate_favorite_regions'));
      return saved ? JSON.parse(saved) : ['goa', 'paris', 'jaipur'];
    } catch {
      return ['goa', 'paris', 'jaipur'];
    }
  });
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const gridRef = useRef<HTMLDivElement | null>(null);

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem(scopedStorageKey('travelmate_favorite_regions'), JSON.stringify(updated));
      return updated;
    });
  };

  const filteredRegions = ALL_REGIONS.filter((region) => {
    if (filterType === 'favorites') return favorites.includes(region.id);
    if (filterType === 'all') return true;
    return getRegionCategories(region).includes(filterType);
  }).filter((region) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      region.name.toLowerCase().includes(q) ||
      (region.country || '').toLowerCase().includes(q) ||
      region.state.toLowerCase().includes(q) ||
      region.tagline.toLowerCase().includes(q)
    );
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    const exactMatch = ALL_REGIONS.find((r) => r.name.toLowerCase() === q.toLowerCase());
    if (exactMatch) {
      onSelectRegion(exactMatch);
    } else {
      onSearchCustomCity(q);
    }
  };

  return (
    <div className="space-y-10 pb-12">
      {/* Immersive Modern Travel Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 text-white shadow-xl border border-indigo-500/20">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-violet-500/25 blur-3xl" />
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-8 lg:p-10">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-indigo-200 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              <span>AI-Powered Travel Companion · Live Weather &amp; Routes</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight text-white">
              {t('discoverSomewhereWonderful', 'Discover somewhere wonderful.')}
            </h1>

            <p className="text-sm sm:text-base text-indigo-100/85 leading-relaxed max-w-lg">
              Curated iconic stops, effortless day-by-day itineraries, real-time traffic &amp; weather insights, and instant group expense rooms — all in one seamless workspace.
            </p>

            {/* Elevated Glass Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1 max-w-lg"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-indigo-200 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search any city (Goa, Paris, Tokyo...)"
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-sm text-white placeholder-indigo-200/75 focus:outline-none focus:bg-white/15 focus:border-indigo-400 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={isSearching}
                onClick={(e) => {
                  if (!searchQuery.trim()) {
                    e.preventDefault();
                    gridRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 hover:from-indigo-400 hover:to-fuchsia-400 text-white text-sm font-bold shadow-lg shadow-indigo-950/40 active:scale-[0.98] transition-all shrink-0 whitespace-nowrap cursor-pointer"
              >
                {isSearching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Discovering...</span>
                  </>
                ) : (
                  <>
                    <span>{searchQuery.trim() ? 'AI Explore' : 'Explore Places'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Trending City Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-semibold text-indigo-200/75">Trending:</span>
              {['Goa', 'Jaipur', 'Paris', 'Tokyo', 'Vijayawada'].map((city) => {
                const regionObj = ALL_REGIONS.find((r) => r.name.toLowerCase() === city.toLowerCase());
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => (regionObj ? onSelectRegion(regionObj) : onSearchCustomCity(city))}
                    className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-medium text-indigo-100 transition-colors cursor-pointer"
                  >
                    {city}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hero Visual Collage */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl aspect-[16/11] bg-slate-800 shadow-2xl ring-1 ring-white/15 group">
              <img
                src="https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1400&q=80"
                alt="Scenic European morning skyline"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-500/80 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-white mb-1">
                    Featured Circuit
                  </span>
                  <p className="font-display text-lg font-bold text-white leading-tight">
                    18+ Curated Global Destinations
                  </p>
                  <p className="text-xs text-indigo-100/80">
                    Plus instant AI discovery for any city on Earth
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Pill Category Filter Bar */}
      <section ref={gridRef} className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Explore Destinations
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Click any destination to view interactive routes, live weather, and top-rated spots.
            </p>
          </div>
          <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-3 py-1 rounded-full self-start sm:self-auto">
            {filteredRegions.length} {filteredRegions.length === 1 ? 'destination' : 'destinations'}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORY_TABS.map((tab) => {
            const active = filterType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-white text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50 border border-slate-200/90 shadow-xs'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Elevated 3-Column Destination Cards */}
        {filteredRegions.length === 0 ? (
          <div className="py-14 bg-white rounded-3xl border border-slate-200 shadow-xs text-center space-y-3 px-6">
            <p className="text-sm text-slate-600 font-medium">
              No curated destinations matched &ldquo;{searchQuery || filterType}&rdquo;.
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => onSearchCustomCity(searchQuery.trim())}
                disabled={isSearching}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
              >
                {isSearching ? 'Searching...' : `Explore "${searchQuery.trim()}" with AI`}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRegions.map((region) => {
              const cover =
                !failedImages[region.id] && REGION_COVER_IMAGES[region.id]
                  ? REGION_COVER_IMAGES[region.id]
                  : 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1000&q=80';
              const isFav = favorites.includes(region.id);

              return (
                <article
                  key={region.id}
                  onClick={() => onSelectRegion(region)}
                  className="group cursor-pointer bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-xl hover:shadow-indigo-500/10 hover:border-indigo-300 hover:-translate-y-1 transition-all duration-300 flex flex-col"
                >
                  <div className="relative overflow-hidden aspect-[16/10] bg-slate-100">
                    <img
                      src={cover}
                      alt={region.name}
                      loading="lazy"
                      onError={() => setFailedImages((prev) => ({ ...prev, [region.id]: true }))}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-70 group-hover:opacity-85 transition-opacity" />

                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-slate-800 shadow-xs">
                      {region.isInternational ? 'International' : 'India'}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => toggleFavorite(e, region.id)}
                      aria-label={isFav ? `Remove ${region.name} from favorites` : `Save ${region.name}`}
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md border border-white/60 shadow-sm flex items-center justify-center text-slate-700 hover:scale-110 transition-transform"
                    >
                      <Heart
                        className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`}
                      />
                    </button>

                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
                      <h3 className="font-display text-xl font-bold tracking-tight drop-shadow-xs truncate">
                        {region.name}
                      </h3>
                      <span className="text-[11px] font-semibold bg-black/35 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/15 shrink-0">
                        {region.country || region.state}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex items-center justify-between gap-3 flex-1 bg-white">
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {region.tagline}
                    </p>
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-50 group-hover:bg-indigo-600 text-indigo-700 group-hover:text-white text-xs font-bold shrink-0 transition-colors">
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default DestinationShowcase;
