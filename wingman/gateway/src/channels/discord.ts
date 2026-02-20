/**
 * Discord Channel
 * Implements channel interface for Discord using discord.js
 */

import {
  Client,
  GatewayIntentBits,
  Message as DiscordMessage,
  TextChannel,
  Events,
} from 'discord.js';
import {
  Channel,
  ChannelName,
  IncomingMessage,
  OutgoingMessage,
  MessageResult,
  ChannelError,
  DiscordConfig,
} from './types.js';
import { createChunker, MessageChunker } from './chunker.js';

export class DiscordChannel implements Channel {
  readonly name: ChannelName = 'discord';
  readonly type: 'messaging' | 'collaboration' = 'messaging';

  private client: Client | null = null;
  private config: DiscordConfig;
  private chunker: MessageChunker;
  private connected = false;
  private messageCallbacks: Array<(msg: IncomingMessage) => void> = [];
  private errorCallbacks: Array<(error: ChannelError) => void> = [];

  constructor(config: DiscordConfig) {
    this.config = config;
    this.chunker = createChunker('discord');
  }

  /**
   * Connect to Discord
   */
  async connect(): Promise<void> {
    if (!this.config.enabled) {
      console.log('[Discord] Channel is disabled');
      return;
    }

    if (!this.config.botToken) {
      throw new Error('Discord bot token is required');
    }

    try {
      this.client = new Client({
        intents: [
          GatewayIntentBits.Guilds,
          GatewayIntentBits.GuildMessages,
          GatewayIntentBits.MessageContent,
        ],
      });

      // Set up event handlers
      this.client.once(Events.ClientReady, (readyClient) => {
        console.log(`[Discord] Connected as ${readyClient.user.tag}`);
        this.connected = true;
      });

      this.client.on(Events.MessageCreate, (message) => this.handleMessage(message));

      this.client.on(Events.Error, (error) => {
        const channelError: ChannelError = {
          channel: 'discord',
          code: 'CLIENT_ERROR',
          message: error.message,
          timestamp: new Date(),
          recoverable: true,
        };
        this.notifyError(channelError);
      });

      // Login
      await this.client.login(this.config.botToken);
    } catch (error) {
      this.connected = false;
      const channelError: ChannelError = {
        channel: 'discord',
        code: 'CONNECTION_FAILED',
        message: error instanceof Error ? error.message : 'Failed to connect',
        timestamp: new Date(),
        recoverable: true,
      };
      this.notifyError(channelError);
      throw error;
    }
  }

  /**
   * Disconnect from Discord
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      this.client.destroy();
      this.client = null;
    }
    this.connected = false;
    console.log('[Discord] Disconnected');
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.connected && this.client !== null && this.client.isReady();
  }

  /**
   * Send a message
   */
  async sendMessage(chatId: string, message: OutgoingMessage): Promise<MessageResult> {
    if (!this.client || !this.connected) {
      return {
        success: false,
        error: 'Channel not connected',
      };
    }

    try {
      // Get the channel
      const channel = await this.client.channels.fetch(chatId);
      if (!channel || !channel.isTextBased()) {
        return {
          success: false,
          error: 'Channel not found or not text-based',
        };
      }

      // Chunk message if necessary
      const chunks = this.chunker.chunkWithMarkers(message.text);

      let lastMessageId: string | undefined;

      for (const chunk of chunks) {
        const sent = await (channel as TextChannel).send({
          content: chunk.text,
          reply: message.replyTo
            ? { messageReference: message.replyTo, failIfNotExists: false }
            : undefined,
        });
        lastMessageId = sent.id;
      }

      return {
        success: true,
        messageId: lastMessageId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Send typing indicator
   */
  async sendTypingIndicator(chatId: string): Promise<void> {
    if (this.client && this.connected) {
      try {
        const channel = await this.client.channels.fetch(chatId);
        if (channel && channel.isTextBased()) {
          await (channel as TextChannel).sendTyping();
        }
      } catch {
        // Ignore typing indicator errors
      }
    }
  }

  /**
   * Register message callback
   */
  onMessage(callback: (msg: IncomingMessage) => void): void {
    this.messageCallbacks.push(callback);
  }

  /**
   * Register error callback
   */
  onError(callback: (error: ChannelError) => void): void {
    this.errorCallbacks.push(callback);
  }

  /**
   * Handle incoming message from discord.js
   */
  private async handleMessage(message: DiscordMessage): Promise<void> {
    // Ignore bot messages
    if (message.author.bot) return;

    // Check if guild is allowed
    if (message.guild && this.config.allowedGuilds.length > 0) {
      if (!this.config.allowedGuilds.includes(message.guild.id)) {
        console.log(`[Discord] Ignored message from unauthorized guild: ${message.guild.id}`);
        return;
      }
    }

    // Check if channel is allowed
    if (this.config.allowedChannels && this.config.allowedChannels.length > 0) {
      if (!this.config.allowedChannels.includes(message.channelId)) {
        console.log(`[Discord] Ignored message from unauthorized channel: ${message.channelId}`);
        return;
      }
    }

    const incomingMessage: IncomingMessage = {
      id: message.id,
      channelId: 'discord',
      chatId: message.channelId,
      userId: message.author.id,
      content: message.content,
      type: 'text',
      replyTo: message.reference?.messageId,
      timestamp: new Date(message.createdTimestamp),
      metadata: {
        username: message.author.username,
        displayName: message.author.displayName,
        guildId: message.guildId,
        channelName: message.channel.isTextBased()
          ? (message.channel as TextChannel).name
          : undefined,
      },
    };

    // Notify all callbacks
    for (const callback of this.messageCallbacks) {
      try {
        callback(incomingMessage);
      } catch (error) {
        console.error('[Discord] Error in message callback:', error);
      }
    }
  }

  /**
   * Notify error callbacks
   */
  private notifyError(error: ChannelError): void {
    for (const callback of this.errorCallbacks) {
      try {
        callback(error);
      } catch (err) {
        console.error('[Discord] Error in error callback:', err);
      }
    }
  }
}

/**
 * Create a Discord channel from config
 */
export function createDiscordChannel(config: DiscordConfig): DiscordChannel {
  return new DiscordChannel(config);
}
