# Wingman

> Workspace-based AI assistant inspired by Clawdbot, with enhanced orchestration, tiered permissions, and restricted security.

## Overview

Wingman is not just an AI assistant—it's a **workspace** that manages projects, memory, skills, and agents. Unlike simple bridges, Wingman orchestrates specialized agents to handle complex tasks in parallel and sequential workflows.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 1: CHANNELS                                              │
│  Telegram + Discord (MVP) → WhatsApp/iMessage (Future)          │
└─────────────────────────────┬───────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 2: ORCHESTRATOR                                          │
│  Message routing • Agent spawning • Permissions • Skills        │
└─────────────────────────────┬───────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 3: WORKSPACE (Restricted)                                │
│  Memory • Projects • Inbox • Research • Skills • MCP Whitelist  │
└─────────────────────────────────────────────────────────────────┘
```

## Key Features

- **3-Layer Architecture** - Channels → Orchestrator → Workspace
- **Unified Channels** - Telegram + Discord (MVP)
- **Agent Orchestration** - Parallel and sequential execution
- **Skills System** - Markdown-defined, version-controllable
- **Email Intelligence** - Gmail/Outlook via forwarding + OAuth
- **Proactive Push** - Scheduled digests, reminders
- **Tiered Permissions** - Autonomous, read-only, elevated
- **Restricted Security** - Workspace sandbox + MCP whitelist

## Directory Structure

```
project-wingman/                 # Development repository
├── wingman/                     # Workspace (users download this)
│   ├── gateway/                 # Gateway application
│   │   ├── src/
│   │   │   ├── channels/        # Telegram, Discord
│   │   │   ├── orchestrator/    # Core logic
│   │   │   ├── agents/          # Email, research, digest
│   │   │   ├── skills/          # Skills system
│   │   │   ├── permissions/     # Permission enforcement
│   │   │   ├── memory/          # Memory operations
│   │   │   ├── mcp/             # MCP integration
│   │   │   └── push/            # Proactive push
│   │   └── config/
│   │
│   ├── .wingman/                # Workspace config
│   │   ├── skills/              # Skills (core + custom)
│   │   ├── memory/              # MEMORY.md, STATE.json
│   │   ├── agents/              # Agent configs
│   │   └── config/              # Workspace settings
│   │
│   ├── projects/                # Project contexts
│   ├── references/              # User reference docs
│   ├── inbox/                   # Incoming items
│   ├── drafts/                  # Work in progress
│   ├── research/                # Research outputs
│   ├── archive/                 # Completed items
│   └── logs/                    # Activity logs
│
├── docs/                        # Project documentation
│   ├── ARCHITECTURE.md
│   ├── MVP_REQUIREMENTS.md
│   ├── SKILLS_SCHEMA.md
│   └── SECURITY.md
│
└── README.md
```

## MVP Scope

**7 Phases, ~14 weeks:**

| Phase | Focus | Duration |
|-------|-------|----------|
| 1 | Workspace Foundation | 2 weeks |
| 2 | Channel Layer (Telegram + Discord) | 2 weeks |
| 3 | Orchestrator | 2 weeks |
| 4 | Core Agents | 2 weeks |
| 5 | Skills System | 2 weeks |
| 6 | Email Integration | 2 weeks |
| 7 | Permissions & Push | 2 weeks |

## Comparison: Clawdbot vs Wingman

| Feature | Clawdbot | Wingman |
|---------|----------|---------|
| Architecture | Gateway pattern | Workspace + Orchestrator |
| Execution | Direct | Agent orchestration |
| Parallelism | Sequential | Parallel + Sequential |
| Permissions | None | Tiered access |
| Security | Open | Restricted + MCP whitelist |
| Projects | Single context | Multi-project switching |
| Channels | 8+ platforms | Telegram + Discord (MVP) |

## Documentation

| Document | Description |
|----------|-------------|
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md) | 3-layer architecture details |
| [MVP_REQUIREMENTS.md](./docs/MVP_REQUIREMENTS.md) | MVP scope and user stories |
| [SKILLS_SCHEMA.md](./docs/SKILLS_SCHEMA.md) | Skill format specification |
| [SECURITY.md](./docs/SECURITY.md) | Security model |

## Getting Started

```bash
# Clone the repository
git clone https://github.com/jeffwweee/project-wingman.git

# Copy workspace to your preferred location
cp -r project-wingman/wingman ~/wingman-workspace
cd ~/wingman-workspace

# Install dependencies (when available)
cd gateway && npm install

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Start gateway
npm run start
```

## Requirements

- Node.js 22+
- Claude API key (Anthropic)
- Telegram Bot Token
- Discord Bot Token (optional)

## Status

**Phase:** Planning
**Next:** Workspace Foundation implementation

## License

MIT

## Acknowledgments

- [Clawdbot](https://clawd.bot) - Architecture inspiration
- [Anthropic](https://anthropic.com) - Claude API

---

*Created: 2026-02-20*
