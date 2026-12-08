import React, { useState } from 'react';
import {
  TrafficPredictionResult,
  RouteCalculationResult,
  RouteOptimizationFlag,
  AlternativeRouteOption,
  TrafficAlertFlag,
} from '../types/travel';
import {
  Activity,
  Clock,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Route,
  Zap,
  ShieldCheck,
  Navigation,
  Sparkles,
  CheckCircle2,
  Flag,
} from 'lucide-react';

interface TrafficPredictionCardProps {
  prediction: TrafficPredictionResult | null;
  isLoading: boolean;
  onDepartureTimeChange?: (time: string) => void;
  activeRoute?: RouteCalculationResult | null;
  optimizationFlags?: RouteOptimizationFlag[];
  onToggleOptimizationFlag?: (flag: RouteOptimizationFlag) => void;
  onSelectAlternativeRoute?: (routeOption: AlternativeRouteOption) => void;
}

const OPTIMIZATION_FLAG_OPTIONS: Array<{
  id: RouteOptimizationFlag;
  label: string;
  hint: string;
}> = [
  { id: 'avoid_heavy_traffic', label: 'Avoid Heavy Traffic', hint: 'Deprioritize congested arterials' },
  { id: 'auto_reroute', label: 'Auto-Reroute', hint: 'Automatically switch to bypass when traffic is heavy' },
  { id: 'scenic_bypass', label: 'Outer Bypass', hint: 'Prefer ring-road & outer bypasses' },
  { id: 'eco_shortest', label: 'Shortest Distance', hint: 'Minimize total km & fuel' },
  { id: 'avoid_tolls', label: 'Avoid Tolls', hint: 'Use toll-free local connectors' },
];

function getFlagBadgeClasses(severity: TrafficAlertFlag['severity']): string {
  switch (severity) {
    case 'critical':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'warning':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'optimized':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'info':
    default:
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }
}

