# Overview

This is a Mastra-based agent automation platform built for Replit. The application enables users to create AI-powered workflows and agents that can be triggered via webhooks (Telegram, Slack) or time-based events. It leverages the Mastra framework for agent orchestration, Inngest for durable workflow execution, and supports multiple storage backends (PostgreSQL, LibSQL) for memory and state persistence.

The system is designed to build conversational AI automations with features like multi-turn interactions, memory management, tool integration, and human-in-the-loop capabilities. It includes a custom Replit Playground UI for workflow visualization and testing.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Framework

**Mastra Framework**: The application is built on Mastra v0.20.0, which provides the foundational abstractions for agents, workflows, tools, and memory management. Mastra uses a TypeScript-first approach with ES2022 module resolution and strict type checking.

**Agent Architecture**: Agents are defined using the `Agent` class with configurable instructions, models (via AI SDK), tools, and memory. The system supports both legacy (v1) and modern (v5) AI SDK integration patterns. Legacy methods (`generateLegacy`, `streamLegacy`) are preserved for backward compatibility with the Replit Playground UI.

**Workflow Engine**: Workflows are graph-based executions defined using `createWorkflow` and `createStep`. They support:
- Sequential execution (`.then()`)
- Parallel execution (`.parallel()`)
- Conditional branching (`.branch()`)
- Data mapping between steps (`.map()`)
- Suspend/resume for human-in-the-loop patterns
- Retry mechanisms at workflow and step levels

**Agent Networks**: Multi-agent coordination is handled through routing agents that delegate tasks to specialized agents, workflows, or tools based on LLM reasoning and descriptions.

## Memory System

**Two-Tier Scoping**: Memory operates at two levels:
- Thread-scoped: Isolated per conversation thread (default)
- Resource-scoped: Persists across threads for the same user/entity

**Memory Types**:
1. **Conversation History**: Last N messages from current thread (configurable via `lastMessages`)
2. **Semantic Recall**: RAG-based vector search for retrieving relevant past messages
3. **Working Memory**: Persistent structured data (Markdown or Zod schema) that maintains context across interactions

**Storage Adapters**: Pluggable storage layer supporting:
- LibSQL (local/remote)
- PostgreSQL (with pgvector extension)
- Upstash (Redis + Vector)

Memory processors (e.g., `TokenLimiter`) can transform retrieved messages before adding them to context windows.

## Execution Layer

