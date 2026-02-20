# Security Model: Wingman Workspace

## Overview

Wingman is designed with a **security-first** approach. Unlike Clawdbot's open model, Wingman operates in a restricted environment with explicit permission requirements and sandboxed execution.

**Core Principles:**
1. **Least Privilege** - Only the minimum required access is granted
2. **Explicit Consent** - Elevated actions require explicit user approval
3. **Sandboxed Execution** - All operations are confined to the workspace
4. **Audit Trail** - All actions are logged for accountability
5. **Whitelist-Only MCP** - Only pre-approved MCP servers can be used

---

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        SECURITY BOUNDARIES                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    EXTERNAL WORLD                                │   │
│  │  Internet │ APIs │ Email Providers │ Web Services               │   │
│  └──────────────────────────┬──────────────────────────────────────┘   │
│                             │                                            │
│                    MCP Whitelist Gate                                    │
│                             │                                            │
│  ┌──────────────────────────┴──────────────────────────────────────┐   │
│  │                    WINGMAN PROCESS                               │   │
│  │  ┌─────────────────────────────────────────────────────────┐   │   │
│  │  │              ORCHESTRATOR                                │   │   │
│  │  │  • Permission enforcement                                │   │   │
│  │  │  • Input validation                                      │   │   │
│  │  │  • Rate limiting                                         │   │   │
│  │  └──────────────────────────────┬──────────────────────────┘   │   │
│  │                                 │                               │   │
│  │          ┌──────────────────────┼──────────────────────┐      │   │
│  │          │                      │                      │       │   │
│  │          ▼                      ▼                      ▼       │   │
│  │  ┌─────────────┐        ┌─────────────┐        ┌─────────────┐│   │
│  │  │   Agent A   │        │   Agent B   │        │   Agent C   ││   │
│  │  │ (sandboxed) │        │ (sandboxed) │        │ (sandboxed) ││   │
│  │  └─────────────┘        └─────────────┘        └─────────────┘│   │
│  │          │                      │                      │       │   │
│  │          └──────────────────────┼──────────────────────┘       │   │
│  │                                 │                               │   │
│  │                    Workspace Boundary                           │   │
│  │                                 │                               │   │
│  │  ┌──────────────────────────────┴──────────────────────────┐   │   │
│  │  │                    WORKSPACE                             │   │   │
│  │  │  .wingman/ │ projects/ │ inbox/ │ research/ │ logs/     │   │   │
│  │  └─────────────────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Workspace Isolation

### Directory Sandbox

All file operations are confined to the workspace root directory.

```yaml
# .wingman/config/workspace.yaml
workspace:
  root: ~/wingman-workspace

  # No operations allowed outside this directory
  allow_outside_access: false

  # Symlinks pointing outside are not followed
  follow_symlinks: false
```

### Enforcement Rules

| Operation | Allowed | Example |
|-----------|---------|---------|
| Read file in workspace | ✅ | `projects/alpha/context.md` |
| Write file in workspace | ✅ | `drafts/email.md` |
| Read file outside workspace | ❌ | `/etc/passwd` |
| Write file outside workspace | ❌ | `~/.ssh/authorized_keys` |
| Execute shell command | ❌ | `rm -rf /` |
| Access environment variables | Limited | Only explicitly allowed |

### Implementation

```typescript
// Path validation before any file operation
function validatePath(requestedPath: string): string {
  const resolved = path.resolve(workspaceRoot, requestedPath);

  if (!resolved.startsWith(workspaceRoot)) {
    throw new SecurityError('Path traversal detected');
  }

  return resolved;
}
```

---

## Permission Tiers

### Tier 1: Autonomous

Actions that Wingman can perform without asking.

```yaml
autonomous:
  - bot_email          # Bot's own email account
  - memory             # Memory layer files
  - channels           # Configured messaging channels
  - web_search         # Allowed MCP search servers
  - skills_core        # Core skills execution
```

**Rationale:** These are safe operations that:
- Only affect Wingman's own data
- Don't expose user's private information
- Don't perform destructive actions

### Tier 2: Read-Only

Actions configured once via OAuth, then allowed autonomously.

```yaml
readonly:
  - user_email:
      gmail: "label:Wingman"     # Only labeled emails
      outlook: "folder:Wingman"  # Only folder contents

  - calendar:
      read: true
      write: false               # Write requires Tier 3
```

**Rationale:** Limited scope access that:
- User explicitly granted via OAuth
- Restricted to specific labels/folders
- Cannot modify or delete

### Tier 3: Elevated

Actions that require explicit approval per occurrence.

```yaml
elevated:
  - send_email_as_user:
      require_approval: true
      timeout: 5m
      persistent_grant: false    # Always ask (optional)

  - calendar_write:
      require_approval: true
      timeout: 10m

  - access_unrestricted_email:
      require_approval: true
      timeout: 15m
```

**Rationale:** High-impact actions that:
- Could affect user's reputation (sending emails as them)
- Could cause data loss (deleting emails)
- Could expose sensitive information (reading all emails)

