/**
 * Workspace Initializer
 * Creates the wingman workspace structure with all necessary directories and files
 */

import * as path from 'path';
import fs from 'fs-extra';
import { stringify } from 'yaml';
import {
  WorkspaceConfig,
  Memory,
  State,
  MCPWhitelist,
  PermissionsConfig,
  PushConfig,
} from './types.js';

export const WORKSPACE_VERSION = '0.1.0';

/**
 * Default workspace configuration
 */
function getDefaultWorkspaceConfig(workspaceName: string): WorkspaceConfig {
  return {
    version: WORKSPACE_VERSION,
    name: workspaceName,
    created: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
    defaultProject: null,
    user: {
      name: 'User',
      email: '',
      timezone: 'UTC',
      preferredTone: 'professional',
    },
    settings: {
      timezone: 'UTC',
      language: 'en',
      defaultChannel: 'telegram',
      digest: {
        enabled: true,
        time: '08:00',
        includeEmails: true,
        includeResearch: true,
        includeTasks: true,
      },
      security: {
        sandboxEnabled: true,
        mcpWhitelistOnly: true,
        auditLogging: true,
      },
    },
  };
}

/**
 * Default memory content
 */
function getDefaultMemory(): Memory {
  return {
    user: {
      name: 'User',
      role: '',
      timezone: 'UTC',
      preferredTone: 'professional',
    },
    preferences: {
      emailSignOff: 'Best regards',
      format: 'bullets',
      alwaysInclude: ['TL;DR'],
    },
    contacts: [],
    grants: [],
    history: [],
  };
}

/**
 * Default state
 */
function getDefaultState(): State {
  return {
    lastUpdated: new Date().toISOString(),
    activeProject: null,
    activeSession: null,
    pendingTasks: [],
    activeGrants: [],
    stats: {
      emailsProcessed: 0,
      emailsSent: 0,
      researchQueries: 0,
      digestsGenerated: 0,
    },
  };
}

/**
 * Default MCP whitelist
 */
function getDefaultMCPWhitelist(): MCPWhitelist {
  return {
    servers: [
      { name: 'web-search', enabled: true, provider: 'brave', rateLimit: '20/hour' },
      { name: 'gmail', enabled: true, scopes: ['gmail.readonly', 'gmail.send', 'gmail.labels'] },
      { name: 'outlook', enabled: true, scopes: ['Mail.Read', 'Mail.Send'] },
      { name: 'calendar', enabled: false },
    ],
  };
}

/**
 * Default permissions configuration
 */
function getDefaultPermissions(): PermissionsConfig {
  return {
    autonomous: {
      botEmail: { read: true, write: true, send: true },
      memory: { read: true, write: true },
      channels: { send: true, receive: true },
      webResearch: { search: true },
    },
    readOnly: {
      userEmail: {
        gmail: 'label:Wingman',
        outlook: 'folder:Wingman',
      },
      calendar: { read: true },
    },
    elevated: {
      sendEmailAsUser: { requireApproval: true, timeout: '5m' },
      calendarWrite: { requireApproval: true, timeout: '10m' },
    },
  };
}

/**
 * Default push configuration
 */
function getDefaultPushConfig(): PushConfig {
  return {
    schedules: [
      {
        name: 'morning_digest',
        enabled: true,
        cron: '0 8 * * *',
        channel: 'telegram',
        task: 'generate morning digest',
      },
      {
        name: 'weekly_summary',
        enabled: true,
        cron: '0 9 * * 1',
        channel: 'telegram',
        task: 'generate weekly summary',
      },
    ],
    reminders: {
      enabled: true,
      defaultChannel: 'telegram',
    },
    monitoring: {
      enabled: false,
      checks: [],
    },
  };
}

/**
 * Default channels configuration
 */
function getDefaultChannelsConfig() {
  return {
    telegram: {
      enabled: false,
      botToken: '',
      allowedUsers: [],
    },
    discord: {
      enabled: false,
      botToken: '',
      clientId: '',
      allowedGuilds: [],
    },
  };
}

