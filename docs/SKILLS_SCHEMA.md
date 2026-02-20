# Skills Schema: Wingman Workspace

## Overview

Skills are the building blocks of Wingman's capabilities. Each skill is a self-contained unit that defines a specific capability, how it's triggered, and how it should be executed.

**Design Philosophy:**
- Skills are defined as Markdown files with YAML frontmatter
- Skills can be core (built-in) or custom (user-defined)
- Skills can require specific permissions or agents
- Skills are version-controllable and shareable

---

## Skill File Format

Skills are Markdown files (`.md`) with YAML frontmatter at the top.

```markdown
---
# YAML Frontmatter (metadata)
id: email-read
name: Read Emails
version: 1.0.0
category: communication
description: Read emails from Gmail or Outlook
author: wingman
tags: [email, gmail, outlook, read]
permissions:
  required: [gmail.readonly]
  elevated: []
agent: email-agent
triggers:
  commands: [/email read, /email]
  patterns:
    - "read.*email"
    - "check.*inbox"
    - "what.*in my.*email"
---

# Skill Name

Brief description of what this skill does.

## Description

Detailed explanation of the skill's purpose and behavior.

## Usage

### Commands
```
/email read latest 5
/email read from:boss@company.com
/email read urgent
```

### Natural Language
```
"What's in my inbox?"
"Read my latest emails"
"Check for urgent emails"
```

## Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| count | number | No | Number of emails to read (default: 5) |
| from | string | No | Filter by sender email |
| query | string | No | Search query |
| provider | string | No | gmail or outlook (default: all) |

## Execution Steps

1. **Validate permissions** - Check user has read access to email
2. **Build query** - Construct provider-specific query
3. **Fetch emails** - Call email-agent with query
4. **Format response** - Convert to human-readable format
5. **Return results** - Send via channel

## Examples

### Example 1: Read latest 5 emails
```
User: /email read latest 5
Wingman:
  📧 Latest 5 emails:

  1. boss@company.com - "Q1 Budget Review" (2h ago)
     Action needed: Review by EOD

  2. sarah@company.com - "Campaign Update" (4h ago)
     FYI: Campaign metrics attached

  ...
```

### Example 2: Read from specific sender
```
User: /email read from:boss@company.com
Wingman:
  📧 Emails from boss@company.com:

  1. "Q1 Budget Review" (2h ago)
     Priority: High

  2. "Team Meeting Notes" (Yesterday)
     FYI
```

## Error Handling

| Error | Handling |
|-------|----------|
| No permissions | Request permission via approval workflow |
| No emails found | Return friendly message |
| API error | Retry with backoff, notify user |

## Notes

- Respects label/folder restrictions for user email
- Results are paginated (max 20 per request)
- Supports both Gmail and Outlook
```

---

## Frontmatter Schema

### Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique skill identifier (kebab-case) |
| `name` | string | Human-readable skill name |
| `version` | string | Semantic version (e.g., "1.0.0") |
| `category` | string | Skill category (see below) |
| `description` | string | Brief description (one line) |

### Optional Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `author` | string | "wingman" | Skill author |
| `tags` | string[] | [] | Tags for search/discovery |
| `permissions.required` | string[] | [] | Required permission scopes |
| `permissions.elevated` | string[] | [] | Elevated permissions needed |
| `agent` | string | null | Preferred agent to execute |
| `triggers.commands` | string[] | [] | Slash commands that trigger |
| `triggers.patterns` | string[] | [] | Regex patterns for NLU |
| `rate_limit` | object | null | Rate limiting config |
| `timeout` | number | 30000 | Execution timeout (ms) |
| `enabled` | boolean | true | Whether skill is active |

### Categories

| Category | Description | Examples |
|----------|-------------|----------|
| `communication` | Email, messaging, notifications | email-read, email-send |
| `research` | Web search, analysis | web-search, competitive-intel |
| `productivity` | Task management, summaries | digest, summarize, task-extract |
| `analytics` | Metrics, reports | metrics-summary, trend-analysis |
| `files` | File operations | export, convert |
| `system` | Wingman system operations | permissions, config |

---

## Directory Structure

```
.wingman/skills/
├── core/                          # Built-in skills (version controlled)
│   ├── communication/
│   │   ├── email-read.md
│   │   ├── email-draft.md
│   │   ├── email-send.md
│   │   └── meeting-prep.md
│   │
│   ├── research/
│   │   ├── web-search.md
│   │   ├── competitive-intel.md
│   │   └── market-analysis.md
│   │
│   ├── productivity/
│   │   ├── digest.md
│   │   ├── summarize.md
│   │   ├── task-extract.md
│   │   └── follow-up.md
│   │
│   ├── analytics/
│   │   ├── metrics-summary.md
│   │   └── trend-analysis.md
│   │
│   └── system/
│       ├── permissions.md
│       ├── memory.md
│       └── project.md
│
└── custom/                        # User-added skills
    └── my-custom-skill.md
```

---

## Core Skills (MVP)

### Communication Skills

#### email-read
```yaml
id: email-read
name: Read Emails
category: communication
description: Read emails from Gmail or Outlook
permissions:
  required: [gmail.readonly]
agent: email-agent
triggers:
  commands: [/email read, /email]
```

