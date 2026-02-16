# Process Journal

## 1. What I Built

I built a weather checker MCP server that allows Claude Code to fetch real-time weather data for any city in the world. The server registers a single tool, `get_weather`, which accepts a city name, geocodes it via the Open-Meteo geocoding API, then fetches current conditions from the Open-Meteo forecast API. I chose Open-Meteo because it's completely free and requires no API key, which keeps setup simple. The server communicates over stdio using the official `@modelcontextprotocol/sdk`, and returns nicely formatted text with temperature (both Celsius and Fahrenheit), humidity, wind speed/direction, and a human-readable weather condition translated from WMO weather codes.

## 2. How Claude Code Helped

- **Scaffolding the project:** I asked Claude Code to set up the MCP server boilerplate, creating `package.json`, installing the SDK, and wiring up the stdio transport. This saved time on the repetitive setup steps.
- **Implementing the weather logic:** I prompted Claude Code to write the geocoding and weather-fetching logic, including error handling for missing cities and API failures. It produced well-structured async code with proper timeout handling.
- **Translating weather codes:** I asked Claude Code to create a lookup table mapping WMO weather codes to readable descriptions, which would have been tedious to assemble manually.

## 3. Debugging Journey

The main issues I encountered were around the MCP server lifecycle. Early on, the server would start but Claude Code couldn't discover the tool -- this turned out to be a configuration path issue in `settings.json` where the path to `index.js` was incorrect. I also initially forgot to use `console.error` instead of `console.log` for debug messages; since MCP communicates over stdout, any stray `console.log` output corrupted the JSON-RPC message stream. Switching to `console.error` for diagnostics fixed the issue immediately. Also, the tool suggested in the model, wttr.in, was down for several days and I had to find a new free API to use that was reliable.

## 4. How MCP Works

MCP (Model Context Protocol) is a standard that lets AI assistants like Claude discover and call external tools. The architecture has three parts: a **host** (Claude Code), a **client** (built into the host, manages connections), and **servers** (like this one, which expose tools). The host launches each server as a child process and communicates over stdin/stdout using JSON-RPC messages. When the server starts, it advertises its available tools. When the user asks a question that could benefit from a tool, Claude decides to call it, the host sends a JSON-RPC request to the server, the server executes the logic and returns a result, and Claude incorporates that result into its response.

## 5. What I'd Do Differently

If I were starting over, I'd add support for multi-day forecasts since that's the most natural follow-up question after checking current weather. I'd also add a second tool for location-based alerts (severe weather warnings). On the engineering side, I'd set up unit tests with mocked API responses from the start rather than relying solely on manual testing through Claude Code, which would make iterating on the response format faster and more reliable.