---

## Permission Request Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                   PERMISSION REQUEST FLOW                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Agent attempts elevated action                              │
│     │                                                            │
│     ▼                                                            │
│  2. Orchestrator creates permission request                     │
│     ┌─────────────────────────────────────────┐                 │
│     │ REQUEST_ID: perm_abc123                  │                 │
│     │ ACTION: send_email_as_user              │                 │
│     │ SCOPE: gmail.send                       │                 │
│     │ DETAILS:                                │                 │
│     │   to: sarah@company.com                 │                 │
│     │   subject: Monthly Report               │                 │
│     │   attachments: report.pdf               │                 │
│     │ EXPIRES: 5 minutes                      │                 │
│     └─────────────────────────────────────────┘                 │
│     │                                                            │
│     ▼                                                            │
│  3. Notify user via default channel                             │
│     ┌─────────────────────────────────────────┐                 │
│     │ 🔐 Permission Request                    │                 │
│     │                                          │                 │
│     │ Wingman wants to send email AS YOU:     │                 │
│     │                                          │                 │
│     │ To: sarah@company.com                   │                 │
│     │ Subject: Monthly Report                 │                 │
│     │ Attachment: report.pdf (245 KB)         │                 │
│     │                                          │                 │
│     │ /approve perm_abc123                    │                 │
│     │ /approve perm_abc123 1h                 │                 │
│     │ /approve perm_abc123 24h                │                 │
│     │ /deny perm_abc123                       │                 │
│     └─────────────────────────────────────────┘                 │
│     │                                                            │
│     ├──────────────┬──────────────┬──────────────┐              │
│     ▼              ▼              ▼              ▼              │
│  4a. Approved   4b. Denied    4c. Timeout    4d. Grant         │
│     │              │              │              │               │
│     ▼              ▼              ▼              ▼               │
│  Execute       Abort        Auto-deny     Remember grant       │
│     │              │              │              │               │
│     └──────────────┴──────────────┴──────────────┘              │
│                         │                                        │
│                         ▼                                        │
│  5. Log to PERMISSIONS.md                                       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Grant Types

| Type | Duration | Use Case |
|------|----------|----------|
| `once` | Single action | One-time email send |
| `1h` | 1 hour | Batch operations |
| `24h` | 24 hours | Full work day |
| `7d` | 7 days | Week-long project |
| `permanent` | Until revoked | Trusted operation |

### Grant Storage

```json
// STATE.json
{
  "active_grants": [
    {
      "id": "grant_xyz",
      "scope": "gmail.send_as_user",
      "granted_at": "2026-02-20T10:00:00Z",
      "expires_at": "2026-02-20T11:00:00Z",
      "granted_via": "telegram",
      "request_id": "perm_abc123"
    }
  ]
}
```

---

## MCP Server Whitelist

Wingman only communicates with pre-approved MCP servers.

### Default Whitelist

```yaml
# .wingman/config/mcp-whitelist.yaml
mcp_servers:
  # Core - Always allowed
  web-search:
    enabled: true
    provider: brave
    rate_limit: 20/hour
    description: "Web search via Brave Search API"

  # Email providers
  gmail:
    enabled: true
    scopes:
      - gmail.readonly
      - gmail.send
      - gmail.labels
    description: "Google Gmail API"

  outlook:
    enabled: true
    scopes:
      - Mail.Read
      - Mail.Send
    description: "Microsoft Outlook API"

  # Optional - Disabled by default
  calendar:
    enabled: false
    scopes:
      - calendar.readonly
      - calendar.events
    description: "Calendar integration"

  analytics:
    enabled: false
    description: "Analytics data access"

  # Custom servers - Require explicit approval
  custom: []
```

### Adding Custom MCP Servers

1. **Add to config:**
```yaml
custom:
  - name: my-custom-server
    enabled: true
    requires_approval: true
    endpoint: https://my-mcp-server.example.com
    description: "Custom integration"
```

2. **Approve via command:**
```
/mcp enable my-custom-server
```

### Enforcement

```typescript
async function callMCPServer(serverName: string, action: string, params: any) {
  const server = mcpWhitelist.get(serverName);

  if (!server) {
    throw new SecurityError(`MCP server '${serverName}' not whitelisted`);
  }

  if (!server.enabled) {
    throw new SecurityError(`MCP server '${serverName}' is disabled`);
  }

  if (server.requires_approval) {
    await requestPermission(`mcp.${serverName}.${action}`);
  }

  return await mcpClient.call(server.endpoint, action, params);
}
```

---

## Rate Limiting

Prevent abuse and API quota exhaustion.

### Default Limits

| Operation | Limit | Window |
|-----------|-------|--------|
| Email send | 10 | per hour |
| Web search | 20 | per hour |
| File export | 20 | per day |
| Permission requests | 5 | per hour |
| Agent spawn | 50 | per hour |

### Configuration

```yaml
# .wingman/config/workspace.yaml
rate_limits:
  email_send:
    limit: 10
    window: 3600  # seconds

  web_search:
    limit: 20
    window: 3600

  permission_request:
    limit: 5
    window: 3600
```

