# Weather Checker MCP Server

A Model Context Protocol (MCP) server that gives Claude Code the ability to fetch real-time weather data. It uses the free Open-Meteo API to look up any city worldwide and return current temperature, conditions, humidity, and wind information, and no API key is required.

## Installation

1. Clone this repository and install dependencies:
   ```bash
   npm install
   ```
2. Add the server to your Claude Code MCP settings (`~/.claude/settings.json`):
   ```json
   { "mcpServers": { "my-first-mcp": { "command": "node", "args": ["C:/path/to/my-first-mcp/index.js"] } } }
   ```
3. Restart Claude Code.

## Usage Examples

- **Simple query:** "What's the weather in Tokyo?"
- **Comparison:** "Compare the weather in London and Sydney right now."
- **Planning:** "Should I bring an umbrella in Orlando today?"

## Limitations

- Relies on Open-Meteo's free geocoding, so very small or ambiguous city names may not resolve correctly.
- Returns current conditions only -- no forecasts or historical data.
- Requires an active internet connection at runtime.
