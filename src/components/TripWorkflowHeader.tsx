import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Calendar,
  Clock,
  Users,
  Wallet,
  Compass,
  Navigation,
  Search,
  Sparkles,
  Trash2,
  X,
  ChevronDown,
  Map as MapIcon,
  LocateFixed,
  Bookmark,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { ALL_REGIONS, WorldRegion } from '../data/destinations';
import { Destination } from '../types/travel';
import { detectLaptopLocation } from '../utils/locationService';
import { GoogleMapsLocationModal } from './GoogleMapsLocationModal';

interface TripWorkflowHeaderProps {
  startingLocation: { name: string; latitude: number; longitude: number };
  onSelectStartingLocation: (loc: { name: string; latitude: number; longitude: number }) => void;
  selectedRegion: WorldRegion | null;
  onSelectRegion: (region: WorldRegion) => void;
  itemsInPlanCount: number;
  totalEstimatedCost: number;
  onOpenItinerary: () => void;
  onFocusStartingPointOnMap?: () => void;
  tripDurationDays?: number;
  onUpdateDurationDays?: (days: number) => void;
  customBudgetAmount?: number;
  onUpdateBudgetAmount?: (amt: number | undefined) => void;
  onClearItinerary?: () => void;
  onAutoFillPlan?: () => void;
  travelersCount?: number;
  onUpdateTravelersCount?: (count: number) => void;
  selectedDestinations?: Destination[];
  onRemoveDestination?: (dest: Destination) => void;
  onSaveTrip?: () => void;
  isSavingTrip?: boolean;
}

const QUICK_STARTING_HUBS = [
  { name: 'Vijayawada Central Junction', lat: 16.5179, lon: 80.6196 },
  { name: 'Hyderabad Secunderabad', lat: 17.4339, lon: 78.5042 },
  { name: 'Visakhapatnam Junction', lat: 17.7214, lon: 83.2926 },
  { name: 'Bengaluru Majestic', lat: 12.9778, lon: 77.5714 },
  { name: 'Chennai Central', lat: 13.0827, lon: 80.2707 },
  { name: 'New Delhi Station', lat: 28.6429, lon: 77.2191 },
  { name: 'Mumbai CSMT', lat: 18.9398, lon: 72.8355 },
  { name: 'London Central', lat: 51.5074, lon: -0.1278 },
  { name: 'Paris Central', lat: 48.8566, lon: 2.3522 },
  { name: 'Tokyo Station', lat: 35.6812, lon: 139.7671 },
];

