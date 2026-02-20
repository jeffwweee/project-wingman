# MVP Requirements: Wingman Workspace

## Document Info

| Field | Value |
|-------|-------|
| Version | 2.0 |
| Created | 2026-02-19 |
| Updated | 2026-02-20 |
| Status | Draft |
| Author | Jeff |

---

## 1. Executive Summary

**Wingman** is a **workspace-based AI assistant** inspired by Clawdbot, with enhanced orchestration, tiered permissions, and restricted security. Unlike a simple bridge, Wingman is a full workspace that manages projects, memory, skills, and agents.

### Key Differentiators

| Feature | Clawdbot | Wingman |
|---------|----------|---------|
| **Architecture** | Gateway pattern | Workspace + Orchestrator + Agents |
| **Execution** | Direct execution | Spawns specialized agents |
| **Parallelism** | Sequential | Parallel + Sequential |
| **Permissions** | None | Tiered (autonomous/read/elevated) |
| **Security** | Open | Restricted workspace + MCP whitelist |
| **Projects** | Single context | Multi-project with switching |

### MVP Goals

1. **Workspace Foundation** - File-based workspace with memory, projects, and config
2. **Channel Layer** - Unified messaging via Telegram (Discord in v1.0)
3. **Orchestrator** - Task decomposition and agent coordination
4. **Core Agents** - Email, Research, Digest agents
5. **Skills System** - Core skills loaded from workspace
6. **Permissions** - Tiered access with approval workflow
7. **Proactive Push** - Scheduled digests and reminders

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 1: CHANNELS                                              │
│  Telegram (MVP) → Discord (v1.0) → WhatsApp/iMessage (Future)  │
└─────────────────────────────┬───────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 2: ORCHESTRATOR                                          │
│  • Message routing    • Agent spawning (parallel/sequential)   │
│  • Session management • Permission enforcement                  │
│  • Project switching  • Skill execution                         │
└─────────────────────────────┬───────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  LAYER 3: WORKSPACE (Restricted)                                │
│  .wingman/  │  projects/  │  inbox/  │  research/  │  logs/    │
│  Memory     │  Context    │  Queue   │  Output     │  Audit    │
│  Skills     │  Tasks      │  Tasks   │  Reports    │  Activity │
│  Agents     │  Memory     │          │             │           │
│  Config     │             │          │             │           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Scope Definition

### 3.1 In Scope (MVP)

#### A. Workspace Foundation

| Feature | Description | Priority |
|---------|-------------|----------|
| Workspace structure | Standard directory layout | **Must** |
| Memory layer | MEMORY.md, PREFERENCES.md, STATE.json | **Must** |
| Project contexts | projects/{name}/ with context, tasks, memory | **Must** |
| Project switching | /project use <name> command | **Must** |
| Config files | YAML configuration for all settings | **Must** |

#### B. Channel Layer

| Feature | Description | Priority |
|---------|-------------|----------|
| Channel abstraction | Common interface for all platforms | **Must** |
| Telegram channel | Full support (text, files, inline keyboards) | **Must** |
| Discord channel | Bot API integration | **Must** |
| Message formatting | Platform-specific markdown | **Must** |
| Message chunking | Split long messages automatically (4096 char limit for Telegram) | **Must** |
| Code block handling | Properly split code blocks without breaking syntax | **Must** |
| Markdown preservation | Maintain formatting across chunks | **Must** |

#### C. Orchestrator

| Feature | Description | Priority |
|---------|-------------|----------|
| Message routing | Route incoming messages to handlers | **Must** |
| Session management | Per-channel, per-user context | **Must** |
| Task decomposition | Break complex requests into agent tasks | **Must** |
| Agent spawning | Spawn agents (parallel & sequential) | **Must** |
| Result aggregation | Combine results from multiple agents | **Must** |
| Permission enforcement | Check permissions before actions | **Must** |

#### D. Core Agents

| Agent | Capabilities | Priority |
|-------|--------------|----------|
| email-agent | Read/draft/send emails via Gmail/Outlook | **Must** |
| research-agent | Web search and analysis | **Must** |
| digest-agent | Generate summaries and digests | **Must** |
| file-agent | Export, convert, manage files | Should |
| analytics-agent | Metrics and reports | Could |

#### E. Skills System

