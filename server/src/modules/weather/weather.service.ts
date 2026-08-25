const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1';

interface OpenMeteoDailyResponse {
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    weather_code: number[];
    relative_humidity_2m_mean?: number[];
    wind_speed_10m_max?: number[];
  };
}

export interface WeatherDaily {
  date: string;
  tempMax: number;
  tempMin: number;
  precipitationMm: number;
  precipitationProbability: number;
  weatherCode: number;
  humidity: number;
  windSpeed: number;
}

export interface WeatherForecast {
  daily: WeatherDaily[];
  alerts: WeatherAlert[];
}

export interface WeatherAlert {
  type: 'rain' | 'frost' | 'heat' | 'wind';
  severity: 'low' | 'medium' | 'high';
  message: string;
  date: string;
}

export interface WeatherToday {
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

const WMO_CODES: Record<number, { desc: string; icon: string }> = {
  0: { desc: 'Clear sky', icon: '☀️' },
  1: { desc: 'Mainly clear', icon: '🌤️' },
  2: { desc: 'Partly cloudy', icon: '⛅' },
  3: { desc: 'Overcast', icon: '☁️' },
  45: { desc: 'Fog', icon: '🌫️' },
  48: { desc: 'Depositing rime fog', icon: '🌫️' },
  51: { desc: 'Light drizzle', icon: '🌦️' },
  53: { desc: 'Moderate drizzle', icon: '🌦️' },
  55: { desc: 'Dense drizzle', icon: '🌧️' },
  61: { desc: 'Slight rain', icon: '🌦️' },
  63: { desc: 'Moderate rain', icon: '🌧️' },
  65: { desc: 'Heavy rain', icon: '🌧️' },
  71: { desc: 'Slight snow', icon: '🌨️' },
  73: { desc: 'Moderate snow', icon: '🌨️' },
  75: { desc: 'Heavy snow', icon: '❄️' },
  80: { desc: 'Slight showers', icon: '🌦️' },
  81: { desc: 'Moderate showers', icon: '🌧️' },
  82: { desc: 'Violent showers', icon: '⛈️' },
  85: { desc: 'Slight snow showers', icon: '🌨️' },
  86: { desc: 'Heavy snow showers', icon: '❄️' },
  95: { desc: 'Thunderstorm', icon: '⛈️' },
  96: { desc: 'Thunderstorm with hail', icon: '⛈️' },
  99: { desc: 'Thunderstorm with heavy hail', icon: '⛈️' },
};

function wmo(code: number) {
  return WMO_CODES[code] ?? { desc: 'Unknown', icon: '🌡️' };
}

function generateAlerts(daily: WeatherDaily[]): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];

  for (const d of daily) {
    if (d.tempMin < 2) {
      alerts.push({
        type: 'frost',
        severity: d.tempMin < 0 ? 'high' : 'medium',
        message: `Frost risk on ${d.date} — min ${d.tempMin}°C. Cover sensitive crops.`,
        date: d.date,
      });
    }
    if (d.tempMax > 35) {
      alerts.push({
        type: 'heat',
        severity: d.tempMax > 40 ? 'high' : 'medium',
        message: `Heat wave on ${d.date} — max ${d.tempMax}°C. Increase irrigation.`,
        date: d.date,
      });
    }
    if (d.precipitationProbability > 70 && d.precipitationMm > 10) {
      alerts.push({
        type: 'rain',
        severity: d.precipitationMm > 30 ? 'high' : 'medium',
        message: `Heavy rain expected on ${d.date} — ${d.precipitationMm}mm. Delay spraying.`,
        date: d.date,
      });
    } else if (d.precipitationProbability > 50) {
      alerts.push({
        type: 'rain',
        severity: 'low',
        message: `Rain expected on ${d.date} — ${d.precipitationProbability}% chance, ${d.precipitationMm}mm.`,
        date: d.date,
      });
    }
    if (d.windSpeed > 40) {
      alerts.push({
        type: 'wind',
        severity: d.windSpeed > 60 ? 'high' : 'medium',
        message: `Strong winds on ${d.date} — ${d.windSpeed} km/h. Avoid spraying.`,
        date: d.date,
      });
    }
  }

  return alerts;
}