/**
 * Directory structure for the workspace
 */
const WORKSPACE_DIRS = [
  '.wingman',
  '.wingman/skills',
  '.wingman/skills/core',
  '.wingman/skills/core/communication',
  '.wingman/skills/core/research',
  '.wingman/skills/core/productivity',
  '.wingman/skills/core/analytics',
  '.wingman/skills/custom',
  '.wingman/memory',
  '.wingman/agents',
  '.wingman/config',
  'projects',
  'projects/default',
  'references',
  'references/docs',
  'references/best-practices',
  'references/knowledge',
  'inbox',
  'inbox/emails',
  'inbox/tasks',
  'drafts',
  'research',
  'archive',
  'logs',
];

/**
 * Initialize a new workspace
 */
export async function initializeWorkspace(workspacePath: string, name?: string): Promise<{
  success: boolean;
  path: string;
  created: string[];
  errors: string[];
}> {
  const result = {
    success: true,
    path: workspacePath,
    created: [] as string[],
    errors: [] as string[],
  };

  const workspaceName = name || path.basename(workspacePath);

  try {
    // Create root workspace directory
    await fs.ensureDir(workspacePath);
    result.created.push(workspacePath);

    // Create all subdirectories
    for (const dir of WORKSPACE_DIRS) {
      const dirPath = path.join(workspacePath, dir);
      await fs.ensureDir(dirPath);
      result.created.push(dirPath);
    }

    // Create configuration files
    const configDir = path.join(workspacePath, '.wingman', 'config');
    const memoryDir = path.join(workspacePath, '.wingman', 'memory');

    // workspace.yaml
    await fs.writeFile(
      path.join(configDir, 'workspace.yaml'),
      stringify(getDefaultWorkspaceConfig(workspaceName))
    );
    result.created.push(path.join(configDir, 'workspace.yaml'));

    // channels.yaml
    await fs.writeFile(
      path.join(configDir, 'channels.yaml'),
      stringify(getDefaultChannelsConfig())
    );
    result.created.push(path.join(configDir, 'channels.yaml'));

    // mcp-whitelist.yaml
    await fs.writeFile(
      path.join(configDir, 'mcp-whitelist.yaml'),
      stringify(getDefaultMCPWhitelist())
    );
    result.created.push(path.join(configDir, 'mcp-whitelist.yaml'));

    // permissions.yaml
    await fs.writeFile(
      path.join(configDir, 'permissions.yaml'),
      stringify(getDefaultPermissions())
    );
    result.created.push(path.join(configDir, 'permissions.yaml'));

    // push.yaml
    await fs.writeFile(
      path.join(configDir, 'push.yaml'),
      stringify(getDefaultPushConfig())
    );
    result.created.push(path.join(configDir, 'push.yaml'));

    // MEMORY.md
    const memoryContent = generateMemoryMarkdown(getDefaultMemory());
    await fs.writeFile(path.join(memoryDir, 'MEMORY.md'), memoryContent);
    result.created.push(path.join(memoryDir, 'MEMORY.md'));

    // PREFERENCES.md
    const preferencesContent = generatePreferencesMarkdown();
    await fs.writeFile(path.join(memoryDir, 'PREFERENCES.md'), preferencesContent);
    result.created.push(path.join(memoryDir, 'PREFERENCES.md'));

    // PERMISSIONS.md (audit log)
    const permissionsAuditContent = generatePermissionsAuditMarkdown();
    await fs.writeFile(path.join(memoryDir, 'PERMISSIONS.md'), permissionsAuditContent);
    result.created.push(path.join(memoryDir, 'PERMISSIONS.md'));

    // STATE.json
    await fs.writeJson(path.join(memoryDir, 'STATE.json'), getDefaultState(), { spaces: 2 });
    result.created.push(path.join(memoryDir, 'STATE.json'));

    // Create default project
    const defaultProjectDir = path.join(workspacePath, 'projects', 'default');
    await createDefaultProject(defaultProjectDir);
    result.created.push(path.join(defaultProjectDir, 'context.md'));
    result.created.push(path.join(defaultProjectDir, 'tasks.json'));
    result.created.push(path.join(defaultProjectDir, 'memory.md'));

    // Create .gitignore
    const gitignoreContent = generateGitignore();
    await fs.writeFile(path.join(workspacePath, '.gitignore'), gitignoreContent);
    result.created.push(path.join(workspacePath, '.gitignore'));

    // Create README.md
    const readmeContent = generateReadme(workspaceName);
    await fs.writeFile(path.join(workspacePath, 'README.md'), readmeContent);
    result.created.push(path.join(workspacePath, 'README.md'));

  } catch (error) {
    result.success = false;
    result.errors.push(error instanceof Error ? error.message : String(error));
  }

  return result;
}

