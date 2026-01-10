# Raindrop.io MCP Server for Poke

A Model Context Protocol (MCP) server that integrates with Raindrop.io, providing seamless access to your bookmarks and collections for AI assistants like Poke.

## Purpose

This MCP server enables AI assistants to:
- Search and retrieve bookmarks from your Raindrop.io account
- Access bookmark collections and tags
- Create new bookmarks
- Organize and manage your bookmark library
- Provide context-aware bookmark recommendations

## Features

- 🔖 Full access to Raindrop.io bookmarks
- 📁 Collection management
- 🏷️ Tag-based organization
- 🔍 Advanced search capabilities
- ⚡ Fast and efficient API integration
- 🔐 Secure authentication

## Prerequisites

- Node.js 18 or higher
- A Raindrop.io account
- Raindrop.io API token (get it from https://app.raindrop.io/settings/integrations)

## Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/darshanpania/raindrop-mcp-remote.git
   cd raindrop-mcp-remote
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your API credentials:
   - Copy `config.json.template` to `config.json`
   - Add your Raindrop.io API token to `config.json`
   ```json
   {
     "raindropApiToken": "your-api-token-here"
   }
   ```

4. Build the project:
   ```bash
   npm run build
   ```

## Usage

### Running the Server

```bash
pm start
```

### Development Mode

```bash
npm run dev
```

### Using with Poke

Add this server to your Poke MCP configuration:

```json
{
  "mcpServers": {
    "raindrop": {
      "command": "node",
      "args": ["/path/to/raindrop-mcp-remote/build/index.js"],
      "env": {
        "RAINDROP_API_TOKEN": "your-api-token-here"
      }
    }
  }
}
```

## Available Tools

Once connected, your AI assistant will have access to:

- `search_bookmarks` - Search through your bookmarks
- `get_collections` - List all collections
- `get_bookmark` - Get details of a specific bookmark
- `create_bookmark` - Save a new bookmark
- `get_tags` - List all tags
- `filter_by_tag` - Filter bookmarks by tag

## Configuration

The `config.json` file supports the following options:

- `raindropApiToken` - Your Raindrop.io API token (required)
- `defaultCollection` - Default collection ID for new bookmarks (optional)
- `maxResults` - Maximum number of results to return (default: 50)

## Development

### Project Structure

```
raindrop-mcp-remote/
├── src/
│   └── index.ts          # Main MCP server implementation
├── config.json           # Configuration file (gitignored)
├── config.json.template  # Configuration template
├── package.json          # Project dependencies
├── tsconfig.json         # TypeScript configuration
└── README.md            # This file
```

### Building

```bash
npm run build
```

### Type Checking

```bash
npm run type-check
```

## API Reference

This server uses the Raindrop.io API v1. For more information:
- [Raindrop.io API Documentation](https://developer.raindrop.io/)
- [MCP Protocol Specification](https://modelcontextprotocol.io/)

## Security

- Never commit your `config.json` file with real API tokens
- Keep your API token secure and rotate it regularly
- Use environment variables in production

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this project for your own purposes.

## Support

For issues or questions:
- Open an issue on GitHub
- Check the Raindrop.io API documentation
- Review the MCP protocol specification

---

Built with ❤️ for seamless bookmark management in AI workflows.