export const TrafficPredictionCard: React.FC<TrafficPredictionCardProps> = ({
  prediction,
  isLoading,
  onDepartureTimeChange,
  activeRoute,
  optimizationFlags = ['avoid_heavy_traffic', 'auto_reroute'],
  onToggleOptimizationFlag,
  onSelectAlternativeRoute,
}) => {
  const [showMetrics, setShowMetrics] = useState(false);

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-2 text-xs text-slate-500">
        <Activity className="w-4 h-4 animate-spin text-indigo-600" />
        <span>Analyzing corridor traffic &amp; route optimization flags...</span>
      </div>
    );
  }

  if (!prediction) return null;

  const isHeavy = prediction.congestionLevel === 'Heavy' || prediction.congestionLevel === 'Severe';
  const combinedFlags: TrafficAlertFlag[] = [
    ...(activeRoute?.trafficFlags || []),
    ...(prediction.optimizationFlags || []).filter(
      (pf) => !(activeRoute?.trafficFlags || []).some((af) => af.id === pf.id)
    ),
  ];
  const alternativeRoutes = activeRoute?.alternativeRoutes || [];
  const bypassOption = alternativeRoutes.find((r) => r.id === 'traffic-bypass');
  const isOnBypass = activeRoute?.activeRouteVariantId === 'traffic-bypass';

  return (
    <section className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600 flex items-center gap-1.5">
            <Flag className="w-3.5 h-3.5" />
            <span>Traffic Analysis &amp; Route Optimization</span>
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
            {prediction.roadName}
          </h3>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          {onDepartureTimeChange && (
            <label className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              <input
                type="time"
                value={prediction.departureTime}
                onChange={(e) => onDepartureTimeChange(e.target.value)}
                className="bg-slate-50 text-slate-900 font-semibold px-2.5 py-1 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </label>
          )}
          <span
            className={`font-bold px-3 py-1 rounded-full text-xs border ${
              isHeavy
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : prediction.congestionLevel === 'Moderate'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {prediction.congestionLevel} traffic
          </span>
        </div>
      </div>

      {/* Live Status Tags / Flags */}
      {combinedFlags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {combinedFlags.map((flag) => (
            <span
              key={flag.id}
              title={flag.description}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${getFlagBadgeClasses(flag.severity)}`}
            >
              {flag.severity === 'critical' && <AlertTriangle className="w-3 h-3" />}
              {flag.severity === 'optimized' && <CheckCircle2 className="w-3 h-3" />}
              {flag.severity === 'warning' && <Zap className="w-3 h-3" />}
              {flag.severity === 'info' && <Flag className="w-3 h-3" />}
              <span>{flag.label}</span>
            </span>
          ))}
        </div>
      )}

      {/* Heavy Traffic Dynamic Reroute Alert Banner */}
      {(isHeavy || activeRoute?.autoRerouted) && (
        <div
          className={`rounded-2xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            activeRoute?.autoRerouted || isOnBypass
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
              : 'bg-rose-50/80 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs">
            {activeRoute?.autoRerouted || isOnBypass ? (
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-bold">
                {activeRoute?.autoRerouted
                  ? 'Heavy Traffic Auto-Reroute Active'
                  : isOnBypass
                    ? 'Traffic Bypass Route Selected'
                    : 'Heavy Congestion Detected on Primary Corridor'}
              </p>
              <p className="opacity-85 leading-relaxed">
                {activeRoute?.rerouteSummary ||
                  prediction.recommendedAction ||
                  'Switch to the Outer Ring Traffic Bypass to avoid stop-and-go congestion.'}
              </p>
            </div>
          </div>

          {onSelectAlternativeRoute && bypassOption && !isOnBypass && (
            <button
              type="button"
              onClick={() => onSelectAlternativeRoute(bypassOption)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Route className="w-3.5 h-3.5" />
              <span>
                {bypassOption.timeSavedMin > 0
                  ? `Reroute & Save ${bypassOption.timeSavedMin}m`
                  : 'Switch to Bypass'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Interactive Route Optimization Flag Toggles */}
      {onToggleOptimizationFlag && (
        <div className="space-y-2 pt-1">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Route Optimization Flags (Click to toggle live)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {OPTIMIZATION_FLAG_OPTIONS.map((opt) => {
              const active = optimizationFlags.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.hint}
                  onClick={() => onToggleOptimizationFlag(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50/40'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      active ? 'bg-amber-300' : 'bg-slate-300'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clickable Alternative Routes Comparison (Live Map Route Switching) */}
      {alternativeRoutes.length > 0 && onSelectAlternativeRoute && (
        <div className="space-y-2 pt-1">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Available Route Corridors (Click to switch on map)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {alternativeRoutes.map((option) => {
              const isSelected = activeRoute?.activeRouteVariantId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSelectAlternativeRoute(option)}
                  className={`text-left p-3 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'bg-indigo-50/80 border-indigo-500 ring-1 ring-indigo-500/30 shadow-xs'
                      : 'bg-slate-50/70 border-slate-200 hover:border-indigo-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        option.timeSavedMin > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-200/80 text-slate-700'
                      }`}
                    >
                      {option.tag}
                    </span>
                    {isSelected && <Navigation className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate">{option.name}</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-800">{option.durationMin} min</span>
                    <span>{option.distanceKm} km</span>
                    <span
                      className={`font-semibold ${
                        option.congestionLevel === 'Heavy' || option.congestionLevel === 'Severe'
                          ? 'text-rose-600'
                          : option.congestionLevel === 'Moderate'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {option.congestionLevel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Speed & Model Metrics Strip */}
      <div className="grid grid-cols-3 gap-4 text-sm py-2 border-t border-slate-100">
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
          <span className="font-bold text-indigo-700">{Math.round(prediction.confidenceScore)}%</span>
        </div>
      </div>

      {/* Off-Peak Smart Departure Advisor */}
      {prediction.bestDepartureSlot && prediction.bestDepartureSlot.minutesSaved > 0 && onDepartureTimeChange && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70 text-xs">
          <div className="flex items-center gap-2 text-indigo-950">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>
              Best off-peak window: <strong>{prediction.bestDepartureSlot.hour}</strong> ({prediction.bestDepartureSlot.congestionLevel} traffic · save ~<strong>{prediction.bestDepartureSlot.minutesSaved} min</strong>)
            </span>
          </div>
          <button
            type="button"
            onClick={() => onDepartureTimeChange(prediction.bestDepartureSlot!.time24)}
            className="px-3 py-1 rounded-full bg-white hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 font-bold text-[11px] transition-colors cursor-pointer shrink-0"
          >
            Use {prediction.bestDepartureSlot.hour}
          </button>
        </div>
      )}

      {/* Hourly Speed Trend Strip */}
      {prediction.hourlyTrends.length > 0 && (
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-1">
          {prediction.hourlyTrends.slice(0, 9).map((slot) => {
            const slotHeavy = slot.congestionLevel === 'Heavy' || slot.congestionLevel === 'Severe';
            return (
              <div
                key={slot.hour}
                className={`min-w-[74px] px-2.5 py-1.5 rounded-xl border text-xs ${
                  slotHeavy
                    ? 'bg-rose-50/60 border-rose-200/80'
                    : 'bg-slate-50/80 border-slate-200/80'
                }`}
              >
                <span className="block text-[10px] text-slate-500 font-medium">{slot.hour}</span>
                <span className={`font-bold ${slotHeavy ? 'text-rose-700' : 'text-slate-900'}`}>
                  {slot.speedKmh} km/h
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Expandable Model Details */}
      <div>
        <button
          type="button"
          onClick={() => setShowMetrics((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-700 font-semibold transition-colors"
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
