// Default OpenWeatherMap API Key placeholder
const API_KEY = "c49b05bf9393569d68bf3a33639fafe4"; 

let forecastChart = null;

// Map global variables
let map = null;
let marker = null;
let streetLayer = null;
let satelliteLayer = null;
let currentLayerMode = 'street'; // 'street' or 'satellite'

document.addEventListener("DOMContentLoaded", () => {
    loadSearchHistory();
    initSettings();
    initMap();
    
    // Default search on load
    const savedKey = localStorage.getItem("weather_api_key");
    if (!savedKey) {
        // No user-configured key, run in Demo Mode by default
        loadDemoMode("Bangalore");
        showNotification("Welcome! Running in Demo Mode. Add your API Key in settings for live data.", "info");
    } else {
        fetchWeatherData("Bangalore");
    }

    document.getElementById("search-btn").addEventListener("click", () => {
        const city = document.getElementById("city-input").value.trim();
        if (city) performSearch(city);
    });

    document.getElementById("city-input").addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            const city = document.getElementById("city-input").value.trim();
            if (city) performSearch(city);
        }
    });

    document.getElementById("geo-btn").addEventListener("click", () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                const key = localStorage.getItem("weather_api_key");
                
                if (!key) {
                    showNotification("Using Demo Mode for your location coordinates.", "info");
                    loadDemoCoordsMode(lat, lon);
                } else {
                    fetchWeatherByCoords(lat, lon);
                }
            }, () => {
                showNotification("Geolocation blocked or failed. Please search for a city.", "error");
            });
        } else {
            showNotification("Geolocation is not supported by your browser.", "error");
        }
    });
});

// Leaflet Map Initialization
function initMap() {
    // Street Mode Tile Layer (OpenStreetMap)
    streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });

    // Satellite Mode Tile Layer (Esri World Imagery)
    satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    });

    // Default center (Bangalore, India)
    const defaultLat = 12.9716;
    const defaultLon = 77.5946;

    // Create the map instance
    map = L.map('map', {
        center: [defaultLat, defaultLon],
        zoom: 8,
        layers: [streetLayer],
        zoomControl: true
    });

    // Move default zoom control to bottom right for cleaner glassmorphic look
    map.zoomControl.setPosition('bottomright');

    // Create marker
    marker = L.marker([defaultLat, defaultLon]).addTo(map);

    // Map click handler to select locations
    map.on('click', (e) => {
        const lat = e.latlng.lat;
        const lon = e.latlng.lng;
        
        // Relocate marker instantly for better responsiveness
        marker.setLatLng([lat, lon]);
        
        // Fetch weather for selected coordinates
        const key = localStorage.getItem("weather_api_key");
        if (!key) {
            showNotification(`Location selected: ${lat.toFixed(3)}, ${lon.toFixed(3)}. Loading Demo Mode.`, "info");
            loadDemoCoordsMode(lat, lon);
        } else {
            showNotification(`Fetching weather for: ${lat.toFixed(3)}, ${lon.toFixed(3)}`, "info");
            fetchWeatherByCoords(lat, lon);
        }
    });

    // Map Street/Satellite Layer Toggling
    const toggleBtn = document.getElementById("map-mode-btn");
    if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
            if (currentLayerMode === 'street') {
                map.removeLayer(streetLayer);
                map.addLayer(satelliteLayer);
                currentLayerMode = 'satellite';
                toggleBtn.innerHTML = '<i class="fa-solid fa-road"></i> Street Map Mode';
                showNotification("Switched map to Satellite Imagery.", "success");
            } else {
                map.removeLayer(satelliteLayer);
                map.addLayer(streetLayer);
                currentLayerMode = 'street';
                toggleBtn.innerHTML = '<i class="fa-solid fa-satellite"></i> Satellite Mode';
                showNotification("Switched map to Street View.", "success");
            }
        });
    }

    // Leaflet rendering size fix
    setTimeout(() => {
        map.invalidateSize();
    }, 200);
}

