/**
 * Channel Types
 * Common interfaces and types for all channel implementations
 */

// ============================================================================
// Channel Interface
// ============================================================================

export type ChannelName = 'telegram' | 'discord' | 'whatsapp' | 'imessage' | 'web';
export type ChannelType = 'messaging' | 'collaboration';

export interface Channel {
  // Identity
  readonly name: ChannelName;
  readonly type: ChannelType;

  // Connection
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  // Messaging
  sendMessage(chatId: string, message: OutgoingMessage): Promise<MessageResult>;
  sendTypingIndicator(chatId: string): Promise<void>;

  // Events
  onMessage(callback: (msg: IncomingMessage) => void): void;
  onError(callback: (error: ChannelError) => void): void;
}

// ============================================================================
// Messages
// ============================================================================

export interface IncomingMessage {
  id: string;
  channelId: ChannelName;
  chatId: string;
  userId: string;
  content: string;
  type: 'text' | 'photo' | 'document' | 'voice';
  replyTo?: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface OutgoingMessage {
  text: string;
  parseMode?: 'markdown' | 'html' | 'plain';
  replyTo?: string;
  metadata?: Record<string, unknown>;
}

export interface MessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface ChannelError {
  channel: ChannelName;
  code: string;
  message: string;
  timestamp: Date;
  recoverable: boolean;
}

// ============================================================================
// Message Chunking
// ============================================================================

export interface ChunkingConfig {
  maxLength: number;
  preserveCodeBlocks: boolean;
  preserveTables: boolean;
  addContinuationMarkers: boolean;
}

export interface MessageChunk {
  index: number;
  total: number;
  text: string;
  isFirst: boolean;
  isLast: boolean;
}

// ============================================================================
// Channel Configuration
// ============================================================================

export interface ChannelsConfig {
  telegram?: TelegramConfig;
  discord?: DiscordConfig;
}

export interface TelegramConfig {
  enabled: boolean;
  botToken: string;
  allowedUsers: number[];
  webhookUrl?: string;
  webhookPort?: number;
}

export interface DiscordConfig {
  enabled: boolean;
  botToken: string;
  clientId: string;
  allowedGuilds: string[];
  allowedChannels?: string[];
}

// ============================================================================
// Inbox/Outbox
// ============================================================================

export interface InboxMessage {
  id: string;
  receivedAt: string;
  channel: ChannelName;
  chatId: string;
  userId: string;
  content: string;
  type: 'text' | 'photo' | 'document' | 'voice';
  replyTo?: string;
  metadata?: Record<string, unknown>;
}

export interface OutboxMessage {
  id: string;
  createdAt: string;
  channel: ChannelName;
  chatId: string;
  content: string;
  parseMode?: 'markdown' | 'html' | 'plain';
  replyTo?: string;
  status: 'pending' | 'sent' | 'failed';
  sentAt?: string;
  error?: string;
}

// ============================================================================
// Channel Events
// ============================================================================

export type ChannelEventType =
  | 'message_received'
  | 'message_sent'
  | 'message_failed'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface ChannelEvent {
  type: ChannelEventType;
  channel: ChannelName;
  timestamp: Date;
  data?: unknown;
}
