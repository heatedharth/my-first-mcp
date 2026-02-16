// =============================================================
// My First MCP Server - Weather Checker
// =============================================================
// This server exposes a "get_weather" tool that Claude Code can
// call to fetch real weather data from the free Open-Meteo API.
//
// How it works:
//   1. We create an MCP server using the official SDK.
//   2. We register a tool called "get_weather".
//   3. When Claude calls the tool, we geocode the city name, then
//      fetch current weather from Open-Meteo.
//   4. We return the result as text back to Claude.
// =============================================================

const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");

// --- Step 1: Create the MCP server ---
// The server needs a name and version so Claude Code can identify it.
const server = new McpServer({
  name: "weather-checker",
  version: "1.0.0",
});

// --- Step 2: Register the "get_weather" tool ---
// We define what the tool does, what inputs it expects, and the
// function that runs when Claude calls it.
server.tool(
  // Tool name - this is what Claude sees and calls
  "get_weather",

  // Description - helps Claude understand when to use this tool
  "Fetches current weather for a given city using the Open-Meteo API. " +
  "Returns temperature, conditions, humidity, and wind information.",

  // Input schema - defines what parameters the tool accepts
  {
    city: z.string().describe("The city name to get weather for (e.g. 'London', 'New York', 'Tokyo')"),
  },

  // Handler function - runs when Claude calls the tool
  async ({ city }) => {
    try {
      // Step 1: Geocode the city name to get latitude/longitude
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
      const geoResponse = await fetch(geoUrl, { signal: AbortSignal.timeout(10000) });

      if (!geoResponse.ok) {
        return {
          content: [{ type: "text", text: `Error: Could not geocode "${city}". HTTP status: ${geoResponse.status}` }],
        };
      }

      const geoData = await geoResponse.json();

      if (!geoData.results || geoData.results.length === 0) {
        return {
          content: [{ type: "text", text: `Error: City "${city}" not found.` }],
        };
      }

      const { latitude, longitude, name, country } = geoData.results[0];

      // Step 2: Fetch current weather from Open-Meteo
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m&temperature_unit=fahrenheit&wind_speed_unit=kmh`;
      const weatherResponse = await fetch(weatherUrl, { signal: AbortSignal.timeout(10000) });

      if (!weatherResponse.ok) {
        return {
          content: [{ type: "text", text: `Error: Could not fetch weather for "${city}". HTTP status: ${weatherResponse.status}` }],
        };
      }

      const weatherData = await weatherResponse.json();
      const current = weatherData.current;

      // Convert weather code to a human-readable description
      const condition = getWeatherDescription(current.weather_code);

      // Convert temperatures (API returns Fahrenheit since we requested it)
      const tempF = current.temperature_2m;
      const tempC = ((tempF - 32) * 5 / 9).toFixed(1);
      const feelsLikeF = current.apparent_temperature;
      const feelsLikeC = ((feelsLikeF - 32) * 5 / 9).toFixed(1);

      // Format a nice readable response for Claude
      const text = [
        `Weather for ${name}, ${country}:`,
        `  Temperature: ${tempC}°C / ${tempF}°F (feels like ${feelsLikeC}°C / ${feelsLikeF}°F)`,
        `  Condition:   ${condition}`,
        `  Humidity:    ${current.relative_humidity_2m}%`,
        `  Wind:        ${current.wind_speed_10m} km/h ${getWindDirection(current.wind_direction_10m)}`,
      ].join("\n");

      // Return the result to Claude — must be in MCP content format
      return {
        content: [{ type: "text", text }],
      };
    } catch (error) {
      // If anything goes wrong, return a helpful error message
      return {
        content: [{ type: "text", text: `Error fetching weather for "${city}": ${error.message}` }],
      };
    }
  }
);

// --- Helper: Convert WMO weather code to description ---
function getWeatherDescription(code) {
  const descriptions = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Foggy", 48: "Depositing rime fog",
    51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
    61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
    71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow",
    77: "Snow grains", 80: "Slight rain showers", 81: "Moderate rain showers",
    82: "Violent rain showers", 85: "Slight snow showers", 86: "Heavy snow showers",
    95: "Thunderstorm", 96: "Thunderstorm with slight hail", 99: "Thunderstorm with heavy hail",
  };
  return descriptions[code] || `Unknown (code ${code})`;
}

// --- Helper: Convert wind degrees to compass direction ---
function getWindDirection(degrees) {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(degrees / 22.5) % 16];
}

// --- Step 3: Start the server ---
// MCP servers communicate over stdio (stdin/stdout). Claude Code
// launches this process and sends/receives JSON messages through it.
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Weather Checker MCP server is running!");
}

main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
