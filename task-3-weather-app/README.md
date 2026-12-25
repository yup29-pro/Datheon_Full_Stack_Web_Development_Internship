# Task 3: Real-Time Weather Forecast

A responsive real-time weather and 5-day forecast application built with HTML5, CSS (Flexbox and Grid), vanilla JavaScript, and a Vercel serverless function.

## Features

- Search any city for current weather and a 5-day forecast (starting from tomorrow in the city's local time)
- Displays temperature, condition, day/night weather icons, humidity, wind speed (`km/h`), and pressure (`hPa`)
- Dynamic flat sky-blue background shades for sunny, cloudy, rainy, and night conditions
- Dark/light theme toggle persisted in `localStorage` with system preference fallback
- Loading spinner and clear error handling for empty input, unknown cities, network failures, and unavailable service

## Tech Used

- HTML5
- CSS (Flexbox & Grid)
- Vanilla JavaScript (`async/await`, `fetch`)
- Vercel Serverless Functions (`api/weather.js`)
- OpenWeatherMap API

## Environment Variable

Set `OPENWEATHER_API_KEY` in your Vercel project settings (or `.env` for `vercel dev`). Never commit API keys to the repository.

## Run Locally

Run with Vercel CLI so `/api/weather` is served:

```bash
vercel dev
```
