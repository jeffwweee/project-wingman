/**
 * Inbox/Outbox Manager
 * Handles file-based communication between channels and orchestrator
 */

import * as path from 'path';
import * as fs from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';
import {
  InboxMessage,
  OutboxMessage,
  ChannelName,
} from './types.js';

export class InboxOutboxManager {
  private _workspacePath: string;
  private outboxPath: string;
  private messagesPath: string;
  private resultsPath: string;
  private handoffsPath: string;
  private remindersPath: string;

  constructor(workspacePath: string) {
    this._workspacePath = workspacePath;
    this.outboxPath = path.join(workspacePath, 'outbox');
    this.messagesPath = path.join(workspacePath, 'inbox', 'messages');
    this.resultsPath = path.join(workspacePath, 'outbox', 'results');
    this.handoffsPath = path.join(workspacePath, 'inbox', 'handoffs');
    this.remindersPath = path.join(workspacePath, 'inbox', 'reminders');
  }

  /** Get the workspace path */
  get workspacePath(): string {
    return this._workspacePath;
  }

  /**
   * Initialize inbox/outbox directories
   */
  async initialize(): Promise<void> {
    await fs.ensureDir(this.messagesPath);
    await fs.ensureDir(this.resultsPath);
    await fs.ensureDir(this.handoffsPath);
    await fs.ensureDir(this.remindersPath);
    await fs.ensureDir(path.join(this.outboxPath, 'messages'));
    console.log('[InboxOutbox] Directories initialized');
  }

  // ============================================================================
  // Inbox Messages
  // ============================================================================

  /**
   * Write a message to inbox
   */
  async writeInboxMessage(message: Omit<InboxMessage, 'id' | 'receivedAt'>): Promise<InboxMessage> {
    const inboxMessage: InboxMessage = {
      ...message,
      id: uuidv4(),
      receivedAt: new Date().toISOString(),
    };

    const filename = `${this.formatDate()}_${inboxMessage.id}.json`;
    const filePath = path.join(this.messagesPath, filename);

    await fs.writeJson(filePath, inboxMessage, { spaces: 2 });
    console.log(`[InboxOutbox] Wrote inbox message: ${filename}`);

    return inboxMessage;
  }