| Feature | Description | Priority |
|---------|-------------|----------|
| Skill format | YAML frontmatter + Markdown | **Must** |
| Skill loader | Load skills from .wingman/skills/ | **Must** |
| Core skills | 8+ built-in skills | **Must** |
| Custom skills | User-added skills in custom/ | Should |
| Skill registry | List and search skills | **Must** |
| /skills command | View, info, reload skills | **Must** |

#### F. Permissions

| Feature | Description | Priority |
|---------|-------------|----------|
| Permission tiers | Autonomous, Read-only, Elevated | **Must** |
| Approval workflow | Request → Channel → Approve/Deny | **Must** |
| Grant duration | once, 1h, 24h, permanent | **Must** |
| /permissions commands | /permissions, /grant, /revoke | **Must** |
| Audit logging | Log to PERMISSIONS.md | **Must** |

#### G. Proactive Push

| Feature | Description | Priority |
|---------|-------------|----------|
| Scheduled tasks | Cron-based scheduling | **Must** |
| Morning digest | Daily summary at configured time | **Must** |
| Reminders | "Remind me in X" support | Should |
| /digest commands | /digest now, /digest schedule | **Must** |

#### H. Email Integration

| Feature | Description | Priority |
|---------|-------------|----------|
| Email forwarding | Forwarding-based event ingestion | **Must** |
| Gmail OAuth | Authenticate bot + user accounts | **Must** |
| Gmail read | Read emails (bot full, user labeled) | **Must** |
| Gmail compose | Draft emails | **Must** |
| Gmail send | Send from bot, send as user (approval) | **Must** |
| Outlook OAuth | Authenticate bot + user accounts | Should |
| Outlook read | Read emails (folder-based) | Should |

#### I. Security

| Feature | Description | Priority |
|---------|-------------|----------|
| Workspace isolation | Sandbox to workspace directory | **Must** |
| MCP whitelist | Only whitelisted servers allowed | **Must** |
| No arbitrary execution | No shell commands, no code exec | **Must** |
| Rate limiting | Per-operation limits | Should |

### 3.2 Out of Scope (Post-MVP)

| Feature | Reason |
|---------|--------|
| Dashboard UI | Focus on messaging-first MVP |
| WhatsApp/iMessage | Telegram + Discord sufficient for MVP |
| Calendar integration | Email is priority |
| Multi-user support | Single user for MVP |
| Learning/feedback | Post-MVP optimization |
| Voice messages | Not critical |
| Deep monitoring | Complex infrastructure |

---

## 4. User Stories (MVP)

### P0 - Must Have

| ID | Story | Acceptance Criteria |
|----|-------|---------------------|
| WS-001 | Workspace initialization | `wingman init` creates workspace structure |
| WS-002 | Load memory | Wingman loads MEMORY.md on startup |
| WS-003 | Project switching | /project use alpha loads project context |
| WS-004 | Reference documents | Wingman can read from references/ folder for context; supports docs, best-practices, knowledge subdirs |
| CH-001 | Telegram connection | Connect to Telegram via bot token |
| CH-002 | Send/receive messages | Full bidirectional messaging |
| CH-003 | Message chunking | Messages >4096 chars split intelligently; code blocks preserved; continuation markers added |
| CH-004 | Code block preservation | Code blocks never split mid-block; syntax highlighting preserved |
| CH-005 | Discord connection | Connect to Discord via bot token |
| OR-001 | Task decomposition | Complex requests spawn appropriate agents |
| OR-002 | Parallel execution | Multiple agents run in parallel |
| OR-003 | Sequential execution | Agents can wait for others |
| AG-001 | Email agent spawn | email-agent handles email operations |
| AG-002 | Research agent spawn | research-agent handles web research |
| AG-003 | Digest agent spawn | digest-agent generates summaries |
| SK-001 | Skills loaded | 8+ core skills loaded on startup |
| SK-002 | /skills list | Shows all available skills |
| SK-003 | Skill execution | Skills execute with proper context |
| PM-001 | Permission tiers | 3-tier permission model working |
| PM-002 | Approval workflow | Elevated actions require approval |
| PM-003 | /permissions | Shows all active grants |
| PP-001 | Morning digest | Scheduled digest delivered at 8am |
| PP-002 | /digest now | Triggers immediate digest |
| EM-001 | Email forwarding | Forwarded emails trigger email-agent |
| EM-002 | Gmail OAuth | Gmail authentication working |
| EM-003 | Gmail read | Read emails via /email read |
| EM-004 | Gmail compose | Draft emails via /email compose |
| EM-005 | Gmail send | Send emails with approval |
| SC-001 | Workspace sandbox | Agents confined to workspace |
| SC-002 | MCP whitelist | Only whitelisted servers used |

