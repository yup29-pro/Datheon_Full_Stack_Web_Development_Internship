# Task 3: Real-Time Weather Forecast

**Live:** https://yr-weather-app.vercel.app/

A responsive real-time weather and 5-day forecast application built with HTML5, CSS (Flexbox and Grid), and vanilla JavaScript using the Open-Meteo API (no API key required).

## Features

- Search any city using the Open-Meteo Geocoding API and display the matched city and country
- Displays current temperature, condition, day/night weather icons, humidity, wind speed (`km/h`), and pressure (`hPa`)
- 5-day forecast starting from tomorrow in the city's local time
- Dynamic flat sky-blue background shades for sunny, cloudy, rainy, and night conditions
- Dark/light theme toggle persisted in `localStorage` with system preference fallback
- Loading spinner and clear error handling for empty input, unknown cities, and network/API errors

## Tech Used

- HTML5
- CSS (Flexbox & Grid)
- Vanilla JavaScript (`async/await`, `fetch`)
- Open-Meteo Geocoding & Forecast APIs

## Run Locally

Open `index.html` directly in a browser, or serve `task-3-weather-app/` with any static server.
