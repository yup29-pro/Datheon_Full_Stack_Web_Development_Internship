export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  if (!city) {
    return res.status(400).json({ error: 'Please enter a city name.' });
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'Weather service unavailable.' });
  }

  const encodedCity = encodeURIComponent(city);
  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodedCity}&units=metric&appid=${apiKey}`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodedCity}&units=metric&appid=${apiKey}`;

  try {
    const [currentRes, forecastRes] = await Promise.all([
      fetch(currentUrl),
      fetch(forecastUrl)
    ]);

    if (currentRes.status === 401 || currentRes.status === 403 || forecastRes.status === 401 || forecastRes.status === 403) {
      return res.status(503).json({ error: 'Weather service unavailable.' });
    }

    if (currentRes.status === 404 || forecastRes.status === 404) {
      return res.status(404).json({ error: 'City not found. Please check the spelling and try again.' });
    }

    if (!currentRes.ok || !forecastRes.ok) {
      return res.status(502).json({ error: 'Unable to fetch weather data right now. Please try again later.' });
    }

    const [current, forecast] = await Promise.all([
      currentRes.json(),
      forecastRes.json()
    ]);

    return res.status(200).json({ current, forecast });
  } catch {
    return res.status(502).json({ error: 'Unable to reach the weather service. Please try again.' });
  }
}
