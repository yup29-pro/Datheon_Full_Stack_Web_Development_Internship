(function () {
  'use strict';

  const THEME_KEY = 'weather_theme';

  /* --- Theme Toggle --- */
  const themeToggle = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const isDark = theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeLabel.textContent = isDark ? 'Light' : 'Dark';
  }

  applyTheme(getTheme());

  themeToggle.addEventListener('click', () => {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  });

  /* --- DOM Elements --- */
  const searchForm = document.getElementById('search-form');
  const cityInput = document.getElementById('city-input');
  const loadingBox = document.getElementById('loading');
  const errorBox = document.getElementById('error-box');
  const errorMessage = document.getElementById('error-message');
  const currentSection = document.getElementById('current-section');
  const forecastSection = document.getElementById('forecast-section');

  const cityNameEl = document.getElementById('city-name');
  const currentCondEl = document.getElementById('current-condition');
  const currentIconEl = document.getElementById('current-icon');
  const currentTempEl = document.getElementById('current-temp');
  const metricHumidity = document.getElementById('metric-humidity');
  const metricWind = document.getElementById('metric-wind');
  const metricPressure = document.getElementById('metric-pressure');
  const forecastGrid = document.getElementById('forecast-grid');

  /* --- WMO Weather Code Mapping --- */
  function describeWeatherCode(code) {
    if (code === 0) return { label: 'Clear sky', type: 'sunny' };
    if (code === 1 || code === 2) return { label: 'Partly cloudy', type: 'cloudy' };
    if (code === 3) return { label: 'Overcast', type: 'cloudy' };
    if (code === 45 || code === 48) return { label: 'Fog', type: 'cloudy' };
    if (code >= 51 && code <= 57) return { label: 'Drizzle', type: 'rainy' };
    if (code >= 61 && code <= 67) return { label: 'Rain', type: 'rainy' };
    if (code >= 71 && code <= 77) return { label: 'Snow', type: 'cloudy' };
    if (code >= 80 && code <= 82) return { label: 'Rain showers', type: 'rainy' };
    if (code >= 85 && code <= 86) return { label: 'Snow showers', type: 'cloudy' };
    if (code >= 95) return { label: 'Thunderstorm', type: 'rainy' };
    return { label: 'Cloudy', type: 'cloudy' };
  }

  /* --- SVG Icons (no emoji) --- */
  function createWeatherSvg(type, isDay) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    const path = document.createElementNS(svgNS, 'path');

    if (type === 'sunny' && !isDay) {
      path.setAttribute('d', 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z');
      svg.appendChild(path);
    } else if (type === 'sunny') {
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', '12');
      circle.setAttribute('r', '4');
      path.setAttribute('d', 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41');
      svg.append(circle, path);
    } else if (type === 'rainy') {
      path.setAttribute('d', 'M16 13v4M8 13v4M12 15v4M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25');
      svg.appendChild(path);
    } else {
      path.setAttribute('d', 'M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z');
      svg.appendChild(path);
    }

    return svg;
  }

  /* --- Background Condition --- */
  function updateBackgroundCondition(type, isDay) {
    document.body.classList.remove('weather-sunny', 'weather-cloudy', 'weather-rainy', 'weather-night');
    if (!isDay) {
      document.body.classList.add('weather-night');
    } else {
      document.body.classList.add(`weather-${type}`);
    }
  }

  /* --- Helpers --- */
  function setLoading(isLoading) {
    loadingBox.hidden = !isLoading;
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorBox.hidden = false;
    currentSection.hidden = true;
    forecastSection.hidden = true;
  }

  function clearError() {
    errorBox.hidden = true;
    errorMessage.textContent = '';
  }

  function formatDayLabel(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  /* --- Render --- */
  function renderCurrentWeather(place, current) {
    const country = place.country ? `, ${place.country}` : '';
    cityNameEl.textContent = `${place.name}${country}`;

    const isDay = current.is_day === 1;
    const cond = describeWeatherCode(current.weather_code);
    currentCondEl.textContent = cond.label;

    currentIconEl.textContent = '';
    currentIconEl.appendChild(createWeatherSvg(cond.type, isDay));

    currentTempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
    metricHumidity.textContent = `${Math.round(current.relative_humidity_2m)}%`;
    metricWind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
    metricPressure.textContent = `${Math.round(current.surface_pressure)} hPa`;

    updateBackgroundCondition(cond.type, isDay);
    currentSection.hidden = false;
  }

  function renderForecast(daily) {
    const times = (daily && daily.time ? daily.time : []).slice(1, 6);

    const cards = times.map((dateStr, idx) => {
      const dataIndex = idx + 1;
      const maxTemp = Math.round(daily.temperature_2m_max[dataIndex]);
      const minTemp = Math.round(daily.temperature_2m_min[dataIndex]);
      const cond = describeWeatherCode(daily.weather_code[dataIndex]);

      const card = document.createElement('article');
      card.className = 'forecast-card';

      const left = document.createElement('div');
      const dayEl = document.createElement('p');
      dayEl.className = 'forecast-day';
      dayEl.textContent = formatDayLabel(dateStr);

      const condEl = document.createElement('p');
      condEl.className = 'forecast-cond';
      condEl.textContent = cond.label;
      left.append(dayEl, condEl);

      const right = document.createElement('div');
      right.className = 'forecast-right';

      const iconWrap = document.createElement('div');
      iconWrap.className = 'forecast-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.appendChild(createWeatherSvg(cond.type, true));

      const tempsEl = document.createElement('p');
      tempsEl.className = 'forecast-temps';
      tempsEl.textContent = `${maxTemp}° / ${minTemp}°`;

      right.append(iconWrap, tempsEl);
      card.append(left, right);
      return card;
    });

    forecastGrid.textContent = '';
    cards.forEach((card) => forecastGrid.appendChild(card));
    forecastSection.hidden = cards.length === 0;
  }

  /* --- Fetch --- */
  async function fetchWeather(city) {
    clearError();
    setLoading(true);

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) {
        showError('Unable to reach the geocoding service. Please try again.');
        return;
      }

      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) {
        showError('City not found. Please check the spelling and try again.');
        return;
      }

      const place = geoData.results[0];
      const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m,surface_pressure&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`;
      const weatherRes = await fetch(forecastUrl);
      if (!weatherRes.ok) {
        showError('Unable to fetch weather data right now. Please try again later.');
        return;
      }

      const weatherData = await weatherRes.json();
      renderCurrentWeather(place, weatherData.current);
      renderForecast(weatherData.daily);
    } catch {
      showError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const city = cityInput.value.trim();
    if (!city) {
      showError('Please enter a city name.');
      cityInput.focus();
      return;
    }
    fetchWeather(city);
  });
})();
