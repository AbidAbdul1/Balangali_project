import React, { useState, useEffect } from 'react';
import { Destination, ScoredDestination } from '../types/travel';
import { useLanguage } from '../context/LanguageContext';
import { getDestinationImageUrl, CATEGORY_FALLBACK_IMAGES } from '../utils/destinationImages';
import { scopedStorageKey } from '../utils/userSession';
import {
  MapPin,
  Clock,
  Star,
  Plus,
  Check,
  Navigation,
  ChevronDown,
  ChevronUp,
  Heart,
} from 'lucide-react';

interface DestinationCardProps {
  destination: Destination;
  scoredData?: ScoredDestination;
  isSelected?: boolean;
  onSelect: () => void;
  onCalculateRoute: () => void;
  onAddToItinerary: () => void;
  isInItinerary?: boolean;
}

export const DestinationCard: React.FC<DestinationCardProps> = ({
  destination,
  scoredData,
  isSelected = false,
  onSelect,
  onCalculateRoute,
  onAddToItinerary,
  isInItinerary = false,
}) => {
  const { currencySymbol } = useLanguage();
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>(() => getDestinationImageUrl(destination));
  const [isFavorite, setIsFavorite] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(scopedStorageKey('travelmate_favorite_spots'));
      const ids: string[] = saved ? JSON.parse(saved) : [];
      return ids.includes(destination.id);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setImgSrc(getDestinationImageUrl(destination));
  }, [destination]);

  const toggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFavorite((prev) => {
      const next = !prev;
      try {
        const key = scopedStorageKey('travelmate_favorite_spots');
        const saved = localStorage.getItem(key);
        const ids: string[] = saved ? JSON.parse(saved) : [];
        const updated = next ? [...new Set([...ids, destination.id])] : ids.filter((id) => id !== destination.id);
        localStorage.setItem(key, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <article
      onClick={onSelect}
      className={`group cursor-pointer p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/8 transition-all duration-200 ${
        isSelected ? 'ring-2 ring-indigo-600 border-transparent bg-indigo-50/20' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        {/* Clean Editorial Thumbnail */}
        <div className="relative w-full sm:w-44 aspect-[16/10] sm:aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 shrink-0">
          <img
            src={imgSrc}
            alt={destination.name}
            loading="lazy"
            onError={() => {
              const fallback = CATEGORY_FALLBACK_IMAGES[destination.category] || CATEGORY_FALLBACK_IMAGES['All'];
              if (imgSrc !== fallback) setImgSrc(fallback);
            }}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <button
            type="button"
            onClick={toggleFavorite}
            aria-label={isFavorite ? 'Remove favorite' : 'Save spot'}
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/95 backdrop-blur-md border border-white/60 shadow-sm flex items-center justify-center transition-transform hover:scale-110"
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-2 w-full">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-[10px] font-bold text-indigo-700 uppercase tracking-wider mb-1">
                {destination.category}
              </span>
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug group-hover:text-indigo-600 transition-colors">
                {destination.name}
              </h3>
            </div>

            {scoredData && (
              <div className="text-right shrink-0 px-2.5 py-1 rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-200/70">
                <span className="text-sm font-extrabold text-indigo-700">
                  {Math.round(scoredData.scores.finalScore)}%
                </span>
                <span className="block text-[10px] font-semibold text-indigo-500">match</span>
              </div>
            )}
          </div>

          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {destination.shortDescription || destination.description}
          </p>

          {/* Subtle Metadata Line */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-0.5">
            {destination.rating > 0 && (
              <span className="inline-flex items-center gap-1 text-slate-900 font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {destination.rating.toFixed(1)}
                {destination.reviewsCount > 0 && (
                  <span className="text-slate-400 font-normal">({destination.reviewsCount.toLocaleString()})</span>
                )}
              </span>
            )}

            <span className="inline-flex items-center gap-1 text-slate-600">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {Math.round(destination.estimatedDurationMin / 60 * 10) / 10}h visit
            </span>

            <span className="font-bold text-slate-900">
              {destination.feeINR > 0 ? `${currencySymbol}${destination.feeINR}` : 'Free entry'}
            </span>

            {scoredData && (
              <span className="inline-flex items-center gap-1 text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                {scoredData.distanceFromOriginKm.toFixed(1)} km · {scoredData.weatherSuitabilityStatus}
              </span>
            )}
          </div>

          {/* Actions Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToItinerary();
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold shadow-xs transition-all cursor-pointer ${
                isInItinerary
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                  : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-indigo-500/20'
              }`}
            >
              {isInItinerary ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isInItinerary ? 'In itinerary' : 'Add to trip'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCalculateRoute();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-indigo-600" />
              <span>Route</span>
            </button>

            {scoredData && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowScoreBreakdown((prev) => !prev);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                <span>Why recommended</span>
                {showScoreBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {showScoreBreakdown && scoredData && (
            <div className="mt-2 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50/70 p-3 rounded-xl">
              <div>
                <span className="block text-slate-500 text-[11px]">Interests</span>
                <span className="font-bold text-indigo-700">{Math.round(scoredData.scores.preferenceMatch)}/100</span>
              </div>
              <div>
                <span className="block text-slate-500 text-[11px]">Budget fit</span>
                <span className="font-bold text-indigo-700">{Math.round(scoredData.scores.budgetSuitability)}/100</span>
              </div>
              <div>
                <span className="block text-slate-500 text-[11px]">Transit ease</span>
                <span className="font-bold text-indigo-700">{Math.round(scoredData.scores.travelTimeSuitability)}/100</span>
              </div>
              <div>
                <span className="block text-slate-500 text-[11px]">Weather</span>
                <span className="font-bold text-indigo-700">{Math.round(scoredData.scores.weatherSuitability)}/100</span>
              </div>
              {scoredData.explanation && (
                <p className="col-span-full text-xs text-slate-600 leading-relaxed">{scoredData.explanation}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default DestinationCard;