### P1 - Should Have

| ID | Story | Acceptance Criteria |
|----|-------|---------------------|
| SK-004 | Custom skills | Users can add skills to custom/ |
| SK-005 | /skills info | Shows skill details |
| PP-003 | Reminders | "Remind me in 2 hours" works |
| EM-006 | Outlook OAuth | Outlook authentication working |
| EM-007 | Outlook read | Read Outlook emails |
| AG-004 | File agent | Export and convert files |
| SC-003 | Rate limiting | Per-operation limits enforced |

---

## 5. Workspace Structure

```
wingman-workspace/
├── .wingman/
│   ├── skills/
│   │   ├── core/
│   │   │   ├── communication/
│   │   │   │   ├── email-read.md
│   │   │   │   ├── email-draft.md
│   │   │   │   └── email-send.md
│   │   │   ├── research/
│   │   │   │   ├── web-search.md
│   │   │   │   └── competitive-intel.md
│   │   │   └── productivity/
│   │   │       ├── digest.md
│   │   │       └── summarize.md
│   │   └── custom/
│   │
│   ├── memory/
│   │   ├── MEMORY.md
│   │   ├── PREFERENCES.md
│   │   └── PERMISSIONS.md
│   │
│   ├── agents/
│   │   ├── email-agent.yaml
│   │   ├── research-agent.yaml
│   │   └── digest-agent.yaml
│   │
│   └── config/
│       ├── workspace.yaml
│       ├── channels.yaml
│       ├── mcp-whitelist.yaml
│       ├── permissions.yaml
│       └── push.yaml
│
├── projects/
│   └── default/
│       ├── context.md
│       ├── tasks.json
│       └── memory.md
│
├── references/                    # User reference documents
│   ├── docs/                      # Core documentation
│   ├── best-practices/            # Best practices & conventions
│   └── knowledge/                 # Domain knowledge
│
├── inbox/
│   ├── emails/
│   └── tasks/
│
├── drafts/
├── research/
├── archive/
└── logs/
```

---

## 6. Commands Reference

### Workspace Commands
```
/project use <name>      Switch to project
/project list            List all projects
/project status          Show current project status
```

### Email Commands
```
/email status            Show email account status
/email read latest <n>   Read last N emails
/email read from:<sender> Read emails from sender
/email compose           Start composing email
/email search <query>    Search emails
```

### Research Commands
```
/research <query>        Run web research
/deep-dive <topic>       Extended research with multiple sources
```

### Digest Commands
```
/digest now              Trigger immediate digest
/digest schedule <time>  Schedule daily digest
/digest config           Configure digest settings
```

### Permission Commands
```
/permissions             List all permission grants
/grant <scope> <duration> Grant permission
/revoke <scope>          Revoke permission
```

### Skills Commands
```
/skills list             List all loaded skills
/skills info <name>      Show skill details
/skills reload           Reload skills from disk
```

### Reminder Commands
```
/remind <time> <message> Set a reminder
/reminders               List active reminders
```

---

## 7. Core Skills (MVP)

| Skill | Category | Description |
|-------|----------|-------------|
| email-read | communication | Read emails from Gmail/Outlook |
| email-draft | communication | Draft email with context |
| email-send | communication | Send email with approval |
| web-search | research | Search the web via Brave |
| competitive-intel | research | Gather competitor information |
| digest | productivity | Generate summary digest |
| summarize | productivity | Summarize content |
| task-extract | productivity | Extract tasks from content |

---

## 8. Implementation Phases

### Phase 1: Workspace Foundation (Week 1-2)
- [ ] Workspace structure and initialization
- [ ] Memory layer (MEMORY.md, STATE.json)
- [ ] Project context system
- [ ] Configuration files
- [ ] Basic logging

**Deliverable:** Working workspace with memory and projects

