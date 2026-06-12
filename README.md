# 🌤️ SkyCast — Premium Weather Dashboard

SkyCast is a modern, glassmorphic weather dashboard designed to provide beautiful and intuitive weather forecasts. It integrates live meteorological data from OpenWeatherMap, an interactive world map for coordinates fetching, and a smart Demo Mode fallback when API access is unavailable.

---

## ✨ Key Features

- **💎 Sleek Glassmorphic UI**: Premium visual design utilizing CSS backdrop filters, vibrant gradients, and elegant typography to match modern web design aesthetics.
- **🗺️ Interactive World Map**: Embedded Leaflet.js world map allowing you to click anywhere in the world to instantly load coordinates-based weather conditions.
- **🛰️ Satellite & Street Map View**: Toggle map views dynamically between standard street mapping (OpenStreetMap) and high-resolution satellite imagery (Esri World Imagery).
- **🔧 API Key Settings Manager**: Direct configuration input panel built into the sidebar, allowing users to save and clear their personal OpenWeatherMap API keys. Keystore is persisted in `localStorage`.
- **🚀 Dynamic Demo Mode**: Seamless offline/fallback mode that dynamically simulates realistic weather conditions and temperature variations for any city or coordinate click when a valid API key is missing.
- **📊 5-Day Temperature Forecast**: Beautiful, responsive line graphs rendered using Chart.js, visualizing daily temperature trends.
- **🔔 Custom Animated Toast Notifications**: Micro-interactions utilizing animated slide-in toast banners for successes, errors, and system alerts, replacing outdated native browser alerts.

---

## 🛠️ Tech Stack

- **Core**: HTML5, Semantic Markup, CSS3 (Vanilla Custom Properties & Grid/Flexbox Layouts)
- **Scripting**: Modern Vanilla Javascript (ES6+, Async/Await Fetch API)
- **Charts**: [Chart.js](https://www.chartjs.org/) via CDN
- **Mapping**: [Leaflet.js](https://leafletjs.com/) via CDN
- **Icons & Fonts**: FontAwesome v6, Google Fonts (Plus Jakarta Sans)
- **Bundler & Dev Server**: [Vite](https://vite.dev/)

---

## 🚀 Getting Started

### Prerequisites

Make sure you have [Node.js](https://nodejs.org/) (v16.0.0 or higher) and `npm` installed.

### Installation & Local Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/adhil143/weather-app.git
   cd weather-app
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start the Development Server**:
   ```bash
   npm run dev
   ```

4. **Open in Browser**:
   Navigate to the URL displayed in the terminal (usually `http://localhost:5173/`).

---

## 🌦️ Configuring Live Weather Data

By default, the application runs in **Demo Mode** using realistic simulated weather parameters. To load live weather:
1. Obtain a free API key from [OpenWeatherMap](https://openweathermap.org/api).
2. Click **API Key Settings** in the dashboard sidebar.
3. Paste your API key and click **Save**.
4. The dashboard will automatically update to use live weather data. You can clear it at any time to return to Demo Mode.