export async function getForecast(lat: number, lon: number, days = 7): Promise<WeatherForecast> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,relative_humidity_2m_mean,wind_speed_10m_max',
    timezone: 'Africa/Nairobi',
    forecast_days: days.toString(),
  });

  const res = await fetch(`${OPEN_METEO_BASE}/forecast?${params}`);
  if (!res.ok) throw new Error(`Weather API error: ${res.status}`);

  const data = await res.json() as OpenMeteoDailyResponse;
  const daily: WeatherDaily[] = data.daily.time.map((date: string, i: number) => ({
    date,
    tempMax: Math.round(data.daily.temperature_2m_max[i] * 10) / 10,
    tempMin: Math.round(data.daily.temperature_2m_min[i] * 10) / 10,
    precipitationMm: Math.round(data.daily.precipitation_sum[i] * 10) / 10,
    precipitationProbability: data.daily.precipitation_probability_max[i] ?? 0,
    weatherCode: data.daily.weather_code[i],
    humidity: data.daily.relative_humidity_2m_mean?.[i] ?? 0,
    windSpeed: Math.round((data.daily.wind_speed_10m_max?.[i] ?? 0) * 10) / 10,
  }));

  return { daily, alerts: generateAlerts(daily) };
}

export async function getToday(lat: number, lon: number): Promise<WeatherToday> {
  const forecast = await getForecast(lat, lon, 1);
  const d = forecast.daily[0];
  const now = new Date();
  const hour = now.getHours();

  let tempNow = d.tempMax;
  if (hour < 6) tempNow = d.tempMin;
  else if (hour < 12) tempNow = d.tempMin + ((d.tempMax - d.tempMin) * (hour - 6)) / 6;
  else if (hour < 18) tempNow = d.tempMax - ((d.tempMax - d.tempMin) * (hour - 12)) / 12;
  else tempNow = d.tempMax - ((d.tempMax - d.tempMin) * 0.6);

  tempNow = Math.round(tempNow * 10) / 10;
  const weather = wmo(d.weatherCode);

  return {
    tempMax: d.tempMax,
    tempMin: d.tempMin,
    tempNow,
    humidity: d.humidity,
    precipitationMm: d.precipitationMm,
    precipitationProbability: d.precipitationProbability,
    weatherCode: d.weatherCode,
    windSpeed: d.windSpeed,
    description: weather.desc,
    icon: weather.icon,
  };
}

export async function getHistorical(lat: number, lon: number, startDate: string, endDate: string): Promise<WeatherDaily[]> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    start_date: startDate,
    end_date: endDate,
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,relative_humidity_2m_mean,wind_speed_10m_max',
    timezone: 'Africa/Nairobi',
  });

  const res = await fetch(`${OPEN_METEO_BASE}/forecast?${params}`);
  if (!res.ok) throw new Error(`Weather API error: ${res.status}`);

  const data = await res.json() as OpenMeteoDailyResponse;
  return data.daily.time.map((date: string, i: number) => ({
    date,
    tempMax: Math.round(data.daily.temperature_2m_max[i] * 10) / 10,
    tempMin: Math.round(data.daily.temperature_2m_min[i] * 10) / 10,
    precipitationMm: Math.round(data.daily.precipitation_sum[i] * 10) / 10,
    precipitationProbability: data.daily.precipitation_probability_max?.[i] ?? 0,
    weatherCode: data.daily.weather_code[i],
    humidity: data.daily.relative_humidity_2m_mean?.[i] ?? 0,
    windSpeed: Math.round(data.daily.wind_speed_10m_max?.[i] ?? 0 * 10) / 10,
  }));
}

export function getWeatherAdvice(alerts: WeatherAlert[]): string[] {
  const advice: string[] = [];

  for (const alert of alerts) {
    if (alert.type === 'rain' && alert.severity === 'high') {
      advice.push('Delay pesticide/fertilizer spraying — heavy rain will wash it off.');
    }
    if (alert.type === 'rain' && alert.severity === 'medium') {
      advice.push('Plan outdoor activities around the rain window.');
    }
    if (alert.type === 'frost') {
      advice.push('Cover young tea bushes with mulch or shade cloth at night.');
    }
    if (alert.type === 'heat') {
      advice.push('Increase irrigation frequency and provide shade for young plants.');
    }
    if (alert.type === 'wind') {
      advice.push('Avoid aerial spraying — wind will cause drift.');
    }
  }

  if (advice.length === 0) {
    advice.push('Weather looks good for farm activities. No restrictions.');
  }

  return [...new Set(advice)];
}
