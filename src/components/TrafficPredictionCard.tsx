import React, { useState } from 'react';
import { TrafficPredictionResult } from '../types/travel';
import { Activity, Clock, ChevronDown, ChevronUp } from 'lucide-react';

interface TrafficPredictionCardProps {
  prediction: TrafficPredictionResult | null;
  isLoading: boolean;
  onDepartureTimeChange?: (time: string) => void;
}

export const TrafficPredictionCard: React.FC<TrafficPredictionCardProps> = ({
  prediction,
  isLoading,
  onDepartureTimeChange,
}) => {
  const [showMetrics, setShowMetrics] = useState(false);

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-2 text-xs text-slate-500">
        <Activity className="w-4 h-4 animate-spin text-[#4F46E5]" />
        <span>Estimating corridor travel conditions...</span>
      </div>
    );
  }

  if (!prediction) return null;

  const isHeavy = prediction.congestionLevel === 'Heavy' || prediction.congestionLevel === 'Severe';

  return (
    <section className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-800">
            Corridor Traffic Forecast
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
            {prediction.roadName}
          </h3>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {onDepartureTimeChange && (
            <label className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="time"
                value={prediction.departureTime}
                onChange={(e) => onDepartureTimeChange(e.target.value)}
                className="bg-slate-50 text-slate-900 font-semibold px-2 py-0.5 rounded-lg border border-slate-300 focus:outline-none focus:border-[#4F46E5]"
              />
            </label>
          )}
          <span className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${isHeavy ? 'bg-orange-50 text-orange-700 border border-orange-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'}`}>
            {prediction.congestionLevel} traffic
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm py-2">
        <div>
          <span className="block text-xs text-slate-500 font-medium">Expected speed</span>
          <span className="font-bold text-slate-900">{Math.round(prediction.predictedSpeedKmh)} km/h</span>
        </div>
        <div>
          <span className="block text-xs text-slate-500 font-medium">Free-flow</span>
          <span className="font-bold text-slate-900">{Math.round(prediction.freeFlowSpeedKmh)} km/h</span>
        </div>
        <div>
          <span className="block text-xs text-slate-500 font-medium">Model confidence</span>
          <span className="font-bold text-slate-900">{Math.round(prediction.confidenceScore)}%</span>
        </div>
      </div>

      {prediction.hourlyTrends.length > 0 && (
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pt-1">
          {prediction.hourlyTrends.slice(0, 8).map((slot) => (
            <div key={slot.hour} className="min-w-[70px] py-1.5 border-b border-slate-200 text-xs">
              <span className="block text-slate-500">{slot.hour}</span>
              <span className="font-bold text-slate-900">{slot.speedKmh} km/h</span>
            </div>
          ))}
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={() => setShowMetrics((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-medium"
        >
          <span>{showMetrics ? 'Hide model notes' : 'View forecast details'}</span>
          {showMetrics ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showMetrics && (
          <p className="mt-2 text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
            {prediction.modelVersion} · MAE {prediction.evaluationMetrics.maeMinutes.toFixed(1)} min vs baseline{' '}
            {prediction.evaluationMetrics.baselineMaeMinutes.toFixed(1)} min. {prediction.disclaimer}
          </p>
        )}
      </div>
    </section>
  );
};

export default TrafficPredictionCard;