// Settings & API Key Storage Initialization
function initSettings() {
    const toggleBtn = document.getElementById("settings-toggle-btn");
    const content = document.getElementById("settings-content");
    const input = document.getElementById("api-key-input");
    const saveBtn = document.getElementById("save-key-btn");
    const clearBtn = document.getElementById("clear-key-btn");
    const demoSetupBtn = document.getElementById("demo-setup-btn");

    // Toggle settings panel
    toggleBtn.addEventListener("click", () => {
        content.classList.toggle("hidden");
    });

    if (demoSetupBtn) {
        demoSetupBtn.addEventListener("click", () => {
            content.classList.remove("hidden");
            input.focus();
        });
    }

    // Load saved key
    const savedKey = localStorage.getItem("weather_api_key");
    if (savedKey) {
        input.value = savedKey;
    }

    // Save key
    saveBtn.addEventListener("click", () => {
        const key = input.value.trim();
        if (key) {
            localStorage.setItem("weather_api_key", key);
            showNotification("API Key saved successfully!", "success");
            content.classList.add("hidden");
            
            // Retry fetching current city with new key
            let currentCity = "Bangalore";
            const cityNameEl = document.getElementById("city-name");
            if (cityNameEl && cityNameEl.innerText) {
                currentCity = cityNameEl.innerText.split(",")[0].trim();
            }
            fetchWeatherData(currentCity);
        } else {
            showNotification("Please enter a valid API key.", "error");
        }
    });

    // Clear key
    clearBtn.addEventListener("click", () => {
        localStorage.removeItem("weather_api_key");
        input.value = "";
        showNotification("API Key cleared. Switched to Demo Mode.", "info");
        
        // Force reload in Demo Mode
        let currentCity = "Bangalore";
        const cityNameEl = document.getElementById("city-name");
        if (cityNameEl && cityNameEl.innerText) {
            currentCity = cityNameEl.innerText.split(",")[0].trim();
        }
        loadDemoMode(currentCity);
    });
}

// Router for weather queries
function performSearch(city) {
    const key = localStorage.getItem("weather_api_key");
    if (!key) {
        loadDemoMode(city);
    } else {
        fetchWeatherData(city);
    }
}

// Custom animated Toast Notifications
function showNotification(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    let icon = "fa-circle-info";
    if (type === "success") icon = "fa-circle-check";
    if (type === "error") icon = "fa-triangle-exclamation";

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Auto-remove toast after 4 seconds
    setTimeout(() => {
        toast.classList.add("toast-fadeout");
        toast.addEventListener("animationend", () => {
            toast.remove();
        });
    }, 4000);
}

// Live OpenWeatherMap API Requests
async function fetchWeatherData(city) {
    const key = localStorage.getItem("weather_api_key") || API_KEY;
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${key}`);
        
        if (response.status === 401) {
            throw new Error("unauthorized");
        }
        if (!response.ok) {
            throw new Error("not_found");
        }
        
        const data = await response.json();
        
        // Hide demo mode UI
        document.getElementById("demo-banner").classList.add("hidden");
        
        updateCurrentWeather(data);
        saveToHistory(city);
        fetchForecastData(city);
    } catch (error) {
        if (error.message === "unauthorized") {
            showNotification("Your API Key is invalid or inactive. Falling back to Demo Mode.", "error");
            loadDemoMode(city);
        } else if (error.message === "not_found") {
            showNotification(`City "${city}" not found.`, "error");
        } else {
            showNotification("Network error. Using Demo Mode.", "error");
            loadDemoMode(city);
        }
    }
}

async function fetchWeatherByCoords(lat, lon) {
    const key = localStorage.getItem("weather_api_key") || API_KEY;
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${key}`);
        
        if (response.status === 401) {
            throw new Error("unauthorized");
        }
        if (!response.ok) {
            throw new Error("failed");
        }
        
        const data = await response.json();
        
        // Hide demo mode UI
        document.getElementById("demo-banner").classList.add("hidden");
        
        updateCurrentWeather(data);
        fetchForecastData(data.name);
    } catch (error) {
        if (error.message === "unauthorized") {
            showNotification("Invalid API Key. Loading Demo Mode for coordinates.", "error");
            loadDemoCoordsMode(lat, lon);
        } else {
            showNotification("Failed to fetch location weather. Using Demo Mode.", "error");
            loadDemoCoordsMode(lat, lon);
        }
    }
}