/**
 * Create the default project
 */
async function createDefaultProject(projectDir: string): Promise<void> {
  // context.md
  const contextContent = `# Default Project

This is the default project context. Switch to a specific project when working on dedicated tasks.

## Description

General workspace for ad-hoc tasks and conversations.

## Notes

- Use this project for tasks that don't belong to a specific project
- Create new projects in \`projects/<name>/\` for dedicated workflows
`;

  await fs.writeFile(path.join(projectDir, 'context.md'), contextContent);

  // tasks.json
  const tasksContent = {
    project: 'default',
    last_updated: new Date().toISOString(),
    features: [],
  };
  await fs.writeJson(path.join(projectDir, 'tasks.json'), tasksContent, { spaces: 2 });

  // memory.md
  const memoryContent = `# Project Memory: Default

## Session Log

### ${new Date().toISOString().split('T')[0]}
- Project initialized

## Notes

Project-specific notes will be stored here.
`;
  await fs.writeFile(path.join(projectDir, 'memory.md'), memoryContent);
}

/**
 * Generate MEMORY.md content
 */
function generateMemoryMarkdown(memory: Memory): string {
  return `# Wingman Memory

> Last updated: ${new Date().toISOString()}

## User Profile

- **Name:** ${memory.user.name}
- **Role:** ${memory.user.role || '(not set)'}
- **Timezone:** ${memory.user.timezone}
- **Preferred tone:** ${memory.user.preferredTone}

## Communication Style

- **Email sign-off:** ${memory.preferences.emailSignOff}
- **Format:** ${memory.preferences.format}
- **Always include:** ${memory.preferences.alwaysInclude.join(', ')}

## Known Contacts

| Name | Email | Priority | Notes |
|------|-------|----------|-------|
${memory.contacts.length > 0 ? memory.contacts.map(c => `| ${c.name} | ${c.email} | ${c.priority} | ${c.notes} |`).join('\n') : '| (no contacts added) | | | |'}

## Active Grants

| Scope | Granted | Expires |
|-------|---------|---------|
${memory.grants.length > 0 ? memory.grants.map(g => `| ${g.scope} | ${g.granted} | ${g.expires} |`).join('\n') : '| (no active grants) | | |'}

## Research History

${memory.history.length > 0 ? memory.history.map(h => `- **${h.date}** (${h.type}): ${h.summary}`).join('\n') : '(no research history yet)'}

---

*This file is automatically maintained by Wingman. Edit manually to add contacts or preferences.*
`;
}

/**
 * Generate PREFERENCES.md content
 */
function generatePreferencesMarkdown(): string {
  return `# User Preferences

> This file stores learned and explicit preferences.

## Learned Preferences

Preferences that Wingman has learned from interactions will be stored here.

\`\`\`yaml
learned: {}
\`\`\`

## Email Preferences

\`\`\`yaml
email:
  default_tone: professional
  include_signature: true
  prefer_plain_text: false
\`\`\`

## Research Preferences

\`\`\`yaml
research:
  default_depth: standard  # quick, standard, deep
  include_sources: true
  max_sources: 5
\`\`\`

## Digest Preferences

\`\`\`yaml
digest:
  include_sections:
    - emails
    - tasks
    - research
  format: bullet_points
  max_items_per_section: 10
\`\`\`

---

*Edit this file to customize Wingman's behavior.*
`;
}

