import { useEffect, useState } from 'react';
import { weatherService } from '../services/tealink';

interface ForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  precipitationMm: number;
  precipitationProbability: number;
  weatherCode: number;
  humidity: number;
  windSpeed: number;
}

interface WeatherAlert {
  type: string;
  severity: string;
  message: string;
  date: string;
}

const WMO_ICONS: Record<number, string> = {
  0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
  45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌧️',
  61: '🌦️', 63: '🌧️', 65: '🌧️',
  71: '🌨️', 73: '🌨️', 75: '❄️',
  80: '🌦️', 81: '🌧️', 82: '⛈️',
  95: '⛈️', 96: '⛈️', 99: '⛈️',
};

function dayName(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00');
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

const ALERT_STYLES: Record<string, { bg: string; border: string; text: string }> = {
  high: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' },
  medium: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700' },
  low: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700' },
};

const ALERT_ICONS: Record<string, string> = {
  rain: '🌧️', frost: '🥶', heat: '🔥', wind: '💨',
};

export function WeatherForecast({ lat, lon }: { lat: number; lon: number }) {
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  const [advice, setAdvice] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    weatherService.forecast(lat, lon, 7)
      .then((data) => {
        setForecast(data.daily);
        setAlerts(data.alerts);
        setAdvice(data.advice);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [lat, lon]);

  if (loading) {
    return (
      <div className="rounded-xl bg-white border border-gray-200 p-6 animate-pulse">
        <div className="h-5 bg-gray-200 rounded w-40 mb-4" />
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-32 bg-gray-100 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (forecast.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert, i) => {
            const style = ALERT_STYLES[alert.severity] ?? ALERT_STYLES.low;
            return (
              <div key={i} className={`flex items-start gap-2 rounded-lg border px-4 py-3 ${style.bg} ${style.border}`}>
                <span className="text-lg shrink-0">{ALERT_ICONS[alert.type] ?? '⚠️'}</span>
                <div>
                  <p className={`text-sm font-semibold ${style.text}`}>
                    {alert.type.charAt(0).toUpperCase() + alert.type.slice(1)} Alert — {alert.severity}
                  </p>
                  <p className="text-sm text-gray-700">{alert.message}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 7-Day Forecast */}
      <div className="rounded-xl bg-white border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">7-Day Forecast</h3>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {forecast.map((day) => (
            <div key={day.date} className="text-center rounded-lg bg-gray-50 border border-gray-100 p-2.5 sm:p-3 hover:bg-gray-100 transition">
              <p className="text-[10px] font-semibold text-gray-500 uppercase">{dayName(day.date)}</p>
              <p className="text-2xl my-1">{WMO_ICONS[day.weatherCode] ?? '🌡️'}</p>
              <p className="text-sm font-bold text-gray-900">{day.tempMax}°</p>
              <p className="text-xs text-gray-500">{day.tempMin}°</p>
              <div className="mt-2 space-y-0.5">
                <p className="text-[10px] text-blue-600">💧 {day.precipitationProbability}%</p>
                <p className="text-[10px] text-gray-400">💨 {day.windSpeed}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Farm Advice */}
      {advice.length > 0 && (
        <div className="rounded-xl bg-green-50 border border-green-200 p-4">
          <h4 className="text-sm font-bold text-green-800 mb-2">🌾 Farm Advice</h4>
          <ul className="space-y-1">
            {advice.map((a, i) => (
              <li key={i} className="text-sm text-green-700">• {a}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
