# OpenCode Angular Client

A modern, state-of-the-art Angular client for the OpenCode AI development tool.

## Features

- **Modern Angular 19+** with standalone components
- **Real-time updates** via Server-Sent Events (SSE)
- **Reactive state management** using RxJS
- **TypeScript strict mode** for maximum type safety
- **Responsive design** with modern CSS
- **Session management** - create, view, and manage AI coding sessions
- **Interactive chat interface** - communicate with AI assistants
- **File explorer** - browse and manage project files
- **Live message streaming** - see AI responses in real-time

## Architecture

### Core Services

- **ApiService** - REST API client for all backend endpoints
- **SseService** - Server-Sent Events integration for real-time updates
- **StateService** - Centralized state management using RxJS BehaviorSubjects

### Components

- **AppComponent** - Root component with SSE integration
- **HeaderComponent** - Top navigation bar with session controls
- **SidebarComponent** - Session list sidebar
- **HomeComponent** - Landing page with features and recent sessions
- **SessionDetailComponent** - Chat interface for individual sessions
- **MessageComponent** - Individual message renderer with support for text, thinking, and tool use/result

### Models

- **SessionInfo** - Session metadata and configuration
- **MessageWithParts** - Message with content parts
- **ConfigInfo** - Application configuration
- **FileNode** - File system node representation
- **ServerEvent** - SSE event types

## Development

### Prerequisites

- Node.js 22+
- npm 10+
- OpenCode backend server running

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The client will be available at http://localhost:4200 and will proxy API requests to http://localhost:3000.

### Build

```bash
# Production build
npm run build

# The output will be in dist/angular-client
```

## API Integration

The client connects to the OpenCode backend API with the following endpoints:

- `/api/session` - Session CRUD operations
- `/api/session/:id/message` - Message operations
- `/api/session/:id/todo` - Todo list management
- `/api/config` - Configuration management
- `/api/file` - File operations
- `/api/event` - SSE event stream

## Configuration

The development server is configured to proxy API requests through `proxy.conf.json`:

```json
{
  "/api": {
    "target": "http://localhost:3000",
    "secure": false,
    "changeOrigin": true
  }
}
```

## Technology Stack

- **Angular 19** - Progressive web framework
- **RxJS 7** - Reactive programming library
- **TypeScript 5** - Typed superset of JavaScript
- **SCSS** - CSS preprocessor
- **Server-Sent Events** - Real-time updates
- **HttpClient** - Modern HTTP client

## Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── header/          # Top navigation
│   │   ├── sidebar/         # Session list
│   │   ├── home/            # Landing page
│   │   ├── session-detail/  # Chat interface
│   │   └── message/         # Message renderer
│   ├── services/
│   │   ├── api.service.ts   # REST API client
│   │   ├── sse.service.ts   # SSE integration
│   │   └── state.service.ts # State management
│   ├── models/
│   │   ├── session.model.ts # Session types
│   │   ├── config.model.ts  # Config types
│   │   ├── file.model.ts    # File types
│   │   └── event.model.ts   # Event types
│   ├── app.component.ts     # Root component
│   ├── app.config.ts        # App configuration
│   └── app.routes.ts        # Route definitions
├── styles.scss              # Global styles
├── index.html               # HTML entry point
└── main.ts                  # Application bootstrap
```

## License

MIT
