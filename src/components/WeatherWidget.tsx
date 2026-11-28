import React from 'react';
import { WeatherData } from '../types/travel';
import { CloudRain, Sun, Wind, Droplets, RefreshCw, AlertTriangle } from 'lucide-react';

interface WeatherWidgetProps {
  weather: WeatherData | null;
  isLoading: boolean;
  onRefresh: () => void;
}

export const WeatherWidget: React.FC<WeatherWidgetProps> = ({
  weather,
  isLoading,
  onRefresh,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-2 text-xs text-slate-500">
        <RefreshCw className="w-4 h-4 animate-spin text-[#166534]" />
        <span>Checking live weather...</span>
      </div>
    );
  }

  if (!weather) return null;

  const hasRainRisk = weather.current.precipitationProbability > 40;

  return (
    <section className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-800">
            Live Weather · {weather.locationName.split(',')[0]}
          </p>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="font-display text-3xl font-bold text-slate-900">
              {Math.round(weather.current.temperatureC)}°C
            </span>
            <span className="text-sm font-medium text-slate-600">{weather.current.weatherDescription}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh weather"
          className="p-2 rounded-full text-slate-400 hover:text-[#166534] hover:bg-slate-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1">
          <Droplets className="w-3.5 h-3.5 text-teal-600" />
          {weather.current.relativeHumidity}% humidity
        </span>
        <span className="inline-flex items-center gap-1">
          <Wind className="w-3.5 h-3.5 text-teal-600" />
          {Math.round(weather.current.windSpeedKmh)} km/h wind
        </span>
        <span className={`inline-flex items-center gap-1 ${hasRainRisk ? 'text-orange-600 font-bold' : ''}`}>
          {hasRainRisk ? <CloudRain className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
          {weather.current.precipitationProbability}% rain chance
        </span>
      </div>

      {weather.advisories.length > 0 && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 font-medium">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
          <span>{weather.advisories[0]}</span>
        </p>
      )}

      {weather.daily.length > 0 && (
        <div className="grid grid-cols-5 gap-2 pt-3 border-t border-slate-200 text-xs">
          {weather.daily.slice(0, 5).map((day) => (
            <div key={day.date} className="space-y-0.5">
              <span className="block text-slate-500 font-medium">
                {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
              <span className="block font-bold text-slate-900">
                {Math.round(day.maxTempC)}° / {Math.round(day.minTempC)}°
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default WeatherWidget;