#### email-draft
```yaml
id: email-draft
name: Draft Email
category: communication
description: Draft an email for review
permissions:
  required: []
agent: email-agent
triggers:
  commands: [/email compose, /email draft]
```

#### email-send
```yaml
id: email-send
name: Send Email
category: communication
description: Send an email (requires approval)
permissions:
  required: []
  elevated: [gmail.send_as_user]
agent: email-agent
triggers:
  commands: [/send]
```

### Research Skills

#### web-search
```yaml
id: web-search
name: Web Search
category: research
description: Search the web for information
permissions:
  required: [web-search]
agent: research-agent
triggers:
  commands: [/research, /search]
```

#### competitive-intel
```yaml
id: competitive-intel
name: Competitive Intelligence
category: research
description: Gather competitor information
permissions:
  required: [web-search]
agent: research-agent
triggers:
  commands: [/competitor, /intel]
```

### Productivity Skills

#### digest
```yaml
id: digest
name: Generate Digest
category: productivity
description: Generate summary digest of emails and tasks
permissions:
  required: [gmail.readonly]
agent: digest-agent
triggers:
  commands: [/digest]
```

#### summarize
```yaml
id: summarize
name: Summarize Content
category: productivity
description: Summarize provided content or files
permissions:
  required: []
agent: digest-agent
triggers:
  patterns:
    - "summarize.*"
    - "tl;?dr.*"
```

#### task-extract
```yaml
id: task-extract
name: Extract Tasks
category: productivity
description: Extract action items from content
permissions:
  required: []
agent: digest-agent
triggers:
  commands: [/tasks extract]
  patterns:
    - "extract.*task"
    - "what.*action item"
```

---

## Skill Loader

The skill loader reads skills from the workspace and makes them available to the orchestrator.

### Loading Process

```
1. Scan .wingman/skills/core/    → Load core skills
2. Scan .wingman/skills/custom/ → Load custom skills
3. Parse frontmatter            → Extract metadata
4. Validate schema              → Check required fields
5. Register triggers            → Map commands/patterns
6. Index for search             → Enable /skills search
```

### Validation Rules

| Rule | Description |
|------|-------------|
| Required fields | id, name, version, category, description must be present |
| Unique ID | No duplicate skill IDs |
| Valid permissions | All permissions must exist in permission schema |
| Valid agent | Agent must be defined in agents config |
| Valid version | Must follow semver format |

---

## Skill Execution

### Execution Flow

```
1. User sends command or natural language
   │
2. Orchestrator matches to skill
   │
3. Check permissions
   ├── Has required → Continue
   └── Missing → Request permission
   │
4. Spawn agent (if specified)
   │
5. Execute skill steps
   │
6. Return results
   │
7. Log execution
```

### Context Injection

Skills receive context when executed:

```typescript
interface SkillContext {
  // Workspace
  workspace: {
    root: string;
    memory: MemoryContent;
    project: ProjectContext | null;
  };

  // Channel
  channel: {
    name: string;
    chatId: string;
    userId: string;
  };

  // Request
  request: {
    command: string | null;
    text: string;
    parameters: Record<string, any>;
    attachments: Attachment[];
  };

  // Permissions
  permissions: {
    granted: string[];
    elevated: string[];
  };

  // MCP
  mcp: {
    servers: WhitelistedServer[];
  };
}
```

---

## Creating Custom Skills

### Step 1: Create File

Create a new `.md` file in `.wingman/skills/custom/`:

```bash
touch .wingman/skills/custom/my-skill.md
```

### Step 2: Add Frontmatter

```markdown
---
id: my-custom-skill
name: My Custom Skill
version: 1.0.0
category: productivity
description: Does something custom
author: your-name
tags: [custom, example]
permissions:
  required: []
agent: null
triggers:
  commands: [/myskill]
  patterns:
    - "do.*custom"
---
```

### Step 3: Document Skill

Add the skill body with:
- Description
- Usage examples
- Parameters
- Execution steps
- Error handling

### Step 4: Reload Skills

```
/skills reload
```

---

## Sharing Skills

Skills can be shared by:

1. **Direct file sharing** - Send `.md` file to others
2. **Community repository** - Contribute to wingman-skills repo
3. **Export command** - `/skills export my-skill`

### Community Repository Structure

```
wingman-skills/
├── skills/
│   ├── communication/
│   ├── research/
│   ├── productivity/
│   └── community/        # Community-contributed skills
│       ├── awesome-skill.md
│       └── ...
│
├── templates/
│   └── skill-template.md
│
├── SCHEMA.md             # This document
└── CONTRIBUTING.md
```

---

## Best Practices

### Naming Conventions

- Use kebab-case for IDs: `email-read`, not `emailRead`
- Use verb-noun pattern: `read-emails`, `generate-digest`
- Be specific: `gmail-send`, not just `send`

### Permission Guidelines

- Request minimum required permissions
- Use elevated permissions sparingly
- Document why each permission is needed

### Documentation

- Include clear usage examples
- Document all parameters
- Provide error handling guidance
- Include natural language examples

### Versioning

- Use semantic versioning
- Document breaking changes
- Maintain backwards compatibility when possible

---

## References

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical architecture
- [MVP_REQUIREMENTS.md](./MVP_REQUIREMENTS.md) - MVP scope
- [SECURITY.md](./SECURITY.md) - Security model