/**
 * Generate PERMISSIONS.md audit log
 */
function generatePermissionsAuditMarkdown(): string {
  return `# Permission Audit Log

> All permission grants, revocations, and elevated actions are logged here.

## Log Entries

| Timestamp | Action | Scope | Result | Details |
|-----------|--------|-------|--------|---------|
| ${new Date().toISOString()} | workspace_init | all | granted | Workspace initialized |

---

*This file is automatically maintained by Wingman for audit purposes.*
`;
}

/**
 * Generate .gitignore content
 */
function generateGitignore(): string {
  return `# Wingman Workspace .gitignore

# Secrets and credentials
.wingman/config/channels.yaml
*.env
*.env.local
*.pem
*.key

# Logs
logs/
*.log

# Temporary files
*.tmp
*.temp
.tmp/

# OS files
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
*.swp
*.swo

# Node modules (if any custom scripts)
node_modules/

# Draft and inbox items (user may want to exclude)
# drafts/
# inbox/
`;
}

/**
 * Generate README.md content
 */
function generateReadme(name: string): string {
  return `# ${name}

> Wingman Workspace - AI Copilot

## Quick Start

1. Configure channels in \`.wingman/config/channels.yaml\`
2. Edit \`.wingman/memory/MEMORY.md\` with your profile
3. Start the gateway: \`npm run start\`

## Structure

\`\`\`
${name}/
├── .wingman/           # Wingman system files
│   ├── config/         # Configuration files
│   ├── memory/         # Persistent memory
│   ├── skills/         # Core and custom skills
│   └── agents/         # Agent configurations
├── projects/           # Project contexts
├── references/         # Reference documents
├── inbox/              # Incoming items
├── drafts/             # Work in progress
├── research/           # Research outputs
├── archive/            # Completed items
└── logs/               # Activity logs
\`\`\`

## Documentation

- [Architecture](../docs/ARCHITECTURE.md)
- [MVP Requirements](../docs/MVP_REQUIREMENTS.md)
- [Skills Schema](../docs/SKILLS_SCHEMA.md)

---

*Created by Wingman on ${new Date().toISOString().split('T')[0]}*
`;
}

/**
 * Check if a directory is a valid Wingman workspace
 */
export async function isValidWorkspace(workspacePath: string): Promise<boolean> {
  const requiredPaths = [
    '.wingman',
    '.wingman/config',
    '.wingman/memory',
    '.wingman/skills',
    'projects',
    '.wingman/config/workspace.yaml',
    '.wingman/memory/STATE.json',
  ];

  for (const reqPath of requiredPaths) {
    const fullPath = path.join(workspacePath, reqPath);
    if (!(await fs.pathExists(fullPath))) {
      return false;
    }
  }

  return true;
}

/**
 * Get workspace info
 */
export async function getWorkspaceInfo(workspacePath: string): Promise<{
  valid: boolean;
  config?: WorkspaceConfig;
  state?: State;
  error?: string;
}> {
  try {
    const valid = await isValidWorkspace(workspacePath);
    if (!valid) {
      return { valid: false, error: 'Not a valid Wingman workspace' };
    }

    const configPath = path.join(workspacePath, '.wingman', 'config', 'workspace.yaml');
    const statePath = path.join(workspacePath, '.wingman', 'memory', 'STATE.json');

    const { default: yaml } = await import('yaml');
    const configContent = await fs.readFile(configPath, 'utf-8');
    const config = yaml.parse(configContent) as WorkspaceConfig;

    const state = await fs.readJson(statePath) as State;

    return { valid: true, config, state };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
