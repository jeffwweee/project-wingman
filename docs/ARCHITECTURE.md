# Architecture: Wingman Workspace

## Overview

Wingman is a **workspace-based AI assistant** inspired by Clawdbot, with enhanced orchestration capabilities, tiered permissions, and restricted security model.

**Key Differentiators from Clawdbot:**
- **Orchestrator pattern** - Wingman spawns and coordinates agents rather than executing directly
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
│                 LAYER 2: GATEWAY / ORCHESTRATOR                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      ORCHESTRATOR CORE                           │   │
│  │  • Message routing across channels                               │   │
│  │  • Session management (per channel, per user)                   │   │
│  │  • Project context loading & switching                          │   │
│  │  • Task decomposition into agent tasks                          │   │
│  │  • Agent spawning (parallel & sequential)                       │   │
│  │  • Result aggregation & response formatting                     │   │
│  │  • Permission enforcement                                        │   │
│  │  • Skill loading & execution                                     │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│         ┌────────────────────┼────────────────────┐                    │
│         │                    │                    │                     │
│         ▼                    ▼                    ▼                     │
│  ┌─────────────┐      ┌─────────────┐      ┌─────────────┐            │
│  │     LLM     │      │   AGENTS    │      │   SKILLS    │            │
│  │  (Claude)   │      │             │      │             │            │
│  │             │      │ • email     │      │ • core      │            │
│  │ • Sonnet    │      │ • research  │      │ • custom    │            │
│  │ • Opus      │      │ • digest    │      │ • community │            │
│  │ • Haiku     │      │ • analytics │      │             │            │
│  └─────────────┘      └─────────────┘      └─────────────┘            │
│         │                    │                    │                    │
│         └────────────────────┼────────────────────┘                    │
│                              │                                          │
└──────────────────────────────┼──────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                LAYER 3: WORKSPACE (Restricted)                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      FILE SYSTEM                                 │   │
│  │  .wingman/        projects/        inbox/        research/      │   │
│  │  ├── skills/      ├── alpha/       ├── emails/   └── 2026-02/  │   │
│  │  ├── memory/      ├── beta/        └── tasks/                   │   │
│  │  ├── agents/      └── ...                                       │   │
│  │  └── config/                                                     │   │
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

// Message chunking configuration
interface ChunkingConfig {
  maxLength: number;           // Platform limit (Telegram: 4096, Discord: 2000)
  preserveCodeBlocks: boolean; // Don't split inside code blocks
  preserveTables: boolean;     // Don't split inside tables
  overlapLines: number;        // Lines to repeat at chunk boundaries for context
}

interface IncomingMessage {
  channelId: string;
  chatId: string;
  userId: string;
  content: string | Buffer;
  type: 'text' | 'photo' | 'document' | 'voice';
  replyTo?: string;
  timestamp: Date;
}