async function fetchForecastData(city) {
    const key = localStorage.getItem("weather_api_key") || API_KEY;
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&appid=${key}`);
        if (!response.ok) throw new Error("Forecast failed");
        
        const data = await response.json();
        
        // Filter out 1 forecast per day (OpenWeather returns data every 3 hours)
        const dailyData = data.list.filter((item, index) => index % 8 === 0);
        
        const labels = dailyData.map(item => {
            const date = new Date(item.dt * 1000);
            return date.toLocaleDateString(undefined, { weekday: 'short' });
        });
        const temps = dailyData.map(item => Math.round(item.main.temp));

        renderChart(labels, temps);
    } catch (error) {
        console.error("Forecast error:", error);
        // Fallback to mock forecast if live forecast fails
        const mockForecast = generateMockForecastData(city);
        renderChart(mockForecast.labels, mockForecast.temps);
    }
}

// Demo Mode & Mock Data Fallbacks
function loadDemoMode(city) {
    document.getElementById("demo-banner").classList.remove("hidden");
    const mockData = generateMockWeatherData(city);
    updateCurrentWeather(mockData);
    saveToHistory(city);
    const mockForecast = generateMockForecastData(city);
    renderChart(mockForecast.labels, mockForecast.temps);
}

function loadDemoCoordsMode(lat, lon) {
    document.getElementById("demo-banner").classList.remove("hidden");
    const mockData = generateMockWeatherData(`Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`);
    // Sync coordinates with selection
    mockData.coord = { lat: lat, lon: lon };
    updateCurrentWeather(mockData);
    const mockForecast = generateMockForecastData("Current Location");
    renderChart(mockForecast.labels, mockForecast.temps);
}

function generateMockWeatherData(city) {
    // Generate simple seed based on city name for stable data representation
    let seed = 0;
    const cleanCity = city.toLowerCase();
    for (let i = 0; i < cleanCity.length; i++) {
        seed += cleanCity.charCodeAt(i);
    }
    
    // Stable pseudo-random outputs based on seed
    const temp = Math.round(12 + (seed % 22)); // Range: 12 to 34 °C
    const feelsLike = Math.round(temp + ((seed % 5) - 2)); // temp +/- 2
    const humidity = 35 + (seed % 56); // Range: 35 to 90 %
    const windSpeed = Math.round(4 + (seed % 27)); // Range: 4 to 30 km/h
    const pressure = 1005 + (seed % 21); // Range: 1005 to 1025 hPa
    
    // Pseudo-random coordinates for mock cities (latitude between -40 and 60, longitude between -180 and 180)
    const mockLat = -40 + (seed % 101);
    const mockLon = -180 + ((seed * 7) % 361);
    
    const weatherTypes = [
        { main: "Clear", description: "Clear Sky", icon: "01d" },
        { main: "Clouds", description: "Scattered Clouds", icon: "03d" },
        { main: "Clouds", description: "Broken Clouds", icon: "04d" },
        { main: "Rain", description: "Moderate Rain", icon: "10d" },
        { main: "Thunderstorm", description: "Thunderstorm with Rain", icon: "11d" },
        { main: "Snow", description: "Light Snow", icon: "13d" },
        { main: "Mist", description: "Misty", icon: "50d" }
    ];
    
    const weather = weatherTypes[seed % weatherTypes.length];
    
    return {
        name: city,
        sys: { country: "Demo" },
        coord: { lat: mockLat, lon: mockLon },
        main: {
            temp: temp,
            feels_like: feelsLike,
            humidity: humidity,
            pressure: pressure
        },
        wind: {
            speed: windSpeed / 3.6 // convert back to m/s
        },
        weather: [weather]
    };
}

function generateMockForecastData(city) {
    let seed = 0;
    const cleanCity = city.toLowerCase();
    for (let i = 0; i < cleanCity.length; i++) {
        seed += cleanCity.charCodeAt(i);
    }
    
    const baseTemp = Math.round(12 + (seed % 22));
    const labels = [];
    const temps = [];
    
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const today = new Date().getDay();
    
    for (let i = 0; i < 5; i++) {
        labels.push(days[(today + i) % 7]);
        // Add variations using sine waves to look natural
        const tempVariation = Math.sin(i + seed) * 4;
        temps.push(Math.round(baseTemp + tempVariation));
    }
    
    return { labels, temps };
}

// UI Rendering Utilities
function updateCurrentWeather(data) {
    document.getElementById("city-name").innerText = `${data.name}, ${data.sys.country}`;
    document.getElementById("weather-desc").innerText = data.weather[0].description;
    document.getElementById("temp-val").innerText = Math.round(data.main.temp);
    document.getElementById("feels-like").innerText = `${Math.round(data.main.feels_like)}°C`;
    document.getElementById("humidity").innerText = `${data.main.humidity}%`;
    document.getElementById("wind").innerText = `${Math.round(data.wind.speed * 3.6)} km/h`; // convert m/s to km/h
    document.getElementById("pressure").innerText = `${data.main.pressure} hPa`;

    // Update body theme based on weather type
    const mainWeather = data.weather[0].main.toLowerCase();
    document.body.className = ''; // Reset
    if (mainWeather.includes("rain") || mainWeather.includes("drizzle") || mainWeather.includes("thunderstorm")) {
        document.body.classList.add("weather-rain");
    } else if (mainWeather.includes("snow")) {
        document.body.classList.add("weather-snow");
    } else if (mainWeather.includes("cloud") || mainWeather.includes("mist") || mainWeather.includes("fog")) {
        document.body.classList.add("weather-clouds");
    } else {
        document.body.classList.add("weather-clear");
    }

    // Set matching icon
    const iconCode = data.weather[0].icon;
    document.getElementById("weather-icon-container").innerHTML = `<img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="icon" style="width: 80px; height: 80px;">`;

    // Map Sync: Pan to searched coordinates and place marker
    if (map && marker && data.coord) {
        const lat = data.coord.lat;
        const lon = data.coord.lon;
        marker.setLatLng([lat, lon]);
        map.setView([lat, lon], map.getZoom() || 8);
    }
}

function renderChart(labels, temps) {
    const ctx = document.getElementById('forecastChart').getContext('2d');
    
    if (forecastChart) forecastChart.destroy(); // Destroy previous instance

    forecastChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Temperature (°C)',
                data: temps,
                borderColor: '#ffffff',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderWidth: 3,
                tension: 0.3,
                fill: true,
                pointBackgroundColor: '#ffffff',
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: { ticks: { color: '#ffffff' }, grid: { display: false } },
                y: { ticks: { color: '#ffffff' }, grid: { color: 'rgba(255,255,255,0.1)' } }
            }
        }
    });
}

function saveToHistory(city) {
    let history = JSON.parse(localStorage.getItem("weatherHistory")) || [];
    if (!history.includes(city)) {
        history.unshift(city);
        if (history.length > 5) history.pop(); // Keep only last 5
        localStorage.setItem("weatherHistory", JSON.stringify(history));
        loadSearchHistory();
    }
}

// History loader
function loadSearchHistory() {
    const list = document.getElementById("history-list");
    list.innerHTML = "";
    const history = JSON.parse(localStorage.getItem("weatherHistory")) || [];
    
    history.forEach(city => {
        const li = document.createElement("li");
        li.innerText = city;
        li.addEventListener("click", () => performSearch(city));
        list.appendChild(li);
    });
}