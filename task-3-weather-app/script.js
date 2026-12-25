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

  /* --- SVG Icons (no emoji) --- */
  function createWeatherSvg(iconCode) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    const isNight = typeof iconCode === 'string' && iconCode.endsWith('n');
    const code = typeof iconCode === 'string' ? iconCode.slice(0, 2) : '01';

    const path = document.createElementNS(svgNS, 'path');

    if (code === '01' && isNight) {
      path.setAttribute('d', 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z');
      svg.appendChild(path);
    } else if (code === '01') {
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', '12');
      circle.setAttribute('r', '4');
      path.setAttribute('d', 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41');
      svg.append(circle, path);
    } else if (code === '09' || code === '10' || code === '11') {
      path.setAttribute('d', 'M16 13v4M8 13v4M12 15v4M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25');
      svg.appendChild(path);
    } else {
      path.setAttribute('d', 'M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z');
      svg.appendChild(path);
    }

    return svg;
  }

  /* --- Background Condition --- */
  function updateBackgroundCondition(current) {
    document.body.classList.remove('weather-sunny', 'weather-cloudy', 'weather-rainy', 'weather-night');
    const icon = current.weather && current.weather[0] ? current.weather[0].icon : '';
    const main = current.weather && current.weather[0] ? current.weather[0].main.toLowerCase() : '';

    if (icon.endsWith('n')) {
      document.body.classList.add('weather-night');
    } else if (main.includes('rain') || main.includes('drizzle') || main.includes('thunderstorm')) {
      document.body.classList.add('weather-rainy');
    } else if (main.includes('cloud') || main.includes('mist') || main.includes('fog') || main.includes('haze')) {
      document.body.classList.add('weather-cloudy');
    } else {
      document.body.classList.add('weather-sunny');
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

  function getCityDateString(unixSeconds, timezoneOffsetSeconds) {
    const localMs = (unixSeconds + timezoneOffsetSeconds) * 1000;
    const d = new Date(localMs);
    const year = d.getUTCFullYear();
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDayLabel(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  /* --- Render --- */
  function renderCurrentWeather(current) {
    const country = current.sys && current.sys.country ? `, ${current.sys.country}` : '';
    cityNameEl.textContent = `${current.name}${country}`;

    const weather = current.weather && current.weather[0] ? current.weather[0] : {};
    currentCondEl.textContent = weather.description || '';

    currentIconEl.textContent = '';
    currentIconEl.appendChild(createWeatherSvg(weather.icon || '01d'));

    currentTempEl.textContent = `${Math.round(current.main.temp)}°C`;
    metricHumidity.textContent = `${current.main.humidity}%`;

    const windKmh = Math.round((current.wind && current.wind.speed ? current.wind.speed : 0) * 3.6);
    metricWind.textContent = `${windKmh} km/h`;
    metricPressure.textContent = `${current.main.pressure} hPa`;

    updateBackgroundCondition(current);
    currentSection.hidden = false;
  }

  function renderForecast(forecast, currentDt) {
    const tz = forecast.city && typeof forecast.city.timezone === 'number' ? forecast.city.timezone : 0;
    const todayStr = getCityDateString(currentDt, tz);

    const grouped = {};
    (forecast.list || []).forEach((item) => {
      const dateStr = getCityDateString(item.dt, tz);
      if (dateStr <= todayStr) return;
      if (!grouped[dateStr]) grouped[dateStr] = [];
      grouped[dateStr].push(item);
    });

    const days = Object.keys(grouped).sort().slice(0, 5);

    const cards = days.map((dateStr) => {
      const entries = grouped[dateStr];
      const mins = entries.map((e) => e.main.temp_min);
      const maxs = entries.map((e) => e.main.temp_max);
      const minTemp = Math.round(Math.min(...mins));
      const maxTemp = Math.round(Math.max(...maxs));

      const midEntry = entries[Math.floor(entries.length / 2)];
      const weather = midEntry.weather && midEntry.weather[0] ? midEntry.weather[0] : {};

      const card = document.createElement('article');
      card.className = 'forecast-card';

      const left = document.createElement('div');
      const dayEl = document.createElement('p');
      dayEl.className = 'forecast-day';
      dayEl.textContent = formatDayLabel(dateStr);

      const condEl = document.createElement('p');
      condEl.className = 'forecast-cond';
      condEl.textContent = weather.description || '';
      left.append(dayEl, condEl);

      const right = document.createElement('div');
      right.className = 'forecast-right';

      const iconWrap = document.createElement('div');
      iconWrap.className = 'forecast-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.appendChild(createWeatherSvg(weather.icon || '01d'));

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
      const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
      const data = await response.json();

      if (!response.ok) {
        showError(data.error || 'Unable to fetch weather data.');
        return;
      }

      renderCurrentWeather(data.current);
      renderForecast(data.forecast, data.current.dt);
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
