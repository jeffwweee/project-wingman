# Architecture: Wingman Workspace

## Overview

Wingman is a **workspace-based AI assistant** inspired by Clawdbot, with enhanced orchestration capabilities, tiered permissions, and restricted security model.

**Key Differentiators from Clawdbot:**
- **CLI-first design** - Uses Claude Code CLI (or compatible) instead of direct API calls
- **No API billing** - Users leverage existing CLI subscriptions (Claude Pro, etc.)
- **Tmux session management** - Main orchestrator + spawned subagent sessions
- **Handoff packet system** - Structured communication between orchestrator and subagents
- **Tiered permissions** - Autonomous, read-only, and elevated access levels
- **Restricted workspace** - Sandboxed execution with MCP whitelist
- **Project context** - Switch between projects with isolated memory

---

## 3-Layer Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      LAYER 1: CHANNELS                                   │
│  Unified interface across messaging platforms                            │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐           │
│  │Telegram │ │ Discord │ │WhatsApp │ │ iMessage│ │  Web    │           │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘           │
│       └───────────┴─────────┬──┴─────────┴───────────┘                 │
└─────────────────────────────┼───────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      LAYER 2: GATEWAY (Node.js)                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      GATEWAY CORE                                │   │
│  │  • Channel adapters (Telegram, Discord)                         │   │
│  │  • Inbox/Outbox file management                                 │   │
│  │  • Message formatting & chunking                                 │   │
│  │  • Tmux session management                                      │   │
│  │  • Reminder scheduler (timer-based, no LLM)                    │   │
│  │  • Cron scheduler (spawns CLI instances)                        │   │
│  │  • Result aggregation from subagents                            │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│         ┌────────────────────┼────────────────────┐                    │
│         │                    │                    │                     │
│         ▼                    ▼                    ▼                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐         │
│  │MAIN ORCHESTRATOR│  │  SUBAGENT CLI   │  │   CRON CLI      │         │
│  │ (tmux: claude)  │  │(tmux: agent-N)  │  │ (tmux: cron)    │         │
│  │                 │  │                 │  │                 │         │
│  │ • Interactive   │  │ • Parallel      │  │ • Scheduled     │         │
│  │ • Context-heavy │  │ • Task-specific │  │ • Digests       │         │
│  │ • Spawns agents │  │ • Handoff pkt   │  │ • Maintenance   │         │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘         │
│         │                    │                    │                     │
│         └────────────────────┼────────────────────┘                     │
│                              │                                          │
└──────────────────────────────┼──────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                LAYER 3: WORKSPACE (Restricted)                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      FILE SYSTEM                                 │   │
│  │  .wingman/        projects/        inbox/        research/      │   │
│  │  ├── skills/      ├── alpha/       ├── msgs/    └── 2026-02/   │   │
│  │  ├── memory/      ├── beta/        ├── handoffs/                │   │
│  │  ├── sessions/    └── ...          └── reminders/               │   │
│  │  └── config/                      outbox/                       │   │
│  │                                     ├── msgs/                    │   │
│  │                                     └── results/                 │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                   MEMORY LAYER                                   │   │
│  │  MEMORY.md        PREFERENCES.md     PERMISSIONS.md   STATE.json │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                MCP SERVERS (Whitelisted)                         │   │
│  │  • web-search (Brave)    • gmail         • outlook              │   │
│  │  • calendar             • [user-defined MCP servers]            │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Layer 1: Channels

Channels provide unified interface to messaging platforms. Each channel implements a common interface.

### Channel Interface

```typescript
interface Channel {
  // Identity
  name: 'telegram' | 'discord' | 'whatsapp' | 'imessage' | 'web';
  type: 'messaging' | 'collaboration';

  // Connection
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  // Messaging
  sendMessage(chatId: string, message: Message): Promise<void>;
  sendFile(chatId: string, file: FileAttachment): Promise<void>;
  sendTypingIndicator(chatId: string): Promise<void>;

  // Events
  onMessage(callback: (msg: IncomingMessage) => void): void;
  onReaction(callback: (reaction: Reaction) => void): void;

  // Formatting
  formatMarkdown(text: string): string;  // Platform-specific markdown
  chunkMessage(text: string): string[];  // Split long messages
}
```

### Channel Support Matrix