export const TripWorkflowHeader: React.FC<TripWorkflowHeaderProps> = ({
  startingLocation,
  onSelectStartingLocation,
  selectedRegion,
  onSelectRegion,
  itemsInPlanCount,
  totalEstimatedCost,
  onOpenItinerary,
  onFocusStartingPointOnMap,
  tripDurationDays = 2,
  onUpdateDurationDays,
  customBudgetAmount,
  onUpdateBudgetAmount,
  onClearItinerary,
  onAutoFillPlan,
  travelersCount = 2,
  onUpdateTravelersCount,
  selectedDestinations = [],
  onRemoveDestination,
  onSaveTrip,
  isSavingTrip = false,
}) => {
  const { currencySymbol, t } = useLanguage();

  const [travelDate, setTravelDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });

  const [openDropdown, setOpenDropdown] = useState<'origin' | 'destination' | null>(null);
  const [originQuery, setOriginQuery] = useState('');
  const [originSuggestions, setOriginSuggestions] = useState<any[]>([]);
  const [isSearchingOrigin, setIsSearchingOrigin] = useState(false);

  const [destQuery, setDestQuery] = useState('');
  const [isSearchingDest, setIsSearchingDest] = useState(false);

  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);
  const [showDetailsStrip, setShowDetailsStrip] = useState(false);

  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = originQuery.trim();
    if (q.length < 2) {
      setOriginSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingOrigin(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.locations)) {
          setOriginSuggestions(data.locations.slice(0, 6));
        }
      } catch {
        setOriginSuggestions([]);
      } finally {
        setIsSearchingOrigin(false);
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [originQuery]);

  const handleDetectGps = async () => {
    setIsDetectingGps(true);
    try {
      const result = await detectLaptopLocation();
      onSelectStartingLocation({
        name: result.name,
        latitude: result.latitude,
        longitude: result.longitude,
      });
      setOpenDropdown(null);
    } finally {
      setIsDetectingGps(false);
    }
  };

  const handleCustomDestinationSelect = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = destQuery.trim();
    if (!q) return;

    const existing = ALL_REGIONS.find(
      (r) => r.name.toLowerCase() === q.toLowerCase() || r.id === q.toLowerCase()
    );
    if (existing) {
      onSelectRegion(existing);
      setOpenDropdown(null);
      setDestQuery('');
      return;
    }

    setIsSearchingDest(true);
    try {
      const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const geoData = await geoRes.json();
      const topGeo = geoData?.locations?.[0];
      const lat = topGeo ? Number(topGeo.latitude) : 16.5062;
      const lon = topGeo ? Number(topGeo.longitude) : 80.648;
      const resolvedName = topGeo?.name || q;
      const country = topGeo?.country || 'Worldwide';

      const customRegion: WorldRegion = {
        id: q.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: resolvedName,
        state: topGeo?.state || country,
        country,
        isInternational: country.toLowerCase() !== 'india',
        latitude: lat,
        longitude: lon,
        tagline: `Curated highlights around ${resolvedName}`,
        defaultOriginName: `${resolvedName} Central`,
        corridors: [],
        destinations: [],
      };
      onSelectRegion(customRegion);
      setOpenDropdown(null);
      setDestQuery('');
    } finally {
      setIsSearchingDest(false);
    }
  };

  const filteredRegions = destQuery.trim()
    ? ALL_REGIONS.filter(
        (r) =>
          r.name.toLowerCase().includes(destQuery.trim().toLowerCase()) ||
          (r.country || r.state).toLowerCase().includes(destQuery.trim().toLowerCase())
      )
    : ALL_REGIONS;

  const handlePrimaryPlanClick = () => {
    if (itemsInPlanCount > 0) {
      onOpenItinerary();
    } else if (onAutoFillPlan) {
      onAutoFillPlan();
    } else {
      onOpenItinerary();
    }
  };

  const shortOrigin = startingLocation.name.split(',')[0].split('(')[0].trim();

  return (
    <section ref={barRef} className="bg-transparent border-b border-slate-200/70 pb-2 no-print">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-2 space-y-3">
        {/* Quick Travel Vibe Presets (Enhances UX with 1-click trip configurations) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-indigo-500" /> Quick Vibes:
          </span>
          <button
            type="button"
            onClick={() => {
              onUpdateDurationDays?.(2);
              onUpdateTravelersCount?.(2);
              onUpdateBudgetAmount?.(15000);
            }}
            className="px-3 py-1 rounded-full bg-white hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-300 text-slate-700 font-semibold shrink-0 transition-all shadow-xs text-[11px]"
          >
            🏖️ Weekend Getaway (2d · 2p · ₹15k)
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateDurationDays?.(3);
              onUpdateTravelersCount?.(2);
              onUpdateBudgetAmount?.(25000);
            }}
            className="px-3 py-1 rounded-full bg-white hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-300 text-slate-700 font-semibold shrink-0 transition-all shadow-xs text-[11px]"
          >
            🏛️ Heritage Circuit (3d · 2p · ₹25k)
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateDurationDays?.(4);
              onUpdateTravelersCount?.(1);
              onUpdateBudgetAmount?.(12000);
            }}
            className="px-3 py-1 rounded-full bg-white hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-300 text-slate-700 font-semibold shrink-0 transition-all shadow-xs text-[11px]"
          >
            🎒 Solo Explorer (4d · 1p · ₹12k)
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateDurationDays?.(5);
              onUpdateTravelersCount?.(4);
              onUpdateBudgetAmount?.(50000);
            }}
            className="px-3 py-1 rounded-full bg-white hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-300 text-slate-700 font-semibold shrink-0 transition-all shadow-xs text-[11px]"
          >
            👨‍👩‍👧 Family Vacation (5d · 4p · ₹50k)
          </button>
        </div>

        {/* Floating Luxury Search Capsule */}
        <div className="relative bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.05)] hover:shadow-[0_12px_40px_rgba(79,70,229,0.08)] transition-all">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.35fr_1.35fr_0.95fr_0.7fr_0.75fr_0.9fr_auto] divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {/* 1. Starting Point */}
            <div className="relative px-4 py-3">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'origin' ? null : 'origin'))}
                className="w-full text-left focus:outline-none group"
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                  {t('whereStarting', 'Where are you starting?')}
                </span>
                <span className="flex items-center justify-between gap-2 text-sm font-bold text-slate-900 truncate">
                  <span className="inline-flex items-center gap-2 truncate">
                    <span className="w-6 h-6 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                      <Navigation className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{shortOrigin}</span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </span>
              </button>

              {openDropdown === 'origin' && (
                <div className="absolute left-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-50 space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={originQuery}
                      onChange={(e) => setOriginQuery(e.target.value)}
                      placeholder="Search starting city or station..."
                      className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600"
                      autoFocus
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDetectGps}
                      disabled={isDetectingGps}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-200/60 text-xs font-semibold text-indigo-700 transition-colors"
                    >
                      <LocateFixed className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-spin' : ''}`} />
                      <span>{isDetectingGps ? 'Detecting...' : 'Current GPS'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        setIsMapPickerOpen(true);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <MapIcon className="w-3.5 h-3.5 text-rose-500" />
                      <span>Pick on map</span>
                    </button>
                  </div>

                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                    {isSearchingOrigin && (
                      <p className="py-2 text-xs text-slate-500">Searching places...</p>
                    )}
                    {originSuggestions.length > 0
                      ? originSuggestions.map((loc, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              onSelectStartingLocation({
                                name: loc.name,
                                latitude: Number(loc.latitude),
                                longitude: Number(loc.longitude),
                              });
                              setOpenDropdown(null);
                              setOriginQuery('');
                            }}
                            className="w-full text-left py-2 px-1.5 hover:bg-indigo-50/50 rounded-lg text-xs text-slate-900 font-medium"
                          >
                            {loc.name}
                          </button>
                        ))
                      : QUICK_STARTING_HUBS.map((hub) => (
                          <button
                            key={hub.name}
                            type="button"
                            onClick={() => {
                              onSelectStartingLocation({
                                name: hub.name,
                                latitude: hub.lat,
                                longitude: hub.lon,
                              });
                              setOpenDropdown(null);
                            }}
                            className="w-full text-left py-2 px-1.5 hover:bg-indigo-50/50 rounded-lg text-xs text-slate-900 flex items-center justify-between"
                          >
                            <span className="font-semibold text-slate-800">{hub.name}</span>
                            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">Hub</span>
                          </button>
                        ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Destination */}
            <div className="relative px-4 py-3">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'destination' ? null : 'destination'))}
                className="w-full text-left focus:outline-none"
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                  {t('whereGoing', 'Where do you want to go?')}
                </span>
                <span className="flex items-center justify-between gap-2 text-sm font-bold text-slate-900 truncate">
                  <span className="inline-flex items-center gap-2 truncate">
                    <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <MapPin className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">
                      {selectedRegion ? selectedRegion.name : t('discoverSomewhereWonderful', 'Choose destination')}
                    </span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </span>
              </button>

              {openDropdown === 'destination' && (
                <div className="absolute left-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-50 space-y-2.5">
                  <form onSubmit={handleCustomDestinationSelect} className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={destQuery}
                        onChange={(e) => setDestQuery(e.target.value)}
                        placeholder="Type any city or region..."
                        className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600"
                        autoFocus
                      />
                    </div>
                    {destQuery.trim() && (
                      <button
                        type="submit"
                        disabled={isSearchingDest}
                        className="px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold shrink-0 shadow-xs"
                      >
                        {isSearchingDest ? '...' : 'Go'}
                      </button>
                    )}
                  </form>

                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {filteredRegions.map((region) => (
                      <button
                        key={region.id}
                        type="button"
                        onClick={() => {
                          onSelectRegion(region);
                          setOpenDropdown(null);
                          setDestQuery('');
                        }}
                        className="w-full text-left py-2 px-1.5 hover:bg-indigo-50/50 rounded-lg flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="text-xs font-bold text-slate-900">{region.name}</span>
                        <span className="text-[11px] text-slate-500">{region.country || region.state}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Travel Date */}
            <div className="px-4 py-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5" htmlFor="nj-travel-date">
                {t('whenTravelling', 'When are you travelling?')}
              </label>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                  <Calendar className="w-3.5 h-3.5" />
                </span>
                <input
                  id="nj-travel-date"
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {/* 4. Duration Days */}
            <div className="px-4 py-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5" htmlFor="nj-trip-days">
                {t('howManyDays', 'How many days?')}
              </label>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </span>
                <select
                  id="nj-trip-days"
                  value={tripDurationDays}
                  onChange={(e) => onUpdateDurationDays?.(Number(e.target.value))}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 10, 14].map((d) => (
                    <option key={d} value={d}>
                      {d} {d === 1 ? 'day' : 'days'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 5. Travellers */}
            <div className="px-4 py-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5" htmlFor="nj-travellers">
                {t('howManyTravelers', 'How many travellers?')}
              </label>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </span>
                <select
                  id="nj-travellers"
                  value={travelersCount}
                  onChange={(e) => onUpdateTravelersCount?.(Number(e.target.value))}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'traveller' : 'travellers'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 6. Budget */}
            <div className="px-4 py-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5" htmlFor="nj-budget">
                {t('whatsYourBudget', "What's your budget?")}
              </label>
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Wallet className="w-3.5 h-3.5" />
                </span>
                <span className="text-sm font-bold text-slate-500">{currencySymbol}</span>
                <input
                  id="nj-budget"
                  type="number"
                  min={0}
                  step={500}
                  placeholder="Flexible"
                  value={customBudgetAmount ?? ''}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    onUpdateBudgetAmount?.(val ? Math.max(0, Number(val)) : undefined);
                  }}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Primary CTA Button */}
            <div className="p-2 flex items-center justify-end">
              <button
                type="button"
                onClick={handlePrimaryPlanClick}
                className="w-full xl:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-bold shadow-md shadow-indigo-500/25 hover:shadow-lg hover:shadow-indigo-500/35 active:scale-[0.98] transition-all whitespace-nowrap flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>
                  {itemsInPlanCount > 0
                    ? `${t('planMyTrip', 'Plan my trip')} (${itemsInPlanCount})`
                    : t('planMyTrip', 'Plan my trip')}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Quiet Utility Footer Strip */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            {itemsInPlanCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 shadow-xs text-slate-700 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <strong className="font-bold text-indigo-600">{itemsInPlanCount}</strong>{' '}
                {itemsInPlanCount === 1 ? 'stop' : 'stops'} {t('stopsPlanned', 'planned')}
                {totalEstimatedCost > 0 && (
                  <>
                    {' '}· Est. <span className="font-bold text-slate-900">{currencySymbol}{totalEstimatedCost.toLocaleString()}</span>
                  </>
                )}
              </span>
            ) : (
              <span className="text-slate-500 text-[11px]">
                💡 Pick a destination or choose a quick vibe above to start your journey.
              </span>
            )}

            {selectedDestinations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDetailsStrip((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-xs text-indigo-600 font-semibold transition-all cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{showDetailsStrip ? 'Hide selected stops' : 'View selected stops'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {itemsInPlanCount > 0 && onSaveTrip && (
              <button
                type="button"
                onClick={onSaveTrip}
                disabled={isSavingTrip}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100/80 text-rose-600 font-bold border border-rose-200 shadow-xs transition-colors cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{isSavingTrip ? 'Saving...' : t('saveTrip', 'Save trip')}</span>
              </button>
            )}
            {onFocusStartingPointOnMap && (
              <button
                type="button"
                onClick={onFocusStartingPointOnMap}
                className="px-3 py-1 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 font-semibold shadow-xs transition-colors cursor-pointer"
              >
                {t('focusOriginOnMap', 'Focus origin on map')}
              </button>
            )}
            {onAutoFillPlan && (
              <button
                type="button"
                onClick={onAutoFillPlan}
                className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 shadow-xs transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>{t('autoFillRoute', 'Auto-fill route')}</span>
              </button>
            )}
            {itemsInPlanCount > 0 && onClearItinerary && (
              <button
                type="button"
                onClick={onClearItinerary}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-600 font-medium transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>{t('resetPlan', 'Reset')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Selected Stops */}
        {showDetailsStrip && selectedDestinations.length > 0 && (
          <div className="pt-2 flex flex-wrap items-center gap-2">
            {selectedDestinations.map((dest) => (
              <span
                key={dest.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-xs hover:border-indigo-300 transition-all"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                <span>{dest.name}</span>
                {onRemoveDestination && (
                  <button
                    type="button"
                    onClick={() => onRemoveDestination(dest)}
                    aria-label={`Remove ${dest.name}`}
                    className="text-slate-400 hover:text-rose-500 p-0.5 rounded-full hover:bg-rose-50 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
      </div>

      <GoogleMapsLocationModal
        isOpen={isMapPickerOpen}
        onClose={() => setIsMapPickerOpen(false)}
        initialLocation={startingLocation}
        onSelectLocation={(loc) => {
          onSelectStartingLocation(loc);
          setIsMapPickerOpen(false);
        }}
      />
    </section>
  );
};

export default TripWorkflowHeader;