---

### Phase 2: Channel Layer (Week 3-4)
- [ ] Channel abstraction interface
- [ ] Telegram channel implementation
- [ ] Discord channel implementation
- [ ] Message formatting and chunking
- [ ] Inline keyboard support
- [ ] File handling (photos, documents)

**Deliverable:** Full Telegram and Discord integration

---

### Phase 3: Orchestrator (Week 5-6)
- [ ] Message routing
- [ ] Session management
- [ ] Task decomposition
- [ ] Agent spawning (parallel/sequential)
- [ ] Result aggregation
- [ ] Permission enforcement

**Deliverable:** Working orchestrator with agent coordination

---

### Phase 4: Core Agents (Week 7-8)
- [ ] email-agent (read, draft, send)
- [ ] research-agent (web search, analysis)
- [ ] digest-agent (summaries)
- [ ] file-agent (export, convert)

**Deliverable:** All core agents operational

---

### Phase 5: Skills System (Week 9-10)
- [ ] Skill format specification
- [ ] Skill loader
- [ ] 8+ core skills
- [ ] /skills commands
- [ ] Skill execution with context

**Deliverable:** Skills system fully functional

---

### Phase 6: Email Integration (Week 11-12)
- [ ] Gmail OAuth flow
- [ ] Email forwarding handler
- [ ] Gmail read/write/send
- [ ] Outlook OAuth (if time permits)
- [ ] /email commands

**Deliverable:** Full email integration

---

### Phase 7: Permissions & Push (Week 13-14)
- [ ] Permission tiers
- [ ] Approval workflow
- [ ] Scheduled digests
- [ ] Reminders
- [ ] Audit logging

**Deliverable:** Permissions and proactive push

---

## 9. Security Requirements

### Workspace Isolation

| Requirement | Implementation |
|-------------|----------------|
| Directory sandbox | All operations within workspace root |
| No shell execution | No exec(), spawn() with shell |
| No network (direct) | Only via whitelisted MCP servers |

### MCP Whitelist

```yaml
# Default whitelist
mcp_servers:
  web-search:
    enabled: true
  gmail:
    enabled: true
  outlook:
    enabled: true
  # User must explicitly enable others
  custom: []
```

### Permission Enforcement

| Tier | Actions | Approval |
|------|---------|----------|
| Autonomous | Bot email, memory, channels | None |
| Read-only | User email (labeled), calendar | Once via OAuth |
| Elevated | Send as user, calendar write | Per-action |

---

## 10. Success Criteria

### MVP Launch Criteria

| Criteria | Definition |
|----------|------------|
| Workspace | Structure created, memory loading |
| Telegram | Full bidirectional messaging |
| Orchestrator | Task decomposition, agent spawning |
| Agents | Email, research, digest agents working |
| Skills | 8+ core skills loaded and executable |
| Email | Gmail read/draft/send working |
| Permissions | Approval workflow functional |
| Digest | Scheduled delivery working |

### Quality Gates

| Gate | Target |
|------|--------|
| Test coverage | >80% on new code |
| Message latency | <3s response time |
| Agent spawn time | <500ms |
| Digest delivery | <1min variance from schedule |
| Zero security violations | All actions within sandbox |

---

## 11. Dependencies

### External Dependencies

| Dependency | Purpose | Status |
|------------|---------|--------|
| Claude API | LLM capabilities | Required |
| Gmail API | Email operations | Required |
| Telegram Bot API | Messaging | Required |
| Brave Search API | Web research | Required |

### Internal Dependencies

| Dependency | Purpose | Status |
|------------|---------|--------|
| Node.js 22+ | Runtime | Required |
| Fastify | Server framework | Required |
| grammY | Telegram client | Required |

---

## 12. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Agent coordination complexity | Medium | High | Clear task schema, thorough testing |
| Permission edge cases | Medium | Medium | Audit logging, explicit grants |
| Email API changes | Low | Medium | Provider abstraction layer |
| Workspace security bypass | Low | Critical | Strict sandboxing, review |

---

## References

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical architecture
- [SKILLS_SCHEMA.md](./SKILLS_SCHEMA.md) - Skill format specification
- [SECURITY.md](./SECURITY.md) - Security model
- [Clawdbot](https://clawd.bot) - Inspiration source