| Channel | MVP | Future | Notes |
|---------|-----|--------|-------|
| Telegram | ✅ | ✅ | Primary channel |
| Discord | ✅ | ✅ | Bot API |
| WhatsApp | ❌ | ✅ | Via Twilio or Baileys |
| iMessage | ❌ | ✅ | macOS only |
| Web Chat | ❌ | ✅ | Dashboard integration |

---

## Layer 2: Gateway / Orchestrator

The Gateway is a Node.js application that coordinates all components. It does **not** make LLM API calls directly.

### Gateway Responsibilities

```yaml
gateway:
  responsibilities:
    channel_management:
      - Connect to Telegram, Discord, etc.
      - Receive messages, write to inbox/messages/
      - Read from outbox/messages/, send to channels

    inbox_outbox:
      - Manage message queue files
      - Watch for new items
      - Clean up processed items

    tmux_management:
      - Start main orchestrator session
      - Spawn subagent sessions for parallel tasks
      - Spawn cron sessions for scheduled tasks
      - Monitor session health

    reminders:
      - Load reminders from inbox/reminders/
      - Manage in-memory timers
      - Persist state across restarts
      - Trigger at scheduled time (no LLM needed for simple reminders)

    cron_scheduling:
      - Schedule tasks (morning digest, etc.)
      - Spawn CLI instances at trigger time
      - Collect and deliver results
```

### CLI Session Management

```
┌─────────────────────────────────────────────────────────────┐
│                        TMUX SESSIONS                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  claude (Main Orchestrator)                         │    │
│  │  • Always running                                   │    │
│  │  • Watches inbox/messages/                          │    │
│  │  • Interactive conversation                         │    │
│  │  • Spawns subagents via handoff packets             │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  agent-001 (Subagent)                               │    │
│  │  • Spawned on demand                                │    │
│  │  • Reads handoff packet                             │    │
│  │  - Executes specific task                           │    │
│  │  • Writes result to outbox/results/                 │    │
│  │  • Terminates when complete                         │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  cron (Scheduled Tasks)                              │    │
│  │  • Spawned by gateway at scheduled time             │    │
│  │  • Reads handoff from inbox/handoffs/cron-*         │    │
│  │  • Generates digest, sends to outbox                │    │
│  │  • Terminates when complete                         │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Inbox/Outbox Communication

```
workspace/
├── inbox/
│   ├── messages/              # Incoming channel messages
│   │   └── 2026-02-20_001.json
│   │
│   ├── handoffs/              # Tasks for subagents
│   │   ├── task-001.json      # Created by main orchestrator
│   │   └── cron-digest.json   # Created by gateway scheduler
│   │
│   └── reminders/             # Pending reminders
│       └── reminder-001.json
│
├── outbox/
│   ├── messages/              # Outgoing to channels
│   │   └── 2026-02-20_001.md
│   │
│   └── results/               # Subagent results
│       └── task-001/
│           ├── output.md
│           └── status.json
│
└── state/
    ├── main-context.json      # Main orchestrator context
    └── handoff-001.json       # Active handoff packets
```

### Handoff Packet Format

When the main orchestrator spawns a subagent, it creates a handoff packet:

```json
{
  "task_id": "task-001",
  "task_type": "research",
  "created_at": "2026-02-20T10:00:00Z",
  "instructions": "Research AcmeCorp and provide a summary of their products",
  "context": {
    "workspace_path": "/home/user/wingman-workspace",
    "active_project": "alpha",
    "memory_summary": "User prefers bullet points...",
    "relevant_files": []
  },
  "input_paths": [],
  "output_path": "outbox/results/task-001/",
  "callback": true,
  "expires_at": "2026-02-20T11:00:00Z"
}
```

### Subagent Execution Flow

```
1. Main orchestrator determines task needs subagent
   │
2. Main orchestrator writes handoff packet to inbox/handoffs/
   │
3. Gateway detects new handoff, spawns subagent:
   │   tmux new-session -d -s agent-001 "claude --dangerously-skip-permissions"
   │
4. Subagent CLI starts, reads handoff packet
   │
5. Subagent executes task, writes to outbox/results/task-001/
   │
6. Subagent signals completion (writes status.json)
   │
7. Gateway detects completion:
   │   ├── Notifies main orchestrator (writes to inbox/messages/)
   │   └── Or sends result directly to channel
   │
