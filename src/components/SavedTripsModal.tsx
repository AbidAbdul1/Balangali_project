import React from 'react';
import { ItineraryPlan } from '../types/travel';
import { getDestinationImageUrl, CATEGORY_FALLBACK_IMAGES } from '../utils/destinationImages';
import { Bookmark, Trash2, ArrowRight, X, MapPin, Wallet } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface SavedTripsModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedTrips: ItineraryPlan[];
  onLoadTrip: (trip: ItineraryPlan) => void;
  onDeleteTrip: (tripId: string) => void;
}

export const SavedTripsModal: React.FC<SavedTripsModalProps> = ({
  isOpen,
  onClose,
  savedTrips,
  onLoadTrip,
  onDeleteTrip,
}) => {
  const { t, currencySymbol } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        {/* Editorial Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800 block">
              {t('personalTravelArchive', 'Personal Travel Archive')}
            </span>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t('mySavedTrips', 'Saved Trips')} ({savedTrips.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-full hover:bg-white shadow-xs transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List of saved trips */}
        <div className="p-6 overflow-y-auto space-y-4 bg-slate-50/70 flex-1">
          {savedTrips.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6 space-y-2 shadow-xs">
              <Bookmark className="w-8 h-8 text-emerald-700 mx-auto" />
              <p className="font-display text-base font-bold text-slate-900">
                {t('noSavedTrips', 'No saved itineraries yet')}
              </p>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Build your multi-day itinerary in My Trips and click &ldquo;Save trip&rdquo; to access it anytime.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {savedTrips.map((trip) => {
                const rawDate = trip.updatedAt || trip.createdAt;
                const formattedDate = rawDate
                  ? new Date(rawDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recent';
                const daysCount = trip.days?.length || 0;
                const totalStops =
                  trip.totalDestinations ||
                  trip.days?.reduce((acc, d) => acc + (d.items?.length || 0), 0) ||
                  0;
                const originName = trip.startingLocation?.name
                  ? trip.startingLocation.name.split(',')[0]
                  : 'Custom Origin';
                const budget = trip.totalEstimatedBudgetINR || 0;

                const firstDest = trip.days
                  ?.flatMap((d) => d.items || [])
                  ?.map((i) => i.destination)?.[0];
                const coverImg = firstDest
                  ? getDestinationImageUrl(firstDest)
                  : CATEGORY_FALLBACK_IMAGES['All'];

                return (
                  <article
                    key={trip.id}
                    className="overflow-hidden flex flex-col justify-between bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-[#166534] hover:shadow-md transition-all"
                  >
                    <div>
                      {/* Destination Cover Image */}
                      <div className="relative h-36 w-full bg-slate-100 overflow-hidden">
                        <img
                          src={coverImg}
                          alt={trip.title}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              CATEGORY_FALLBACK_IMAGES['All'];
                          }}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute top-2.5 left-2.5 bg-white/95 text-slate-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                          {daysCount} {daysCount === 1 ? 'Day' : 'Days'} · {totalStops} Stops
                        </div>
                      </div>

                      {/* Trip Metadata */}
                      <div className="p-4 space-y-1.5">
                        <span className="text-[11px] font-medium text-slate-500 block">
                          Saved {formattedDate}
                        </span>
                        <h4 className="font-display text-base font-bold text-slate-900 truncate">
                          {trip.title}
                        </h4>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 truncate">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">Origin: {originName}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
                          <span className="text-slate-500 flex items-center gap-1">
                            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Target Budget:</span>
                          </span>
                          <span className="font-bold text-slate-900">
                            {currencySymbol}{budget.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onDeleteTrip(trip.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-full transition-colors"
                        title={t('deleteSavedTrip', 'Delete saved trip')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onLoadTrip(trip);
                          onClose();
                        }}
                        className="flex-1 py-2 px-4 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] shadow-xs rounded-full transition-colors flex items-center justify-center gap-1.5"
                      >
                        <span>{t('openTrip', 'Open trip')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SavedTripsModal;
