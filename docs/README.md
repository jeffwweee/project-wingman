# Project Wingman

> Workspace-based AI assistant inspired by Clawdbot, with enhanced orchestration, tiered permissions, and restricted security.

## Overview

Wingman is not just an AI assistant—it's a **workspace** that manages projects, memory, skills, and agents. Unlike simple bridges, Wingman orchestrates specialized agents to handle complex tasks in parallel and sequential workflows.

**Key Differentiators from Clawdbot:**
- **Orchestrator pattern** - Spawns and coordinates agents rather than executing directly
- **Tiered permissions** - Autonomous, read-only, and elevated access levels
- **Restricted workspace** - Sandboxed execution with MCP whitelist
- **Multi-project** - Switch between projects with isolated memory
- **Parallel execution** - Multiple agents work simultaneously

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

## Documents

| Document | Description |
|----------|-------------|
| [PROJECT_CHARTER.md](./PROJECT_CHARTER.md) | Project overview, goals, stakeholders |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | **3-layer architecture, channels, orchestrator, workspace** |
| [MVP_REQUIREMENTS.md](./MVP_REQUIREMENTS.md) | **MVP scope, user stories, implementation phases** |
| [SKILLS_SCHEMA.md](./SKILLS_SCHEMA.md) | **Skill format specification** |
| [SECURITY.md](./SECURITY.md) | **Security model, permissions, MCP whitelist** |
| [USER_STORIES.md](./USER_STORIES.md) | Detailed user stories (legacy) |
| [GAP_ANALYSIS.md](./GAP_ANALYSIS.md) | tg-agent vs Wingman gap analysis |

## Quick Summary

**What:** Wingman is a workspace-based AI assistant that handles email, research, and productivity tasks through orchestrated agents.

**Key Features:**
- **3-Layer Architecture** - Channels → Orchestrator → Workspace
- **Unified Channels** - Telegram + Discord (MVP), more platforms future
- **Agent Orchestration** - Parallel and sequential agent execution
- **Skills System** - Markdown-defined, version-controllable skills
- **Email Intelligence** - Gmail/Outlook via forwarding + OAuth
- **Proactive Push** - Scheduled digests, reminders, monitoring
- **Tiered Permissions** - Autonomous, read-only, elevated
- **Restricted Security** - Workspace sandbox + MCP whitelist

## MVP Scope

**7 Phases, ~14 weeks:**

| Phase | Focus | Duration |
|-------|-------|----------|
| 1 | Workspace Foundation | 2 weeks |
| 2 | Channel Layer (Telegram) | 2 weeks |
| 3 | Orchestrator | 2 weeks |
| 4 | Core Agents | 2 weeks |
| 5 | Skills System | 2 weeks |
| 6 | Email Integration | 2 weeks |
| 7 | Permissions & Push | 2 weeks |

**See [MVP_REQUIREMENTS.md](./MVP_REQUIREMENTS.md) for details.**

## Status

**Phase:** Planning
**Next:** Begin workspace foundation implementation

## Comparison: Clawdbot vs Wingman

| Feature | Clawdbot | Wingman |
|---------|----------|---------|
| **Architecture** | Gateway pattern | Workspace + Orchestrator |
| **Execution** | Direct | Agent orchestration |
| **Parallelism** | Sequential | Parallel + Sequential |
| **Permissions** | None | Tiered access |
| **Security** | Open | Restricted + MCP whitelist |
| **Projects** | Single context | Multi-project switching |
| **Channels** | 8+ platforms | Telegram + Discord (MVP) → ... |

---

*Created: 2026-02-19*
*Updated: 2026-02-20*