**Inngest Integration**: The system uses Inngest for durable workflow execution with:
- Step memoization (completed steps aren't re-executed on retry)
- Real-time monitoring via publish-subscribe
- Automatic retry and resume capabilities
- Development mode with local Inngest server at `localhost:8288`

**Snapshot System**: Workflow state is captured as serializable snapshots containing:
- Current step states and outputs
- Execution paths and retry attempts
- Suspend/resume metadata
- Full context for resuming from exact points

Snapshots enable suspend/resume patterns and are persisted to configured storage.

**Streaming Architecture**: Supports real-time incremental responses:
- Text streaming from LLMs (chunked output)
- Event-based streaming (start, text-delta, tool-call, tool-result, finish, step events)
- Tool streaming (tools can write to streams during execution)
- Workflow streaming (steps can emit custom events via `writer`)

## Tool System

**Tool Definition**: Tools are type-safe functions created with `createTool`, defining:
- `inputSchema` and `outputSchema` (Zod-based)
- `execute` function with access to context, abort signals, and writers
- Descriptions for LLM reasoning

Tools can be:
- Called by agents during reasoning
- Composed directly as workflow steps
- Used in agent networks

**Abort Signal Propagation**: AbortSignals from parent calls are forwarded to tool executions for cancellation support.

## Trigger System

**Webhook Triggers**: Custom webhook handlers in `src/triggers/` for third-party integrations:
- Telegram: `/webhooks/telegram/action` endpoint
- Slack: Message channel monitoring
- Pattern: `registerApiRoute` creates Hono-based HTTP handlers that validate payloads and invoke workflows/agents

**API Routes**: The system uses Hono for HTTP routing with middleware support and context-aware handlers (access to Mastra instance via `c.get("mastra")`).

## Guardrails & Processors

**Input/Output Processors**: Chain of responsibility pattern for content moderation, transformation, and security:
- `ModerationProcessor`: Content filtering with configurable categories and thresholds
- Applied before (`inputProcessors`) or after (`outputProcessors`) LLM interactions

**Memory Processors**: Transform messages retrieved from memory before adding to context (e.g., `TokenLimiter` for context window management).

## Model Routing

**Provider Abstraction**: Unified interface to 803+ models across 47+ providers via simple string format (`"provider/model-name"`). Auto-detects environment variables for API keys (e.g., `OPENAI_API_KEY`).

**Model Fallbacks**: Application-level provider switching for fault tolerance (minimizes latency compared to API gateways).

**Supported Providers**: OpenAI, Anthropic, Google, xAI, DeepSeek, Groq, Mistral, OpenRouter, and more.

## Logging

**Custom Logger**: Production logging uses a custom `ProductionPinoLogger` extending `MastraLogger`:
- Structured JSON logging with Pino
- ISO timestamp formatting
- Configurable log levels (DEBUG, INFO, WARN, ERROR)
- Custom formatters for level labels

## Deployment

**Build System**: Uses Mastra CLI for building:
- `mastra dev`: Development mode
- `mastra build`: Production builds
- Output in `.mastra/output/` with OpenTelemetry instrumentation

**Runtime Requirements**: Node.js >=20.9.0, ES modules, TypeScript 5.9+

**Replit Playground**: Custom UI for workflow visualization and testing (separate from standard Mastra Playground). Requires legacy agent methods for compatibility.

# External Dependencies

## AI Services
- **OpenAI**: Primary LLM provider (GPT-4o, GPT-4o-mini) - requires `OPENAI_API_KEY`
- **Anthropic**: Alternative LLM provider (Claude models) - requires `ANTHROPIC_API_KEY`
- **OpenRouter**: Multi-provider gateway - `@openrouter/ai-sdk-provider`
- **AI SDK**: Vercel AI SDK v4.3.16 for model interactions and streaming

## Infrastructure Services
- **Inngest**: Durable workflow execution platform
  - Development: `localhost:8288`
  - Production: Configured via environment
  - Real-time updates via `@inngest/realtime`

## Storage & Databases
- **PostgreSQL**: Optional storage backend with pgvector extension
  - Requires `DATABASE_URL` environment variable
  - Package: `@mastra/pg`
- **LibSQL**: Default lightweight storage (local/remote)
  - Package: `@mastra/libsql`
  - File-based or remote URL configuration
- **Upstash**: Redis and Vector storage alternative
  - Requires `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
  - Requires `UPSTASH_VECTOR_REST_URL`, `UPSTASH_VECTOR_REST_TOKEN`

## Communication Platforms
- **Telegram Bot API**: Webhook-based message handling
  - Requires `TELEGRAM_BOT_TOKEN`
  - Endpoint: `/webhooks/telegram/action`
- **Slack**: Web API integration for message handling
  - Package: `@slack/web-api`
  - Requires workspace-specific credentials
- **WhatsApp Business API**: Message sending via Graph API
  - Requires `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_BUSINESS_PHONE_NUMBER_ID`
  - Optional: `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_API_VERSION`

## Search & External APIs
- **Exa**: Search API integration (`exa-js` package)
- **Weather APIs**: Example integration for weather data (`wttr.in`)

## Development Tools
- **TypeScript**: v5.9.3 with strict mode
- **Zod**: Schema validation (v3.25.76)
- **Pino**: Structured logging (v9.9.4)
- **Prettier**: Code formatting (v3.6.2)
- **tsx**: TypeScript execution (v4.20.3)
- **dotenv**: Environment variable management (v17.2.0)

## Observability
- **OpenTelemetry**: Distributed tracing and instrumentation
  - Auto-instrumentation for Node.js
  - OTLP exporters (gRPC and HTTP)
  - Integrated in `.mastra/output/` build artifacts

## MCP (Model Context Protocol)
- **@mastra/mcp**: Integration package for MCP servers
- Enables external context provision to agents