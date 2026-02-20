# Project Charter: Wingman

## Project Overview

**Project Name:** Wingman
**Project Type:** AI Copilot Platform
**Status:** Planning
**Created:** 2026-02-19

---

## Executive Summary

Wingman is an AI copilot that bridges messaging platforms (Telegram, Discord, etc.) with email and productivity tools. Unlike general AI assistants, Wingman focuses on being a true **copilot** - working alongside users with autonomous capabilities in controlled domains while requiring permission for actions outside its configured scope.

---

## Problem Statement

- Users manage communications across multiple platforms (email, Telegram, Slack)
- Daily email triage is time-consuming
- Marketing and development tasks require different skill sets but overlap in workflows
- Existing AI assistants are either too general or require constant prompting
- No unified dashboard to monitor AI activities

---

## Solution

Wingman provides:

1. **Email Intelligence** - Read, analyze, draft, and send emails autonomously
2. **Messaging Bridge** - Unified communication via Telegram/Discord
3. **Daily Digest** - Intelligent summaries with research and recommendations
4. **Permission-Based Access** - Autonomous in safe zones, approval-required elsewhere
5. **Dashboard** - Real-time visibility into Wingman's activities

---

## Key Differentiators

| Feature | OpenClaw | Wingman |
|---------|----------|---------|
| Positioning | General AI Assistant | Role-specific Copilot |
| Email Access | Basic | Full read/write with permissions |
| Permission Model | All-or-nothing | Tiered access with approval hooks |
| Dashboard | None | Full visibility with auth |
| Research | Basic web search | Deep research with recommendations |
| Memory | Session-based | Persistent .md files in workspace |

---

## Target Users

### Primary Personas

1. **Developer**
   - Needs: PR notifications, incident alerts, technical documentation
   - Also needs: Product launch support, marketing tasks for side projects

2. **Marketing Manager**
   - Needs: Campaign tracking, lead management, analytics
   - Also needs: Technical understanding for feature requests

**Key Insight:** Users often need skills from both roles. Wingman provides unified access to all skills without mode switching.

---

## Success Metrics

- Daily active usage (messages processed)
- Email response time reduction
- User satisfaction (NPS)
- Permission approval rate (indicates trust)
- Dashboard engagement

---

## Constraints & Assumptions

### Constraints
- Must work with Gmail API (OAuth 2.0)
- Telegram as primary messaging platform (MVP)
- Self-hosted option required

### Assumptions
- Users willing to grant read access to labeled emails
- Users check Telegram regularly for permission requests
- Single-user deployment (MVP)

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| OAuth token compromise | Short-lived tokens, scope limitation |
| Spammy email behavior | Rate limiting, user approval for sends |
| Dashboard security | Session-based auth, 2FA option |
| Permission request fatigue | Smart defaults, persistent grants |

---

## Timeline (Tentative)

| Phase | Focus | Status |
|-------|-------|--------|
| Phase 1 | Planning & Design | Current |
| Phase 2 | Core Infrastructure | Pending |
| Phase 3 | Email Integration | Pending |
| Phase 4 | Telegram Bridge | Pending |
| Phase 5 | Dashboard MVP | Pending |
| Phase 6 | Permission System | Pending |

---

## Stakeholders

- **Product Owner:** Jeff
- **Development:** TBD
- **Target Users:** Developer, Marketing Manager

---

## References

- [PROJECT_PROPOSAL.md](./PROJECT_PROPOSAL.md) - Detailed use cases and features
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical design and permissions
- [tg-agent](../../source-code/tg-agent/) - Reference for Telegram bridge