8. Gateway terminates subagent session
```

### Agent Types

| Agent | Purpose | Trigger | Session |
|-------|---------|---------|---------|
| Main Orchestrator | Interactive chat, coordination | Always running | `claude` |
| Research Agent | Web research, analysis | On demand | `agent-N` |
| Digest Agent | Generate summaries, digests | Scheduled | `cron` |
| Email Agent | Email operations | On demand | `agent-N` |

---

## Reminders System

Reminders are handled by the Gateway without requiring LLM inference.

### Reminder Flow

```
User: "Remind me in 2 hours to review the PR"

1. Main orchestrator parses request, writes to inbox/reminders/:
   {
     "id": "reminder-001",
     "trigger_at": "2026-02-20T16:00:00Z",
     "message": "Review the PR",
     "channel": "telegram",
     "chat_id": "123456789",
     "type": "simple"
   }

2. Gateway loads reminder, sets in-memory timer

3. At trigger time:
   • Simple reminder → Gateway sends directly to channel
   • Complex reminder → Gateway writes to inbox for main orchestrator

4. Gateway sends: "⏰ Reminder: Review the PR"
```

### Reminder Types

| Type | Handler | Example |
|------|---------|---------|
| **Simple** | Gateway (no LLM) | "Remind me in 2 hours to call mom" |
| **Complex** | Main CLI | "Remind me tomorrow to draft an email to Sarah about the Q4 report" |
| **Recurring** | Gateway | "Remind me every Monday at 9am" |

### Reminder State Persistence

```json
// .wingman/sessions/reminders.json
{
  "active": [
    {
      "id": "reminder-001",
      "trigger_at": "2026-02-20T16:00:00Z",
      "message": "Review the PR",
      "channel": "telegram",
      "chat_id": "123456789",
      "status": "pending"
    }
  ],
  "completed": [],
  "last_checked": "2026-02-20T14:00:00Z"
}
```

---

## Cron Tasks

Scheduled tasks spawn dedicated CLI instances.

### Cron Configuration

```yaml
# .wingman/config/push.yaml
schedules:
  morning_digest:
    enabled: true
    cron: "0 8 * * *"      # 8am daily
    task_type: digest

  weekly_summary:
    enabled: true
    cron: "0 9 * * 1"      # Monday 9am
    task_type: summary
```

### Cron Execution Flow

```
1. Gateway scheduler triggers at 8am
   │
2. Gateway spawns dedicated CLI:
   │   tmux new-session -d -s cron-digest "claude --dangerously-skip-permissions"
   │
3. Gateway writes handoff to inbox/handoffs/cron-digest.json:
   {
     "task_id": "cron-digest-2026-02-20",
     "task_type": "digest",
     "instructions": "Generate morning digest with emails, tasks, and news",
     "context": {
       "memory_summary": "...",
       "yesterday_activity": "..."
     }
   }
   │
4. Cron CLI reads handoff, generates digest
   │
5. Cron CLI writes to outbox/results/cron-digest/
   │
6. Gateway reads result, sends to configured channel
   │
7. Gateway terminates cron session
```

---

## Layer 3: Workspace (Restricted)

The workspace is a sandboxed environment where all data, memory, and operations occur.

### Workspace Structure

```
wingman-workspace/
├── .wingman/                      # Wingman system files
│   ├── skills/                    # Skills system
│   │   ├── core/                  # Built-in skills
│   │   └── custom/                # User-added skills
│   │
│   ├── memory/                    # Persistent memory
│   │   ├── MEMORY.md              # Long-term memory
│   │   ├── PREFERENCES.md         # Learned preferences
│   │   └── PERMISSIONS.md         # Permission audit log
│   │
│   ├── sessions/                  # Session state
│   │   ├── main.json              # Main orchestrator state
│   │   ├── reminders.json         # Active reminders
│   │   └── agents/                # Subagent states
│   │
│   ├── agents/                    # Agent configurations
│   │
│   └── config/
│       ├── workspace.yaml         # Workspace settings
│       ├── channels.yaml          # Channel configurations
│       ├── mcp-whitelist.yaml     # Allowed MCP servers
│       ├── permissions.yaml       # Permission policies
│       └── push.yaml              # Scheduled tasks config
│
├── projects/                      # Project contexts
│   └── project-alpha/
│       ├── context.md
│       ├── tasks.json
│       └── memory.md
│
├── references/                    # Reference documents
│   ├── docs/
│   ├── best-practices/
│   └── knowledge/
│
├── inbox/                         # Incoming items
│   ├── messages/                  # From channels
│   ├── handoffs/                  # Tasks for subagents
│   └── reminders/                 # Pending reminders
│
├── outbox/                        # Outgoing items
│   ├── messages/                  # To channels
│   └── results/                   # Subagent results
│
├── state/                         # Handoff packets & context
│
├── drafts/                        # Work in progress
├── research/                      # Research outputs
├── archive/                       # Completed items
└── logs/                          # Activity logs
```

---

## Startup (init.sh)

```bash
#!/bin/bash

