# Gap Analysis: Wingman vs tg-agent

## Overview

This document analyzes the gap between what **Wingman** needs and what **tg-agent** currently provides. The goal is to identify:
- What can be **reused** from tg-agent
- What needs to be **extended** in tg-agent
- What needs to be **built new** for Wingman

---

## Summary Matrix

| Capability | tg-agent | Wingman Needs | Gap Status |
|------------|----------|---------------|------------|
| Telegram Bridge | ✅ Full | ✅ Needed | **Reuse** |
| Claude Code Integration | ✅ Full | ✅ Needed | **Reuse** |
| State Management | ✅ Basic | ✅ Extended | **Extend** |
| Permission Workflow | ✅ Tool approval | ⚠️ Elevated actions | **Extend** |
| User Authentication | ✅ Whitelist | ⚠️ Dashboard auth | **Extend** |
| Email Integration | ❌ None | ✅ Core feature | **Build New** |
| Dashboard | ❌ None | ✅ Core feature | **Build New** |
| Deep Research | ❌ None | ✅ Core feature | **Build New** |
| Memory Layer | ❌ None | ✅ Core feature | **Build New** |
| Daily Digest | ❌ None | ✅ Core feature | **Build New** |
| Skills Library | ❌ None | ✅ Core feature | **Build New** |
| Bot Email Account | ❌ None | ✅ Core feature | **Build New** |

---

## Detailed Analysis

### 1. Telegram Bridge

**What tg-agent has:**
```
Architecture:
Telegram Webhook → Fastify Server → tmux → Claude Code
                 ↓
            State Files
                 ↓
            Stop Hook → Telegram Response
```

**Components:**
- Webhook endpoint (`/telegram/webhook`)
- Message handling (text, photos, documents)
- Inline keyboards for interactions
- Typing indicators and reactions
- Message chunking for long responses
- MarkdownV2 conversion

**Wingman needs:**
- Same Telegram bridge functionality
- Additional commands for Wingman-specific features
- Extended permission request UI

**Gap:** ✅ **Can reuse directly** with minor extensions

---

### 2. Claude Code Integration

**What tg-agent has:**
- tmux session management
- Key injection for text input
- Control keys (Escape, Clear, Interrupt)
- Stop hook for response capture
- Transcript parsing (JSONL format)
- Task completion monitoring

**Wingman needs:**
- Same Claude Code integration
- Extended hook system for Wingman actions

**Gap:** ✅ **Can reuse directly**

---

### 3. State Management

**What tg-agent has:**
```
~/.claude/
├── telegram_chat_id      # Current chat ID
├── telegram_pending      # Pending message state
├── permission_*.json     # Tool permission requests
└── selection_*.json      # Selection UI state
```

**Patterns:**
- Atomic file writes (temp + rename)
- JSON format
- Timeout handling
- Index files for unique IDs

**Wingman needs:**
```
workspace/.wingman/
├── MEMORY.md             # Long-term memory
├── PREFERENCES.md        # User preferences
├── PERMISSIONS.md        # Permission grants log
├── STATE.json            # Current state
├── pending/              # Pending requests
│   ├── perm_*.json
│   └── task_*.json
└── cache/                # Research cache
```

**Gap:** ⚠️ **Extend** - Need to add:
- Persistent memory files (.md format)
- Permission grants (not just requests)
- Research cache
- More structured state hierarchy

---

### 4. Permission Workflow

**What tg-agent has:**
- Tool approval workflow for Claude tools
- Inline keyboard for approve/deny
- Polling mechanism for response
- Timeout handling

**Flow:**
```
1. Claude requests tool use
2. tg-agent creates permission request
3. User sees inline keyboard in Telegram
4. User approves/denies
5. tg-agent polls for response
6. Action executed or denied
```

**Wingman needs:**
- Elevated action permissions (not just tools)
- Grant types: once, 1h, 24h, 7d, permanent
- Permission categories: autonomous, readonly, elevated
- Label-based email access
- Audit trail logging