### Implementation

```typescript
class RateLimiter {
  private limits: Map<string, number[]> = new Map();

  async checkLimit(operation: string): Promise<boolean> {
    const config = rateLimits[operation];
    const now = Date.now();
    const windowStart = now - config.window * 1000;

    let timestamps = this.limits.get(operation) || [];
    timestamps = timestamps.filter(t => t > windowStart);

    if (timestamps.length >= config.limit) {
      return false;
    }

    timestamps.push(now);
    this.limits.set(operation, timestamps);
    return true;
  }
}
```

---

## Audit Logging

All security-relevant actions are logged.

### Log Location

```
workspace/logs/
└── 2026-02/
    ├── activity.log       # General activity
    ├── permissions.log    # Permission grants/revokes
    └── security.log       # Security events
```

### Log Format

```
[TIMESTAMP] [LEVEL] [CATEGORY] Message
[CONTEXT] key=value key=value
```

### Examples

```
[2026-02-20T10:00:00Z] [INFO] [PERMISSION] Permission granted
[CONTEXT] scope=gmail.send_as_user duration=1h user=telegram:123456

[2026-02-20T10:05:00Z] [INFO] [EMAIL] Email sent
[CONTEXT] from=bot to=sarah@company.com subject="Monthly Report"

[2026-02-20T10:10:00Z] [WARN] [SECURITY] Path traversal attempt blocked
[CONTEXT] requested=/etc/passwd agent=email-agent

[2026-02-20T10:15:00Z] [INFO] [MCP] MCP server called
[CONTEXT] server=gmail action=send message_id=msg_123
```

### PERMISSIONS.md

Human-readable audit trail:

```markdown
# Permission Audit Log

## 2026-02-20

### 10:00 - Permission Granted
- **Scope:** gmail.send_as_user
- **Duration:** 1 hour
- **Via:** Telegram (@username)
- **Reason:** Send monthly report to sarah@company.com
- **Result:** Approved

### 10:05 - Permission Used
- **Action:** Send email as user
- **To:** sarah@company.com
- **Subject:** Monthly Report
- **Result:** Success

### 11:00 - Grant Expired
- **Scope:** gmail.send_as_user
- **Granted at:** 10:00
- **Expired:** Automatically
```

---

## Threat Model

### Considered Threats

| Threat | Mitigation |
|--------|------------|
| Path traversal | Workspace boundary validation |
| Arbitrary code execution | No shell access, sandboxed agents |
| Data exfiltration | MCP whitelist, no direct network |
| Permission bypass | Centralized permission checks |
| Token theft | Encrypted storage, short-lived tokens |
| Rate limit bypass | Per-operation tracking |
| Session hijacking | Channel-specific authentication |

### Out of Scope

| Threat | Reason |
|--------|--------|
| Physical access | Assume trusted environment |
| Compromised Claude API | Outside our control |
| OS-level exploits | Assume hardened OS |

---

## Security Checklist

### Before Deployment

- [ ] Workspace root is properly configured
- [ ] MCP whitelist only includes necessary servers
- [ ] Rate limits are configured
- [ ] Permission tiers are enforced
- [ ] Audit logging is enabled
- [ ] OAuth tokens are encrypted at rest

### Regular Reviews

- [ ] Review PERMISSIONS.md for unusual grants
- [ ] Check security.log for blocked attempts
- [ ] Audit MCP whitelist for unused servers
- [ ] Verify rate limits are appropriate

---

## Incident Response

### If Permission Bypass Suspected

1. Revoke all active grants: `/revoke all`
2. Review PERMISSIONS.md for unauthorized grants
3. Check security.log for anomalies
4. Rotate OAuth tokens if compromised

### If Data Exfiltration Suspected

1. Disable all MCP servers: `/mcp disable all`
2. Review all file operations in activity.log
3. Audit workspace for unexpected files
4. Consider workspace recreation

---

## Configuration Reference

### Complete Security Config

```yaml
# .wingman/config/security.yaml
security:
  # Workspace isolation
  workspace:
    root: ~/wingman-workspace
    allow_outside_access: false
    follow_symlinks: false

  # Execution restrictions
  execution:
    allow_shell: false
    allow_eval: false
    allowed_env_vars:
      - WINGMAN_*
      - TZ

  # Permission settings
  permissions:
    default_timeout: 5m
    max_grant_duration: 7d
    require_reauth_after: 24h

  # Rate limiting
  rate_limits:
    email_send:
      limit: 10
      window: 3600
    web_search:
      limit: 20
      window: 3600
    permission_request:
      limit: 5
      window: 3600

  # Audit settings
  audit:
    enabled: true
    log_level: info
    retention_days: 30
    include_context: true
```

---

## References

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical architecture
- [MVP_REQUIREMENTS.md](./MVP_REQUIREMENTS.md) - MVP scope
- [SKILLS_SCHEMA.md](./SKILLS_SCHEMA.md) - Skill format