WORKSPACE="${WORKSPACE:-$HOME/wingman-workspace}"
GATEWAY_DIR="$WORKSPACE/gateway"

# Kill existing sessions
tmux kill-session -t claude 2>/dev/null
tmux kill-session -t cron 2>/dev/null

# Start main orchestrator
tmux new-session -d -s claude -c "$WORKSPACE"
tmux send-keys -t claude "claude" Enter

# Start gateway
cd "$GATEWAY_DIR"
npm run start &

echo "Wingman started!"
echo "  Main orchestrator: tmux attach -t claude"
echo "  Gateway: http://localhost:3000"
```

---

## Request Flow

### Interactive Message Flow

```
1. User sends message via Telegram
   │
2. Gateway receives → Writes to inbox/messages/
   │
3. Main CLI (tmux: claude) watches inbox
   │
4. Main CLI reads message, processes
   │
   ├── Simple response → Write to outbox/messages/
   │
   └── Complex task → Create handoff packet in inbox/handoffs/
                      → Gateway spawns subagent
                      → Subagent writes to outbox/results/
                      → Gateway aggregates, writes to outbox/messages/
   │
5. Gateway reads outbox/messages/
   │
6. Gateway sends to Telegram
```

### Reminder Flow

```
1. User: "Remind me in 2 hours to X"
   │
2. Main CLI parses → Writes to inbox/reminders/
   │
3. Gateway loads reminder, sets timer
   │
4. At trigger time:
   │
   ├── Simple → Gateway sends directly to channel
   │
   └── Complex → Gateway writes to inbox/messages/
                 → Main CLI processes
```

### Cron Flow

```
1. Gateway scheduler triggers at scheduled time
   │
2. Gateway spawns cron CLI session
   │
3. Gateway writes handoff packet
   │
4. Cron CLI executes task, writes result
   │
5. Gateway reads result, sends to channel
   │
6. Gateway terminates cron session
```

---

## Technical Stack

| Component | Technology |
|-----------|------------|
| Runtime | Node.js 22+ |
| Gateway | Fastify |
| LLM | Claude Code CLI (or Codex, GLM CLI, etc.) |
| Session Management | tmux |
| Channels | grammY (Telegram), discord.js (Discord) |
| State | File-based (.md, .json, .yaml) |
| Scheduling | node-cron |

---

## Security Model

### Workspace Isolation

- All file operations confined to workspace directory
- Sandbox validates paths before operations
- No arbitrary code execution
- Network access only via whitelisted MCP servers

### Permission Enforcement

- Autonomous tier: Memory, bot email, configured channels
- Read-only tier: User email (labeled), calendar read
- Elevated tier: Send as user, calendar write (requires approval)

### MCP Whitelist

- Only pre-approved MCP servers allowed
- Custom servers require manual configuration
- Rate limiting per server

---

## Multi-LLM Support

Wingman's CLI-based architecture supports any CLI-based LLM:

| CLI | Configuration |
|-----|---------------|
| Claude Code | Default |
| Codex (OpenAI) | Configure in workspace.yaml |
| GLM CLI | Configure in workspace.yaml |
| Local (Ollama) | Configure in workspace.yaml |

```yaml
# .wingman/config/workspace.yaml
cli:
  main:
    command: "claude"           # Main orchestrator
    args: []

  subagent:
    command: "claude"           # Subagents (can differ)
    args: ["--dangerously-skip-permissions"]

  cron:
    command: "claude"           # Scheduled tasks
    args: ["--dangerously-skip-permissions"]
```

---

## References

- [PROJECT_CHARTER.md](./PROJECT_CHARTER.md) - Project overview
- [MVP_REQUIREMENTS.md](./MVP_REQUIREMENTS.md) - MVP scope
- [SKILLS_SCHEMA.md](./SKILLS_SCHEMA.md) - Skill format specification
- [SECURITY.md](./SECURITY.md) - Security model details
- [tg-agent](../../tg-agent/) - Reference implementation for Telegram bridge
