# NanoBin

NanoBin is a lightweight, privacy-friendly pastebin for storing and sharing short text snippets.

## Features

- Create and share text snippets
- Automatic or custom paste identifiers
- Configurable expiration times
- Clean, minimal interface
- No account required

## Getting Started

### Prerequisites

- Node.js
- pnpm
- [SQL gateway server](https://github.com/rzglitch/sql-gw)
- A modern web browser

### Installation

Clone the repository and follow the setup instructions for your environment:

```sh
git clone <repository-url>
cd nanobin
pnpm install
```

Configure the application using environment variables before starting the server.

## Usage

1. Open NanoBin in your browser.
2. Enter or paste text into the editor.
3. Optionally configure a custom identifier or expiration time.
4. Create the paste and share its URL.

## Configuration

Use environment variables or a local configuration file to set the server address, storage backend, and retention policy.

| Setting | Description |
| --- | --- |
| `PORT` | Port on which the server listens |
| `API_BASE_URL` | SQL Gateway API base URL |
| `ADMIN_API_KEY` | Admin API key for DB creation |
| `DB_TOKEN` | DB access token |

## Development

Use the project-specific development commands documented in the source package to install dependencies, start the development server, and run tests.

## Contributing

Contributions are welcome. Keep changes focused, follow the existing code style, and add tests for new behavior.

## License

MIT License