**Gap:** ⚠️ **Extend** - Need to add:
- Permission tiers
- Persistent grants
- Time-based expiration
- Audit logging
- Different permission categories

---

### 5. Email Integration

**What tg-agent has:** ❌ Nothing

**Wingman needs:**
```
Email Architecture (Multi-Provider):
├── Provider Abstraction Layer
│   ├── Unified API interface
│   ├── Provider-specific adapters
│   └── Folder/Label abstraction
│
├── Gmail Provider
│   ├── Bot Account (full OAuth)
│   ├── User Account (read-only OAuth)
│   ├── Label-based access control
│   └── Gmail REST API integration
│
├── Outlook Provider
│   ├── Bot Account (full OAuth)
│   ├── User Account (read-only OAuth)
│   ├── Folder/Category-based access
│   └── Microsoft Graph API integration
│
└── Permission Hooks
    ├── Send as user (requires approval)
    └── Access unrestricted emails (requires approval)
```

**Components needed:**

| Component | Gmail | Outlook |
|-----------|-------|---------|
| OAuth Provider | Google OAuth 2.0 | Microsoft Identity Platform |
| API | Gmail REST API v1 | Microsoft Graph API |
| Access Control | Labels | Folders + Categories |
| Search Syntax | Gmail queries | OData $filter |
| Auth Scopes | gmail.readonly, gmail.send | Mail.Read, Mail.Send |
| Token Refresh | Refresh token | Refresh token |

**Gap:** 🔴 **Build New** - Major feature (multi-provider complexity)

---

### 6. Dashboard

**What tg-agent has:** ❌ Nothing (only health endpoint)

**Wingman needs:**
```
Dashboard (Next.js):
├── Authentication
│   ├── Login page
│   ├── Session management
│   └── 2FA option
│
├── Views
│   ├── Activity Feed (what Wingman has done)
│   ├── Pending Queue (awaiting input)
│   ├── Scheduled Tasks
│   ├── Metrics Dashboard
│   ├── Integrations Status
│   └── Permission Management
│
└── API
    ├── GET /api/activity
    ├── GET /api/pending
    ├── GET /api/metrics
    ├── GET /api/integrations
    ├── POST /api/permissions/approve
    └── POST /api/permissions/deny
```

**Gap:** 🔴 **Build New** - Major feature

---

### 7. Deep Research

**What tg-agent has:** ❌ Nothing

**Wingman needs:**
```
Research Skills:
├── web-search          # Real-time web research
├── competitive-intel   # Monitor competitors
├── market-analysis     # Trends, timing
├── sentiment-analysis  # Social mentions
└── deep-dive           # Multi-source reports
```

**Components needed:**
- Web search API integration
- Web scraping/fetching
- Multi-source aggregation
- Report generation
- Citation management

**Gap:** 🔴 **Build New** - But can leverage Claude's built-in web search

---

### 8. Memory Layer

**What tg-agent has:** ❌ Nothing (only transient state)

**Wingman needs:**
```
Memory Files:
├── MEMORY.md
│   ├── User profile
│   ├── Communication style
│   ├── Known contacts
│   └── Preferences learned
│
├── PREFERENCES.md
│   ├── Tone preferences
│   ├── Format preferences
│   └── Priority rules
│
├── PERMISSIONS.md
│   └── Permission audit log
│
└── STATE.json
    ├── Active grants
    ├── Pending requests
    ├── Last digest timestamp
    └── Stats
```

**Gap:** 🔴 **Build New** - But uses simple .md/.json files

---

### 9. Daily Digest

**What tg-agent has:** ❌ Nothing

**Wingman needs:**
```
Daily Digest Generation:
1. Scan user's labeled emails
2. Scan bot's inbox
3. Analyze metrics
4. Research market movements
5. Extract action items
6. Generate recommendations
7. Send to Telegram / Dashboard
```

**Components needed:**
- Email scanning and analysis
- Metrics aggregation
- Research integration
- Digest template/format
- Scheduling (cron or internal)

**Gap:** 🔴 **Build New**

---