interface Message {
  text: string;
  parseMode?: 'markdown' | 'html' | 'plain';
  replyMarkup?: InlineKeyboard;
  replyTo?: string;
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

### Message Chunking Strategy

Different platforms have different message length limits:

| Platform | Max Length | Notes |
|----------|------------|-------|
| Telegram | 4096 chars | Including Markdown formatting |
| Discord | 2000 chars | Per message |
| WhatsApp | 4096 chars | Via API |

**Chunking Rules:**

1. **Preserve Code Blocks** - Never split inside ```code blocks```
2. **Preserve Tables** - Keep tables intact across chunks
3. **Split at Boundaries** - Prefer splitting at paragraph breaks
4. **Add Continuation Markers** - Indicate when message continues
5. **Context Overlap** - Repeat header/context at chunk start

**Implementation:**

```typescript
class MessageChunker {
  chunk(text: string, maxLength: number): string[] {
    // 1. If within limit, return as-is
    if (text.length <= maxLength) return [text];

    // 2. Identify protected regions (code blocks, tables)
    const protectedRegions = this.findProtectedRegions(text);

    // 3. Find safe split points (paragraph breaks, outside protected)
    const splitPoints = this.findSplitPoints(text, maxLength, protectedRegions);

    // 4. Split and add continuation markers
    return this.splitWithMarkers(text, splitPoints);
  }

  private findProtectedRegions(text: string): Region[] {
    // Find ```code blocks``` and tables
  }

  private findSplitPoints(text: string, maxLen: number, protected: Region[]): number[] {
    // Find paragraph breaks that don't intersect protected regions
  }

  private splitWithMarkers(text: string, points: number[]): string[] {
    // Split and add "📄 Continued..." markers
  }
}
```

**Chunk Output Example:**

```
Chunk 1:
...content...
📄 Continued in next message...

Chunk 2:
📄 Continued from previous...
...content...
```

### Event Ingestion (Email Forwarding)

For email events, Wingman uses **forwarding-based ingestion**:

```
User's Gmail/Outlook
    │
    ├── Filter: "Label:Wingman" → Auto-forward to bot email
    │
    └── Manual: User forwards email to bot email

Bot Email (wingman@yourdomain.com)
    │
    └── Gateway receives → Creates inbox item → Triggers email-agent
```

**Setup Guide for Users:**
```
Gmail:
  Settings > Filters > Create filter >
  Has the words: label:Wingman >
  Forward to: wingman@yourdomain.com

Outlook:
  Settings > Rules > Create rule >
  Condition: Category is "Wingman" >
  Action: Forward to wingman@yourdomain.com
```

---

## Layer 2: Gateway / Orchestrator

The Orchestrator is Wingman's brain. It doesn't execute tasks directly—it spawns and coordinates agents.

### Orchestrator Responsibilities

```yaml
orchestrator:
  responsibilities:
    - message_routing: Route incoming messages to appropriate handlers
    - session_management: Maintain context per channel/user
    - project_switching: Load/unload project contexts
    - task_decomposition: Break complex requests into agent tasks
    - agent_coordination: Spawn, monitor, and coordinate agents
    - permission_enforcement: Check permissions before actions
    - skill_execution: Load and execute skills
    - result_aggregation: Combine results from multiple agents
```

### Agent Spawning Patterns

#### Parallel Execution
```yaml
# Example: Draft email with embedded analytics
task: "Send monthly report to sarah@company.com"

orchestration:
  parallel:
    - agent: email-agent
      task: "draft email with placeholders"
      output: drafts/monthly_report.md

    - agent: analytics-agent
      task: "generate monthly metrics"
      output: reports/metrics_feb.md

  sequential:
    - wait_for: [email-agent, analytics-agent]
    - agent: email-agent
      task: "attach report and finalize draft"
      input:
        - drafts/monthly_report.md
        - reports/metrics_feb.md
```

#### Sequential Execution
```yaml
# Example: Research competitor
task: "Research AcmeCorp and summarize findings"

orchestration:
  sequential:
    - agent: research-agent
      task: "gather information about AcmeCorp"
      output: research/acmecorp_raw.md

    - agent: digest-agent
      task: "summarize research findings"
      input: research/acmecorp_raw.md
      output: research/acmecorp_summary.md
```

### Agent Types

| Agent | Purpose | MCP Access | Skills |
|-------|---------|------------|--------|
| email-agent | Email read/write/send | gmail, outlook | email-read, email-draft, email-send |
| research-agent | Web research, analysis | web-search | web-search, competitive-intel |
| digest-agent | Generate summaries | gmail, outlook, web-search | digest, summarize |
| analytics-agent | Metrics and reports | gmail, analytics | metrics-summary, trend-analysis |
| file-agent | File operations | filesystem (workspace only) | export, convert |

### Permission Tiers

```yaml
permissions:
  # Tier 1: AUTONOMOUS (No Approval Needed)
  autonomous:
    - bot_email:          # Bot's own email account
        read: true
        write: true
        send: true
    - memory:             # Memory layer files
        read: true
        write: true
    - channels:           # Configured messaging channels
        send: true
        receive: true
    - web_research:       # Allowed MCP search servers
        search: true

  # Tier 2: READ-ONLY (Configured Once)
  readonly:
    - user_email:
        gmail: "label:Wingman"
        outlook: "folder:Wingman"
    - calendar:
        read: true

  # Tier 3: ELEVATED (Per-Action Approval)
  elevated:
    - send_email_as_user:
        require_approval: true
        timeout: 5m
    - calendar_write:
        require_approval: true
        timeout: 10m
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
│   │   │   ├── communication/
│   │   │   │   ├── email-read.md
│   │   │   │   ├── email-draft.md
│   │   │   │   └── email-send.md
│   │   │   ├── research/
│   │   │   │   ├── web-search.md
│   │   │   │   └── competitive-intel.md
│   │   │   ├── productivity/
│   │   │   │   ├── digest.md
│   │   │   │   └── summarize.md
│   │   │   └── analytics/
│   │   │       └── metrics.md
│   │   └── custom/                # User-added skills
│   │
│   ├── memory/                    # Persistent memory
│   │   ├── MEMORY.md              # Long-term memory
│   │   ├── PREFERENCES.md         # Learned preferences
│   │   └── PERMISSIONS.md         # Permission audit log
│   │
│   ├── agents/                    # Agent configurations
│   │   ├── email-agent.yaml
│   │   ├── research-agent.yaml
│   │   ├── digest-agent.yaml
│   │   └── analytics-agent.yaml
│   │
│   └── config/
│       ├── workspace.yaml         # Workspace settings
│       ├── channels.yaml          # Channel configurations
│       ├── mcp-whitelist.yaml     # Allowed MCP servers
│       └── permissions.yaml       # Permission policies
│
├── projects/                      # Project contexts
│   ├── project-alpha/
│   │   ├── context.md             # Project context
│   │   ├── tasks.json             # Task tracking
│   │   ├── memory.md              # Project-specific memory
│   │   └── config.yaml            # Project settings
│   └── project-beta/
│
├── references/                    # User reference documents
│   ├── docs/                      # Core documentation
│   │   ├── brand-guidelines.md
│   │   ├── product-spec.md
│   │   └── api-reference.md
│   ├── best-practices/            # Best practices & conventions
│   │   ├── coding-standards.md
│   │   ├── git-workflow.md
│   │   └── email-templates.md
│   └── knowledge/                 # Domain knowledge
│       ├── glossary.md
│       ├── competitors.md
│       └── market-insights.md
│
├── inbox/                         # Incoming items
│   ├── emails/                    # Forwarded emails
│   │   └── 2026-02-20_*.json
│   └── tasks/                     # Extracted tasks
│       └── task_*.json
│
├── drafts/                        # Work in progress
│   └── email_*.md
│
├── research/                      # Research outputs
│   └── 2026-02/
│       └── competitor-analysis.md
│
├── archive/                       # Completed items
│
└── logs/                          # Activity logs
    └── 2026-02/
        └── activity.log
```

### Memory Layer

Memory is stored as Markdown files for human-readability and version control.

#### MEMORY.md Template

```markdown
# Wingman Memory

## User Profile
- Name: [User Name]
- Role: [Roles]
- Timezone: [TZ]
- Preferred tone: [Tone]

## Communication Style
- Email sign-off: "Best, [Name]"
- Format: bullet points > paragraphs
- Always include: TL;DR

## Known Contacts
| Name | Email | Priority | Notes |
|------|-------|----------|-------|
| Sarah | sarah@company.com | High | Client |
| Boss | boss@company.com | Urgent | Manager |

## Active Grants
| Scope | Granted | Expires |
|-------|---------|---------|
| calendar.read | 2026-02-20 | Permanent |
| gmail.send_as_user | 2026-02-20 10:00 | 1h |

## Research History
- 2026-02-20: Competitor analysis - AcmeCorp
```

#### STATE.json Template

```json
{
  "last_updated": "2026-02-20T10:30:00Z",
  "active_project": "project-alpha",
  "active_session": {
    "channel": "telegram",
    "chat_id": "123456789"
  },
  "pending_tasks": [],
  "active_grants": [
    {
      "scope": "gmail.send_as_user",
      "granted_at": "2026-02-20T10:00:00Z",
      "expires_at": "2026-02-20T11:00:00Z"
    }
  ],
  "stats": {
    "emails_processed": 47,
    "emails_sent": 12,
    "research_queries": 5
  }
}
```

### MCP Server Whitelist

Wingman restricts external access to whitelisted MCP servers only.

```yaml
# .wingman/config/mcp-whitelist.yaml
mcp_servers:
  # Core - Always allowed
  web-search:
    enabled: true
    provider: brave
    rate_limit: 20/hour

  # Email providers
  gmail:
    enabled: true
    scopes: [gmail.readonly, gmail.send, gmail.labels]

  outlook:
    enabled: true
    scopes: [Mail.Read, Mail.Send]

  calendar:
    enabled: false  # User enables when needed

  # Custom MCP servers (user-defined)
  custom:
    - name: my-custom-server
      enabled: false
      requires_approval: true
```

---

## Proactive Push System

Wingman can send proactive messages (inspired by Clawdbot's killer feature).

### Push Types

| Type | Trigger | Example |
|------|---------|---------|
| **Scheduled** | Cron expression | Morning digest at 8am |
| **Event-based** | Incoming forwarded email | "New email from boss" |
| **Reminder** | User-set timer | "Remind me in 2 hours" |
| **Monitoring** | Periodic check | "Website is down" |

### Configuration

```yaml
# .wingman/config/push.yaml
proactive:
  schedules:
    morning_digest:
      enabled: true
      cron: "0 8 * * *"
      channel: telegram
      task: "generate morning digest"

    weekly_summary:
      enabled: true
      cron: "0 9 * * 1"  # Monday 9am
      channel: telegram
      task: "generate weekly summary"

  reminders:
    enabled: true
    default_channel: telegram

  monitoring:
    enabled: false  # User enables when needed
    checks: []
```

---

## Request Flow

### Incoming Message Flow

```
1. User sends message via Telegram
   │
2. Channel receives → Converts to IncomingMessage
   │
3. Orchestrator receives
   │
   ├── Check session (load context)
   ├── Check permissions
   ├── Load active project
   └── Determine intent
   │
4. Decompose into tasks
   │
   ├── Simple task → Single agent
   └── Complex task → Multiple agents (parallel/sequential)
   │
5. Spawn agent(s)
   │
   ├── Agent reads from workspace
   ├── Agent uses whitelisted MCP servers
   └── Agent writes to workspace
   │
6. Aggregate results
   │
7. Format response for channel
   │
8. Send via channel
```

### Permission Request Flow

```
1. Agent needs elevated permission
   │
2. Orchestrator creates permission request
   ┌─────────────────────────────────────┐
   │ REQUEST_ID: perm_abc123             │
   │ ACTION: send_email_as_user          │
   │ SCOPE: gmail.send                   │
   │ DETAILS:                            │
   │   to: sarah@company.com             │
   │   subject: Monthly Report           │
   │ EXPIRES: 5 minutes                  │
   └─────────────────────────────────────┘
   │
3. Notify user via default channel
   │
   ├── /approve perm_abc123 (once)
   ├── /approve perm_abc123 1h
   ├── /deny perm_abc123
   └── Timeout → Auto-deny
   │
4. Execute or abort
   │
5. Log to PERMISSIONS.md
```

---

## Technical Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 22+ / Bun |
| Gateway | Fastify |
| LLM | Claude API (via Anthropic) |
| Channels | grammY (Telegram), discord.js (Discord) |
| Email | Gmail API, Microsoft Graph API |
| State | File-based (.md, .json, .yaml) |
| Scheduling | node-cron |
| File Export | PDFKit, marked |

---

## Security Model

### Workspace Isolation

- Agents can only access files within workspace directory
- No arbitrary code execution
- No network access except via whitelisted MCP servers

### Permission Enforcement

- All elevated actions require explicit approval
- Grants have expiration times
- All actions logged to PERMISSIONS.md

### MCP Whitelist

- Only pre-approved MCP servers can be used
- Custom servers require manual approval
- Rate limiting per server

---

## References

- [PROJECT_CHARTER.md](./PROJECT_CHARTER.md) - Project overview
- [MVP_REQUIREMENTS.md](./MVP_REQUIREMENTS.md) - MVP scope
- [SKILLS_SCHEMA.md](./SKILLS_SCHEMA.md) - Skill format specification
- [SECURITY.md](./SECURITY.md) - Security model details
- [Clawdbot](https://clawd.bot) - Inspiration source