  /**
   * Read all pending inbox messages
   */
  async readInboxMessages(): Promise<InboxMessage[]> {
    const files = await fs.readdir(this.messagesPath);
    const messages: InboxMessage[] = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        try {
          const message = await fs.readJson(path.join(this.messagesPath, file));
          messages.push(message);
        } catch (error) {
          console.error(`[InboxOutbox] Failed to read ${file}:`, error);
        }
      }
    }

    // Sort by receivedAt
    return messages.sort((a, b) =>
      new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime()
    );
  }

  /**
   * Mark inbox message as processed
   */
  async markInboxMessageProcessed(messageId: string): Promise<void> {
    const files = await fs.readdir(this.messagesPath);

    for (const file of files) {
      if (file.includes(messageId)) {
        const filePath = path.join(this.messagesPath, file);
        const processedPath = path.join(this.messagesPath, 'processed', file);
        await fs.ensureDir(path.join(this.messagesPath, 'processed'));
        await fs.move(filePath, processedPath);
        console.log(`[InboxOutbox] Marked processed: ${file}`);
        return;
      }
    }
  }

  // ============================================================================
  // Outbox Messages
  // ============================================================================

  /**
   * Write a message to outbox
   */
  async writeOutboxMessage(message: {
    channel: ChannelName;
    chatId: string;
    content: string;
    parseMode?: 'markdown' | 'html' | 'plain';
    replyTo?: string;
  }): Promise<OutboxMessage> {
    const outboxMessage: OutboxMessage = {
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      channel: message.channel,
      chatId: message.chatId,
      content: message.content,
      parseMode: message.parseMode,
      replyTo: message.replyTo,
      status: 'pending',
    };

    const filename = `${this.formatDate()}_${outboxMessage.id}.json`;
    const filePath = path.join(this.outboxPath, 'messages', filename);

    await fs.writeJson(filePath, outboxMessage, { spaces: 2 });
    console.log(`[InboxOutbox] Wrote outbox message: ${filename}`);

    return outboxMessage;
  }

  /**
   * Read all pending outbox messages
   */
  async readOutboxMessages(): Promise<OutboxMessage[]> {
    const outboxMessagesPath = path.join(this.outboxPath, 'messages');
    await fs.ensureDir(outboxMessagesPath);

    const files = await fs.readdir(outboxMessagesPath);
    const messages: OutboxMessage[] = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        try {
          const message = await fs.readJson(path.join(outboxMessagesPath, file));
          if (message.status === 'pending') {
            messages.push(message);
          }
        } catch (error) {
          console.error(`[InboxOutbox] Failed to read ${file}:`, error);
        }
      }
    }

    // Sort by createdAt
    return messages.sort((a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }

  /**
   * Update outbox message status
   */
  async updateOutboxMessageStatus(
    messageId: string,
    status: 'sent' | 'failed',
    error?: string
  ): Promise<void> {
    const outboxMessagesPath = path.join(this.outboxPath, 'messages');
    const files = await fs.readdir(outboxMessagesPath);

    for (const file of files) {
      if (file.includes(messageId)) {
        const filePath = path.join(outboxMessagesPath, file);
        const message = await fs.readJson(filePath);
        message.status = status;
        message.sentAt = status === 'sent' ? new Date().toISOString() : undefined;
        message.error = error;
        await fs.writeJson(filePath, message, { spaces: 2 });
        console.log(`[InboxOutbox] Updated ${file}: ${status}`);
        return;
      }
    }
  }

  // ============================================================================
  // Handoffs
  // ============================================================================

  /**
   * Write a handoff packet
   */
  async writeHandoff(handoff: {
    taskId: string;
    taskType: string;
    instructions: string;
    context: Record<string, unknown>;
    output_path: string;
    callback?: boolean;
  }): Promise<string> {
    const handoffData = {
      task_id: handoff.taskId,
      task_type: handoff.taskType,
      created_at: new Date().toISOString(),
      instructions: handoff.instructions,
      context: handoff.context,
      output_path: handoff.output_path,
      callback: handoff.callback ?? true,
    };

    const filename = `${handoff.taskId}.json`;
    const filePath = path.join(this.handoffsPath, filename);

    await fs.writeJson(filePath, handoffData, { spaces: 2 });
    console.log(`[InboxOutbox] Wrote handoff: ${filename}`);

    return filename;
  }

  /**
   * Read pending handoffs
   */
  async readHandoffs(): Promise<unknown[]> {
    const files = await fs.readdir(this.handoffsPath);
    const handoffs: unknown[] = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        try {
          const handoff = await fs.readJson(path.join(this.handoffsPath, file));
          handoffs.push(handoff);
        } catch (error) {
          console.error(`[InboxOutbox] Failed to read handoff ${file}:`, error);
        }
      }
    }

    return handoffs;
  }

  // ============================================================================
  // Reminders
  // ============================================================================

  /**
   * Write a reminder
   */
  async writeReminder(reminder: {
    id: string;
    triggerAt: string;
    message: string;
    channel: ChannelName;
    chatId: string;
    type: 'simple' | 'complex';
  }): Promise<void> {
    const filename = `${reminder.id}.json`;
    const filePath = path.join(this.remindersPath, filename);

    await fs.writeJson(filePath, reminder, { spaces: 2 });
    console.log(`[InboxOutbox] Wrote reminder: ${filename}`);
  }

  /**
   * Read pending reminders
   */
  async readReminders(): Promise<unknown[]> {
    const files = await fs.readdir(this.remindersPath);
    const reminders: unknown[] = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        try {
          const reminder = await fs.readJson(path.join(this.remindersPath, file));
          reminders.push(reminder);
        } catch (error) {
          console.error(`[InboxOutbox] Failed to read reminder ${file}:`, error);
        }
      }
    }

    return reminders;
  }

  /**
   * Remove a reminder
   */
  async removeReminder(reminderId: string): Promise<void> {
    const filePath = path.join(this.remindersPath, `${reminderId}.json`);
    if (await fs.pathExists(filePath)) {
      await fs.unlink(filePath);
      console.log(`[InboxOutbox] Removed reminder: ${reminderId}`);
    }
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  /**
   * Format date for filenames
   */
  private formatDate(): string {
    return new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
  }
}
