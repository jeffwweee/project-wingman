# Project Proposal: Wingman

## Overview

Wingman is an AI copilot that autonomously handles email, messaging, and research tasks while maintaining strict permission boundaries. This document outlines the use cases, features, and workflows.

---

## Core Concept

**Copilot vs Assistant:**
- **Assistant** - Waits for prompts, responds to queries
- **Copilot** - Proactively works alongside you, takes autonomous action within boundaries

Wingman operates as a copilot with a tiered permission model:
1. **Autonomous Zone** - Full control (bot's own email, memory, configured channels)
2. **Read-Only Zone** - Can observe (user's labeled emails, calendar)
3. **Permission Required** - Needs approval (send as user, write to external services)

---

## Skills Library

Wingman has a unified skill library available to all users. No mode switching required.

### Communication Skills

```
email-read        # Ingest and analyze emails
email-draft       # Compose in user's voice
email-send        # Send via Gmail API (from bot's email or with permission)
message-bridge    # Telegram/Discord/Slack routing
meeting-prep      # Pull context before meetings
```

### Research Skills

```
web-search        # Real-time web research
competitive-intel # Monitor competitors
market-analysis   # Trends, timing, positioning
sentiment-analysis # Social mentions, reviews
deep-dive         # Multi-source research reports
```

### Analytics Skills

```
metrics-summary   # Daily/weekly KPI digest
anomaly-detection # Alert on unusual patterns
trend-analysis    # Spot emerging patterns
recommendation    # Actionable suggestions
```

### Productivity Skills

```
task-extract      # Pull todos from communications
follow-up         # Reminder automation
brief-generation  # Executive summaries
handoff           # End-of-day context transfer
```

---

## Use Cases

### 1. Daily Intelligence Digest

Instead of a simple email count, Wingman provides actionable intelligence:

```
📊 Daily Intelligence - Feb 19, 2026

🔍 Market Movements:
• Competitor X launched feature Y (analysis attached)
• HN trending: "AI agents in production" - relevant to your roadmap?
• Your product mentioned 47x on Twitter (↑23% vs last week)

📈 Your Metrics:
• Email open rate: 34% (↑5%)
• Website traffic: 2.4k (↓8% - investigate?)
• Signups: 12 (highest this month)

💡 Recommendations:
1. Consider launching v2.1 this week - low competitor activity
2. Reply to Sarah's email - she's a warm lead (engagement: 87)
3. Your blog post is trending - amplify on social?

🎯 Action Items Extracted:
[ ] Review competitor launch notes
[ ] Respond to 3 warm leads
[ ] Prep for product launch tweet storm
```

### 2. Product Launch Deep Dive

**Trigger:** "I'm launching my product next week, help me prepare"

**Wingman Research Pipeline:**

**Phase 1: Market Intelligence**
- Scan competitor launches (last 30 days)
- Identify launch timing patterns
- Analyze pricing strategies
- Find positioning gaps

**Phase 2: Audience Analysis**
- Where does your audience hang out?
- What messaging resonates?
- Who are the influencers to target?
- Best posting times?

**Phase 3: Launch Strategy**
- Draft launch announcement (multiple versions)
- Create social media schedule
- Identify PR opportunities
- Prepare FAQ responses

**Phase 4: Monitor & Iterate**
- Track launch day metrics
- Alert on issues/opportunities
- Suggest follow-up actions
- Weekly post-launch analysis

### 3. Pricing Research

**Query:** "Should I launch my SaaS at $29 or $49/month?"

**Wingman delivers:**

```
🎯 Pricing Analysis: $29 vs $49

📊 Competitor Pricing:
| Product | Price | Features | Positioning |
|---------|-------|----------|-------------|
| Comp A  | $39   | Basic    | Solo devs   |
| Comp B  | $59   | Advanced | Teams       |
| Comp C  | $29   | Limited  | Freemium    |

💡 Gap Identified: $49 mid-tier is underserved

📈 Price Sensitivity (from HN/Twitter):
• $29: "No-brainer" mentions: 73%
• $49: "Worth it if..." mentions: 61%

🎯 Recommendation: Launch at $49
• Positions you as premium but accessible
• Room for $29 introductory discount
• Matches competitor A's perceived value
• 40% higher LTV potential

⚠️ Risk: Higher churn if onboarding weak
Mitigation: Strong trial experience required
```

### 4. Email Workflow

**Autonomous (No Approval):**
- Read bot's own inbox
- Draft responses
- Send from bot's email
- Organize bot's documents

**Read-Only (Configured Once):**
- Daily digest of user's labeled emails
- Extract action items
- Summarize threads

**Permission Required:**
- Send email as user
- Write to user's calendar
- Access unlabeled emails

### 5. Cross-Platform Messaging

Unified communication via Telegram:

```
User: "What's my schedule today?"
Wingman: 📅 3 meetings today:
  • 10am: Sprint planning
  • 2pm: Client call (prep ready)
  • 4pm: 1:1 with manager

User: "Draft a reply to Sarah's email"
Wingman: 📝 Draft ready:
  "Hi Sarah, thanks for reaching out..."

  /send (requires approval)
  /edit
  /cancel

User: "Research competitor X"
Wingman: 🔍 Starting deep research...
  (sends report when complete)
```

---

## Shared Capabilities

The key innovation: **No mode switching.**

A developer launching their side project has access to the same marketing skills a marketing manager uses daily.

```
Developer working on:
├── Code → dev skills naturally
├── Launch announcement → marketing skills auto-available
├── User feedback → analytics skills kick in
└── Investor update → communication skills engage

Marketing manager working on:
├── Campaign → marketing skills naturally
├── Feature request → dev skills help understand
├── Competitor analysis → research skills engage
└── Technical blog review → dev skills assist
```

---

## Dashboard Features

| Section | Purpose |
|---------|---------|
| **Activity Feed** | What Wingman has done (emails sent, alerts sent) |
| **Pending Queue** | Awaiting user input/review |
| **Scheduled** | Queued drafts, reminders |
| **Metrics** | Response times, email volume, alert frequency |
| **Integrations** | Connection status (Gmail, Telegram, Calendar) |
| **Permissions** | Active grants, pending requests, history |

**Authentication Required:** Users must log in to view their dashboard.

---

## Differentiators from OpenClaw

| Aspect | OpenClaw | Wingman |
|--------|----------|---------|
| Positioning | General AI assistant | Role-specific copilot |
| Email | Basic chat about emails | Full read/write with permissions |
| Visibility | Chat only | Dashboard with auth |
| Permissions | All-or-nothing | Tiered with approval hooks |
| Research | Basic web search | Deep multi-source analysis |
| Memory | Session-based | Persistent .md workspace files |
| Use Case | 24/7 chat companion | Productivity/workflow automation |

---

## MVP Scope (Proposed)

**Phase 1 - Foundation:**
- [ ] Telegram bot integration (reference: tg-agent)
- [ ] Bot's own email (Gmail API)
- [ ] Basic memory layer (.md files)
- [ ] Permission hook system

**Phase 2 - Email Intelligence:**
- [ ] Read user's labeled emails
- [ ] Daily digest generation
- [ ] Draft composition

**Phase 3 - Research:**
- [ ] Web search integration
- [ ] Competitive analysis
- [ ] Research reports

**Phase 4 - Dashboard:**
- [ ] User authentication
- [ ] Activity feed
- [ ] Permission management

---

## Next Steps

1. Finalize MVP scope
2. Design technical architecture
3. Set up project structure in `source-code/wingman/`
4. Begin Phase 1 implementation

---

## References

- [PROJECT_CHARTER.md](./PROJECT_CHARTER.md) - Project overview
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical design
- [tg-agent](../../source-code/tg-agent/) - Reference implementation
