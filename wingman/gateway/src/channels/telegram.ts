/**
 * Telegram Channel
 * Implements channel interface for Telegram using grammY
 */

import { Bot, Context, GrammyError } from 'grammy';
import {
  Channel,
  ChannelName,
  IncomingMessage,
  OutgoingMessage,
  MessageResult,
  ChannelError,
  TelegramConfig,
} from './types.js';
import { createChunker, MessageChunker } from './chunker.js';

export class TelegramChannel implements Channel {
  readonly name: ChannelName = 'telegram';
  readonly type: 'messaging' | 'collaboration' = 'messaging';

  private bot: Bot | null = null;
  private config: TelegramConfig;
  private chunker: MessageChunker;
  private connected = false;
  private messageCallbacks: Array<(msg: IncomingMessage) => void> = [];
  private errorCallbacks: Array<(error: ChannelError) => void> = [];

  constructor(config: TelegramConfig) {
    this.config = config;
    this.chunker = createChunker('telegram');
  }

  /**
   * Connect to Telegram
   */
  async connect(): Promise<void> {
    if (!this.config.enabled) {
      console.log('[Telegram] Channel is disabled');
      return;
    }

    if (!this.config.botToken) {
      throw new Error('Telegram bot token is required');
    }

    try {
      this.bot = new Bot(this.config.botToken);

      // Set up message handler
      this.bot.on('message', (ctx) => this.handleMessage(ctx));

      // Test connection
      const me = await this.bot.api.getMe();
      console.log(`[Telegram] Connected as @${me.username}`);

      this.connected = true;

      // Start polling
      await this.bot.start({
        onStart: () => console.log('[Telegram] Bot started polling'),
      });
    } catch (error) {
      this.connected = false;
      const channelError: ChannelError = {
        channel: 'telegram',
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
   * Disconnect from Telegram
   */
  async disconnect(): Promise<void> {
    if (this.bot) {
      this.bot.stop();
      this.bot = null;
    }
    this.connected = false;
    console.log('[Telegram] Disconnected');
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.connected && this.bot !== null;
  }

  /**
   * Send a message
   */
  async sendMessage(chatId: string, message: OutgoingMessage): Promise<MessageResult> {
    if (!this.bot || !this.connected) {
      return {
        success: false,
        error: 'Channel not connected',
      };
    }

    try {
      // Chunk message if necessary
      const chunks = this.chunker.chunkWithMarkers(message.text);

      let lastMessageId: string | undefined;

      for (const chunk of chunks) {
        const result = await this.bot.api.sendMessage(
          chatId,
          chunk.text,
          {
            parse_mode: message.parseMode === 'plain' ? undefined : message.parseMode as 'Markdown' | 'HTML',
            reply_to_message_id: message.replyTo ? parseInt(message.replyTo) : undefined,
          }
        );
        lastMessageId = result.message_id.toString();
      }

      return {
        success: true,
        messageId: lastMessageId,
      };
    } catch (error) {
      if (error instanceof GrammyError) {
        return {
          success: false,
          error: `Telegram error: ${error.description}`,
        };
      }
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
    if (this.bot && this.connected) {
      try {
        await this.bot.api.sendChatAction(chatId, 'typing');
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
   * Handle incoming message from grammY
   */
  private async handleMessage(ctx: Context): Promise<void> {
    const msg = ctx.message;
    if (!msg || !msg.text) return;

    // Check if user is allowed
    const userId = msg.from?.id;
    if (userId && this.config.allowedUsers.length > 0) {
      if (!this.config.allowedUsers.includes(userId)) {
        console.log(`[Telegram] Ignored message from unauthorized user: ${userId}`);
        return;
      }
    }

    const incomingMessage: IncomingMessage = {
      id: msg.message_id.toString(),
      channelId: 'telegram',
      chatId: msg.chat.id.toString(),
      userId: msg.from?.id.toString() || 'unknown',
      content: msg.text,
      type: 'text',
      replyTo: msg.reply_to_message?.message_id.toString(),
      timestamp: new Date(msg.date * 1000),
      metadata: {
        firstName: msg.from?.first_name,
        lastName: msg.from?.last_name,
        username: msg.from?.username,
      },
    };

    // Notify all callbacks
    for (const callback of this.messageCallbacks) {
      try {
        callback(incomingMessage);
      } catch (error) {
        console.error('[Telegram] Error in message callback:', error);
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
        console.error('[Telegram] Error in error callback:', err);
      }
    }
  }
}

/**
 * Create a Telegram channel from config
 */
export function createTelegramChannel(config: TelegramConfig): TelegramChannel {
  return new TelegramChannel(config);
}
