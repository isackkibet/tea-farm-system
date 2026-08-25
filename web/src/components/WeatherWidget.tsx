import { useEffect, useState } from 'react';
import { weatherService } from '../services/tealink';

interface WeatherToday {
  tempMax: number;
  tempMin: number;
  tempNow: number;
  humidity: number;
  precipitationMm: number;
  precipitationProbability: number;
  weatherCode: number;
  windSpeed: number;
  description: string;
  icon: string;
}

export function WeatherWidget({ lat, lon, compact = false }: { lat: number; lon: number; compact?: boolean }) {
  const [weather, setWeather] = useState<WeatherToday | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    weatherService.today(lat, lon)
      .then(setWeather)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [lat, lon]);

  if (loading) {
    return (
      <div className="animate-pulse rounded-xl bg-white border border-gray-200 p-4">
        <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
        <div className="h-8 bg-gray-200 rounded w-16 mb-2" />
        <div className="h-3 bg-gray-200 rounded w-32" />
      </div>
    );
  }

  if (!weather) return null;

  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-white border border-gray-200 px-4 py-3">
        <span className="text-3xl">{weather.icon}</span>
        <div>
          <p className="text-lg font-bold text-gray-900">{weather.tempNow}°C</p>
          <p className="text-xs text-gray-500">{weather.description}</p>
        </div>
        <div className="ml-auto text-right text-xs text-gray-500">
          <p>💧 {weather.precipitationProbability}%</p>
          <p>💨 {weather.windSpeed} km/h</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white p-6 shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-blue-100">Today's Weather</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-4xl font-bold">{weather.tempNow}°</span>
            <span className="text-blue-200">C</span>
          </div>
          <p className="mt-1 text-sm text-blue-100">{weather.description}</p>
        </div>
        <span className="text-5xl">{weather.icon}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-white/10 px-3 py-2">
          <p className="text-blue-200 text-xs">High / Low</p>
          <p className="font-semibold">{weather.tempMax}° / {weather.tempMin}°C</p>
        </div>
        <div className="rounded-lg bg-white/10 px-3 py-2">
          <p className="text-blue-200 text-xs">Humidity</p>
          <p className="font-semibold">{weather.humidity}%</p>
        </div>
        <div className="rounded-lg bg-white/10 px-3 py-2">
          <p className="text-blue-200 text-xs">Rain Chance</p>
          <p className="font-semibold">{weather.precipitationProbability}% ({weather.precipitationMm}mm)</p>
        </div>
        <div className="rounded-lg bg-white/10 px-3 py-2">
          <p className="text-blue-200 text-xs">Wind</p>
          <p className="font-semibold">{weather.windSpeed} km/h</p>
        </div>
      </div>
    </div>
  );
}
