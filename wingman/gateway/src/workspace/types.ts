/**
 * Core types for the Wingman workspace system
 */

// ============================================================================
// Workspace Configuration
// ============================================================================

export interface WorkspaceConfig {
  version: string;
  name: string;
  created: string;
  lastUpdated: string;
  defaultProject: string | null;
  user: UserProfile;
  settings: WorkspaceSettings;
}

export interface WorkspaceSettings {
  timezone: string;
  language: string;
  defaultChannel: 'telegram' | 'discord';
  digest: DigestSettings;
  security: SecuritySettings;
}

export interface UserProfile {
  name: string;
  email: string;
  timezone: string;
  preferredTone: 'formal' | 'casual' | 'professional';
}

export interface DigestSettings {
  enabled: boolean;
  time: string; // cron format or "08:00"
  includeEmails: boolean;
  includeResearch: boolean;
  includeTasks: boolean;
}

export interface SecuritySettings {
  sandboxEnabled: boolean;
  mcpWhitelistOnly: boolean;
  auditLogging: boolean;
}

// ============================================================================
// Memory System
// ============================================================================

export interface Memory {
  user: UserMemory;
  preferences: PreferenceMemory;
  contacts: ContactMemory[];
  grants: GrantMemory[];
  history: HistoryEntry[];
}

export interface UserMemory {
  name: string;
  role: string;
  timezone: string;
  preferredTone: string;
}

export interface PreferenceMemory {
  emailSignOff: string;
  format: 'bullets' | 'paragraphs';
  alwaysInclude: string[];
}

export interface ContactMemory {
  name: string;
  email: string;
  priority: 'high' | 'medium' | 'low';
  notes: string;
}

export interface GrantMemory {
  scope: string;
  granted: string;
  expires: string;
}

export interface HistoryEntry {
  date: string;
  type: 'research' | 'email' | 'task' | 'digest';
  summary: string;
}

// ============================================================================
// State Management
// ============================================================================

export interface State {
  lastUpdated: string;
  activeProject: string | null;
  activeSession: Session | null;
  pendingTasks: PendingTask[];
  activeGrants: ActiveGrant[];
  stats: WorkspaceStats;
}

export interface Session {
  channel: 'telegram' | 'discord' | 'web';
  chatId: string;
  userId: string;
  startedAt: string;
}

export interface PendingTask {
  id: string;
  type: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  createdAt: string;
}

export interface ActiveGrant {
  scope: string;
  grantedAt: string;
  expiresAt: string;
}

export interface WorkspaceStats {
  emailsProcessed: number;
  emailsSent: number;
  researchQueries: number;
  digestsGenerated: number;
}

// ============================================================================
// Project System
// ============================================================================

export interface Project {
  name: string;
  displayName: string;
  description: string;
  created: string;
  lastAccessed: string;
  context: string; // path to context.md
  tasks: string; // path to tasks.json
  memory: string; // path to memory.md
}

export interface ProjectContext {
  name: string;
  description: string;
  techStack: string[];
  conventions: string[];
  activeSince: string;
  notes: string;
}

// ============================================================================
// MCP Whitelist
// ============================================================================

export interface MCPWhitelist {
  servers: MCPServerConfig[];
}

export interface MCPServerConfig {
  name: string;
  enabled: boolean;
  provider?: string;
  scopes?: string[];
  rateLimit?: string;
  requiresApproval?: boolean;
}

// ============================================================================
// Channels Configuration
// ============================================================================

export interface ChannelsConfig {
  telegram?: TelegramConfig;
  discord?: DiscordConfig;
}

export interface TelegramConfig {
  enabled: boolean;
  botToken: string;
  allowedUsers: number[];
}

export interface DiscordConfig {
  enabled: boolean;
  botToken: string;
  clientId: string;
  allowedGuilds: string[];
}

// ============================================================================
// Permissions Configuration
// ============================================================================

export interface PermissionsConfig {
  autonomous: AutonomousPermissions;
  readOnly: ReadOnlyPermissions;
  elevated: ElevatedPermissions;
}

export interface AutonomousPermissions {
  botEmail: { read: boolean; write: boolean; send: boolean };
  memory: { read: boolean; write: boolean };
  channels: { send: boolean; receive: boolean };
  webResearch: { search: boolean };
}

export interface ReadOnlyPermissions {
  userEmail: {
    gmail: string; // label filter
    outlook: string; // folder filter
  };
  calendar: { read: boolean };
}

export interface ElevatedPermissions {
  sendEmailAsUser: { requireApproval: boolean; timeout: string };
  calendarWrite: { requireApproval: boolean; timeout: string };
}

// ============================================================================
// Push Configuration
// ============================================================================

export interface PushConfig {
  schedules: ScheduleConfig[];
  reminders: RemindersConfig;
  monitoring: MonitoringConfig;
}

export interface ScheduleConfig {
  name: string;
  enabled: boolean;
  cron: string;
  channel: 'telegram' | 'discord';
  task: string;
}

export interface RemindersConfig {
  enabled: boolean;
  defaultChannel: 'telegram' | 'discord';
}

export interface MonitoringConfig {
  enabled: boolean;
  checks: MonitoringCheck[];
}

export interface MonitoringCheck {
  name: string;
  type: 'http' | 'tcp';
  target: string;
  interval: string;
}

// ============================================================================
// Sandbox Security
// ============================================================================

export interface SandboxConfig {
  workspaceRoot: string;
  allowedPaths: string[];
  deniedPatterns: string[];
  maxFileSize: number;
  allowedExtensions: string[];
}

export interface SecurityViolation {
  type: 'path_traversal' | 'unauthorized_access' | 'size_limit' | 'extension_denied';
  path: string;
  timestamp: string;
  details: string;
}
