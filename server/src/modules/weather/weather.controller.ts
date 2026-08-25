import { Request, Response } from 'express';
import * as weatherService from './weather.service.js';

function getCoords(req: Request) {
  const lat = parseFloat(req.query.lat as string);
  const lon = parseFloat(req.query.lon as string);
  if (isNaN(lat) || isNaN(lon)) return null;
  return { lat, lon };
}

export async function forecast(req: Request, res: Response) {
  const coords = getCoords(req);
  if (!coords) return res.status(400).json({ error: 'lat and lon query params required' });

  try {
    const days = parseInt(req.query.days as string) || 7;
    const result = await weatherService.getForecast(coords.lat, coords.lon, days);
    const advice = weatherService.getWeatherAdvice(result.alerts);
    return res.json({ ...result, advice });
  } catch (error: any) {
    console.error('Weather forecast error:', error);
    return res.status(500).json({ error: 'Failed to fetch weather data' });
  }
}

export async function today(req: Request, res: Response) {
  const coords = getCoords(req);
  if (!coords) return res.status(400).json({ error: 'lat and lon query params required' });

  try {
    const result = await weatherService.getToday(coords.lat, coords.lon);
    return res.json(result);
  } catch (error: any) {
    console.error('Weather today error:', error);
    return res.status(500).json({ error: 'Failed to fetch weather data' });
  }
}

export async function historical(req: Request, res: Response) {
  const coords = getCoords(req);
  if (!coords) return res.status(400).json({ error: 'lat and lon query params required' });

  const { start_date, end_date } = req.query;
  if (!start_date || !end_date) return res.status(400).json({ error: 'start_date and end_date required' });

  try {
    const result = await weatherService.getHistorical(coords.lat, coords.lon, start_date as string, end_date as string);
    return res.json({ daily: result });
  } catch (error: any) {
    console.error('Weather historical error:', error);
    return res.status(500).json({ error: 'Failed to fetch weather data' });
  }
}
