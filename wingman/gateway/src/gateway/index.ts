/**
 * Gateway Server
 * Main entry point for the Wingman Gateway
 */

import Fastify from 'fastify';
import * as path from 'path';
import * as fs from 'fs-extra';
import { ChannelManager, ChannelsConfig } from '../channels/index.js';
import { Workspace } from '../workspace/index.js';

export interface GatewayConfig {
  workspacePath: string;
  port: number;
  host: string;
}

const DEFAULT_CONFIG: GatewayConfig = {
  workspacePath: process.env.WORKSPACE_PATH || process.cwd(),
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || '0.0.0.0',
};

export class Gateway {
  private fastify = Fastify({ logger: true });
  private config: GatewayConfig;
  private channelManager: ChannelManager | null = null;
  private workspace: Workspace | null = null;

  constructor(config?: Partial<GatewayConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Start the gateway
   */
  async start(): Promise<void> {
    console.log('🚀 Starting Wingman Gateway...\n');

    // Initialize workspace
    console.log('[Gateway] Initializing workspace...');
    this.workspace = new Workspace(this.config.workspacePath);

    // Load channel configuration
    const channelsConfig = await this.loadChannelsConfig();

    // Initialize channel manager
    console.log('[Gateway] Starting channels...');
    this.channelManager = new ChannelManager(channelsConfig, this.config.workspacePath);

    // Set up routes
    this.setupRoutes();

    // Start channels
    await this.channelManager.start();

    // Start HTTP server
    await this.fastify.listen({ port: this.config.port, host: this.config.host });
    console.log(`\n✅ Gateway running at http://${this.config.host}:${this.config.port}`);
    console.log(`📂 Workspace: ${this.config.workspacePath}\n`);

    // Print channel status
    this.printStatus();
  }

  /**
   * Stop the gateway
   */
  async stop(): Promise<void> {
    console.log('\n🛑 Stopping Gateway...');

    if (this.channelManager) {
      await this.channelManager.stop();
    }

    await this.fastify.close();
    console.log('✅ Gateway stopped');
  }

  /**
   * Load channels configuration from workspace
   */
  private async loadChannelsConfig(): Promise<ChannelsConfig> {
    const configPath = path.join(
      this.config.workspacePath,
      '.wingman',
      'config',
      'channels.yaml'
    );

    if (await fs.pathExists(configPath)) {
      const { default: yaml } = await import('yaml');
      const content = await fs.readFile(configPath, 'utf-8');
      return yaml.parse(content) as ChannelsConfig;
    }

    console.log('[Gateway] No channels.yaml found, using empty config');
    return {};
  }

  /**
   * Set up Fastify routes
   */
  private setupRoutes(): void {
    // Health check
    this.fastify.get('/health', async () => ({
      status: 'ok',
      timestamp: new Date().toISOString(),
    }));

    // Channel status
    this.fastify.get('/api/status', async () => {
      if (!this.channelManager) {
        return { error: 'Not initialized' };
      }
      return this.channelManager.getStatus();
    });

    // Workspace status
    this.fastify.get('/api/workspace', async () => {
      if (!this.workspace) {
        return { error: 'Not initialized' };
      }
      return this.workspace.getStatus();
    });

    // Send message (for testing)
    this.fastify.post('/api/send', async (request, reply) => {
      const body = request.body as {
        channel?: 'telegram' | 'discord';
        chatId?: string;
        message?: string;
      };

      if (!body.channel || !body.chatId || !body.message) {
        reply.code(400);
        return { error: 'Missing channel, chatId, or message' };
      }

      if (!this.channelManager) {
        reply.code(503);
        return { error: 'Channels not initialized' };
      }

      const result = await this.channelManager.sendMessage(
        body.channel,
        body.chatId,
        body.message
      );

      return result;
    });

    // List inbox messages
    this.fastify.get('/api/inbox', async () => {
      if (!this.channelManager) {
        return { error: 'Not initialized' };
      }
      const messages = await this.channelManager.getInboxOutbox().readInboxMessages();
      return { count: messages.length, messages };
    });

    // List outbox messages
    this.fastify.get('/api/outbox', async () => {
      if (!this.channelManager) {
        return { error: 'Not initialized' };
      }
      const messages = await this.channelManager.getInboxOutbox().readOutboxMessages();
      return { count: messages.length, messages };
    });
  }

  /**
   * Print channel status
   */
  private printStatus(): void {
    if (!this.channelManager) return;

    const status = this.channelManager.getStatus();

    console.log('📊 Channel Status:');
    console.log(`   Telegram: ${status.telegram.enabled ? (status.telegram.connected ? '✅ Connected' : '❌ Disconnected') : '⏹️ Disabled'}`);
    console.log(`   Discord:  ${status.discord.enabled ? (status.discord.connected ? '✅ Connected' : '❌ Disconnected') : '⏹️ Disabled'}`);
    console.log();
  }

  /**
   * Get channel manager
   */
  getChannelManager(): ChannelManager | null {
    return this.channelManager;
  }

  /**
   * Get workspace
   */
  getWorkspace(): Workspace | null {
    return this.workspace;
  }
}

/**
 * Main entry point
 */
async function main() {
  const gateway = new Gateway();

  // Handle shutdown
  process.on('SIGINT', async () => {
    await gateway.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await gateway.stop();
    process.exit(0);
  });

  try {
    await gateway.start();
  } catch (error) {
    console.error('Failed to start gateway:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default Gateway;