### 10. Skills Library

**What tg-agent has:** ❌ Nothing (relies on Claude's capabilities)

**Wingman needs:**
```
Skills Library:
├── Communication
│   ├── email-read
│   ├── email-draft
│   ├── email-send
│   └── meeting-prep
│
├── Research
│   ├── web-search
│   ├── competitive-intel
│   └── market-analysis
│
├── Analytics
│   ├── metrics-summary
│   ├── anomaly-detection
│   └── recommendation
│
└── Productivity
    ├── task-extract
    ├── follow-up
    └── handoff
```

**Gap:** 🔴 **Build New** - But can be implemented as Claude skills/prompts

---

## Architecture Comparison

### Current tg-agent Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        TG-AGENT                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Telegram ◀────────────▶ Fastify Server                     │
│     │                       │                                │
│     │                       ▼                                │
│     │              ┌────────────────┐                       │
│     │              │  State Files   │                       │
│     │              │  (transient)   │                       │
│     │              └────────────────┘                       │
│     │                       │                                │
│     │                       ▼                                │
│     │                   tmux Session                        │
│     │                       │                                │
│     │                       ▼                                │
│     │                   Claude Code                         │
│     │                       │                                │
│     │                       ▼                                │
│     └────────────────▶ Stop Hook                            │
│                          (response)                          │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Target Wingman Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           WINGMAN                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌──────────────┐     ┌──────────────────────────────────────────┐      │
│  │   Telegram   │────▶│              Core Services                │      │
│  │   (bridge)   │◀────│                                          │      │
│  └──────────────┘     │  ┌─────────────┐  ┌─────────────┐       │      │
│                       │  │   Bridge    │  │  Skills     │       │      │
│  ┌──────────────┐     │  │  (tg-agent) │  │  Library    │       │      │
│  │   Dashboard  │────▶│  └─────────────┘  └─────────────┘       │      │
│  │   (Next.js)  │◀────│         │                │               │      │
│  └──────────────┘     │         ▼                ▼               │      │
│                       │  ┌─────────────────────────────────┐    │      │
│                       │  │       Permission Layer          │    │      │
│                       │  │  (tiers, hooks, grants, audit)  │    │      │
│                       │  └─────────────────────────────────┘    │      │
│                       │         │                │               │      │
│                       │         ▼                ▼               │      │
│                       │  ┌─────────────┐  ┌─────────────┐       │      │
│                       │  │    Email    │  │   Memory    │       │      │
│                       │  │  Service    │  │   Layer     │       │      │
│                       │  └─────────────┘  └─────────────┘       │      │
│                       │         │                                 │      │
│                       └─────────┼─────────────────────────────────┘      │
│                                 │                                         │
│                                 ▼                                         │
│                          Claude Code                                      │
│                                                                           │
│  External APIs:                                                           │
│  ├── Gmail API (bot + user OAuth)                                        │
│  ├── Web Search API                                                      │
│  └── Analytics APIs                                                      │
│                                                                           │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Reuse Strategy

### Option A: Fork and Extend

**Approach:** Fork tg-agent and build Wingman features on top

**Pros:**
- Single codebase
- Shared infrastructure
- Easier deployment

**Cons:**
- Feature creep in tg-agent
- Harder to maintain both
- Tightly coupled

### Option B: Import as Module (Recommended)

**Approach:** Keep tg-agent as separate bridge, import/integrate for Wingman

```
wingman/
├── src/
│   ├── bridge/          # Import/extend tg-agent
│   ├── email/           # Gmail integration
│   ├── research/        # Deep research
│   ├── memory/          # Memory layer
│   ├── skills/          # Skills library
│   ├── permissions/     # Permission system
│   └── dashboard/       # Dashboard API
├── dashboard/           # Next.js frontend
└── ...
```

**Pros:**
- Clean separation of concerns
- tg-agent can be updated independently
- Easier to test and maintain

**Cons:**
- More complex setup
- Two services to manage

### Option C: Side-by-Side

**Approach:** Run tg-agent as-is, build Wingman as separate service that communicates

**Pros:**
- Zero changes to tg-agent
- Can deploy independently

**Cons:**
- Communication overhead
- Duplicate infrastructure
- State synchronization issues

---

## Recommended Approach

**Option B: Import as Module**

```
wingman/
├── packages/
│   ├── bridge/           # tg-agent core (imported/extended)
│   ├── email/            # Multi-provider email service
│   │   ├── providers/
│   │   │   ├── base.ts       # Provider interface
│   │   │   ├── gmail.ts      # Gmail implementation
│   │   │   └── outlook.ts    # Outlook implementation
│   │   └── service.ts        # Unified email service
│   ├── research/         # Deep research skills
│   ├── memory/           # Memory layer
│   └── permissions/      # Extended permission system
│
├── apps/
│   ├── server/           # Main Wingman server
│   └── dashboard/        # Next.js dashboard
│
└── shared/
    ├── types/            # Shared TypeScript types
    └── utils/            # Shared utilities (from tg-agent)
```

### What to Reuse from tg-agent

| Component | Reuse Level | Notes |
|-----------|-------------|-------|
| Fastify server setup | Direct | Same pattern |
| Telegram webhook handler | Direct | Same pattern |
| tmux integration | Direct | Same pattern |
| Markdown conversion | Direct | Same utility |
| Retry logic | Direct | Same utility |
| Logger | Direct | Same utility |
| State management | Extend | Add memory layer |
| Permission workflow | Extend | Add tiers and grants |
| Health monitoring | Extend | Add Wingman checks |

### What to Build New

| Component | Priority | Complexity |
|-----------|----------|------------|
| Email provider abstraction | P0 | Medium |
| Gmail OAuth flow | P0 | Medium |
| Gmail provider implementation | P0 | Medium |
| Outlook OAuth flow | P1 | Medium |
| Outlook provider implementation | P1 | Medium |
| Memory layer | P0 | Low |
| Permission tiers | P0 | Medium |
| Dashboard auth | P1 | Medium |
| Dashboard UI | P1 | High |
| Research skills | P1 | Medium |
| Daily digest | P2 | Medium |
| Skills library | P2 | Low |

---

## Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Set up monorepo structure
- [ ] Import tg-agent as bridge package
- [ ] Extend state management for memory layer
- [ ] Extend permission system for tiers

### Phase 2: Email Integration - Gmail (Week 3-4)
- [ ] Email provider abstraction layer
- [ ] Gmail OAuth flow (bot + user)
- [ ] Gmail provider implementation (read/write/send)
- [ ] Label-based filtering
- [ ] Permission hooks for email actions

### Phase 3: Email Integration - Outlook (Week 5-6)
- [ ] Microsoft Identity Platform OAuth flow
- [ ] Outlook provider implementation (Microsoft Graph API)
- [ ] Folder/Category-based access control
- [ ] Multi-provider digest (Gmail + Outlook)

### Phase 4: Core Features (Week 7-8)
- [ ] Memory layer implementation
- [ ] Daily digest generation (multi-provider)
- [ ] Basic research skills
- [ ] Skills library structure

### Phase 5: Dashboard (Week 9-10)
- [ ] Dashboard authentication
- [ ] Activity feed
- [ ] Permission management UI
- [ ] Metrics visualization

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| OAuth token management complexity | Medium | High | Use proven OAuth libraries |
| Multi-provider API differences | Medium | Medium | Provider abstraction layer |
| State synchronization between services | Low | Medium | Single source of truth in memory layer |
| Permission system edge cases | Medium | Medium | Thorough testing, audit logging |
| Gmail API rate limits | Low | Low | Implement caching, rate limiting |
| Outlook API throttling | Medium | Low | Implement backoff, caching |
| Dashboard security | Medium | High | Session management, 2FA |

---

## References

- [PROJECT_CHARTER.md](./PROJECT_CHARTER.md)
- [PROJECT_PROPOSAL.md](./PROJECT_PROPOSAL.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [tg-agent source](../../source-code/tg-agent/)
