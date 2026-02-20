/**
 * Channel Module Index
 * Exports all channel-related functionality
 */

export * from './types.js';
export * from './chunker.js';
export * from './telegram.js';
export * from './discord.js';
export * from './inbox.js';

// Re-export commonly used classes
import { TelegramChannel, createTelegramChannel } from './telegram.js';
import { DiscordChannel, createDiscordChannel } from './discord.js';
import { MessageChunker, createChunker } from './chunker.js';
import { InboxOutboxManager } from './inbox.js';
import { ChannelsConfig } from './types.js';

export {
  TelegramChannel,
  DiscordChannel,
  MessageChunker,
  InboxOutboxManager,
  createTelegramChannel,
  createDiscordChannel,
  createChunker,
};

/**
 * Channel Manager
 * Manages all active channels
 */
export class ChannelManager {
  private telegram: TelegramChannel | null = null;
  private discord: DiscordChannel | null = null;
  private inboxOutbox: InboxOutboxManager;

  constructor(
    private config: ChannelsConfig,
    workspacePath: string
  ) {
    this.inboxOutbox = new InboxOutboxManager(workspacePath);
  }

  /**
   * Initialize and start all enabled channels
   */
  async start(): Promise<void> {
    await this.inboxOutbox.initialize();

    // Start Telegram if enabled
    if (this.config.telegram?.enabled) {
      this.telegram = createTelegramChannel(this.config.telegram);

      // Forward messages to inbox
      this.telegram.onMessage(async (msg) => {
        await this.inboxOutbox.writeInboxMessage({
          channel: msg.channelId,
          chatId: msg.chatId,
          userId: msg.userId,
          content: msg.content,
          type: msg.type,
          replyTo: msg.replyTo,
          metadata: msg.metadata,
        });
      });

      await this.telegram.connect();
    }

    // Start Discord if enabled
    if (this.config.discord?.enabled) {
      this.discord = createDiscordChannel(this.config.discord);

      // Forward messages to inbox
      this.discord.onMessage(async (msg) => {
        await this.inboxOutbox.writeInboxMessage({
          channel: msg.channelId,
          chatId: msg.chatId,
          userId: msg.userId,
          content: msg.content,
          type: msg.type,
          replyTo: msg.replyTo,
          metadata: msg.metadata,
        });
      });

      await this.discord.connect();
    }
  }

  /**
   * Stop all channels
   */
  async stop(): Promise<void> {
    if (this.telegram) {
      await this.telegram.disconnect();
    }
    if (this.discord) {
      await this.discord.disconnect();
    }
  }

  /**
   * Send message through appropriate channel
   */
  async sendMessage(
    channel: 'telegram' | 'discord',
    chatId: string,
    content: string,
    options?: {
      parseMode?: 'markdown' | 'html' | 'plain';
      replyTo?: string;
    }
  ): Promise<{ success: boolean; error?: string }> {
    if (channel === 'telegram' && this.telegram) {
      const result = await this.telegram.sendMessage(chatId, {
        text: content,
        parseMode: options?.parseMode,
        replyTo: options?.replyTo,
      });
      return { success: result.success, error: result.error };
    }

    if (channel === 'discord' && this.discord) {
      const result = await this.discord.sendMessage(chatId, {
        text: content,
        parseMode: options?.parseMode,
        replyTo: options?.replyTo,
      });
      return { success: result.success, error: result.error };
    }

    return { success: false, error: `Channel ${channel} not connected` };
  }

  /**
   * Send typing indicator
   */
  async sendTyping(channel: 'telegram' | 'discord', chatId: string): Promise<void> {
    if (channel === 'telegram' && this.telegram) {
      await this.telegram.sendTypingIndicator(chatId);
    }
    if (channel === 'discord' && this.discord) {
      await this.discord.sendTypingIndicator(chatId);
    }
  }

  /**
   * Get inbox/outbox manager
   */
  getInboxOutbox(): InboxOutboxManager {
    return this.inboxOutbox;
  }

  /**
   * Check channel status
   */
  getStatus(): {
    telegram: { enabled: boolean; connected: boolean };
    discord: { enabled: boolean; connected: boolean };
  } {
    return {
      telegram: {
        enabled: !!this.config.telegram?.enabled,
        connected: this.telegram?.isConnected() ?? false,
      },
      discord: {
        enabled: !!this.config.discord?.enabled,
        connected: this.discord?.isConnected() ?? false,
      },
    };
  }
}
