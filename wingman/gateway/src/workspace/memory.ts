/**
 * Memory Loader and Manager
 * Handles loading, parsing, and updating workspace memory files
 */

import * as path from 'path';
import fs from 'fs-extra';
import { Memory, State, HistoryEntry, ContactMemory, GrantMemory } from './types.js';

export class MemoryManager {
  private _workspacePath: string;
  private memoryPath: string;
  private statePath: string;
  private memory: Memory | null = null;
  private state: State | null = null;

  constructor(workspacePath: string) {
    this._workspacePath = workspacePath;
    this.memoryPath = path.join(workspacePath, '.wingman', 'memory', 'MEMORY.md');
    this.statePath = path.join(workspacePath, '.wingman', 'memory', 'STATE.json');
  }

  /** Get the workspace path */
  get workspacePath(): string {
    return this._workspacePath;
  }

  /**
   * Load memory from MEMORY.md
   */
  async load(): Promise<Memory> {
    if (this.memory) {
      return this.memory;
    }

    const content = await fs.readFile(this.memoryPath, 'utf-8');
    this.memory = this.parseMemoryMarkdown(content);
    return this.memory;
  }

  /**
   * Load state from STATE.json
   */
  async loadState(): Promise<State> {
    if (this.state) {
      return this.state;
    }

    this.state = await fs.readJson(this.statePath) as State;
    return this.state;
  }

  /**
   * Save memory to MEMORY.md
   */
  async save(memory: Memory): Promise<void> {
    this.memory = memory;
    const content = this.generateMemoryMarkdown(memory);
    await fs.writeFile(this.memoryPath, content);
  }

  /**
   * Save state to STATE.json
   */
  async saveState(state: State): Promise<void> {
    this.state = state;
    state.lastUpdated = new Date().toISOString();
    await fs.writeJson(this.statePath, state, { spaces: 2 });
  }

  /**
   * Add a contact to memory
   */
  async addContact(contact: ContactMemory): Promise<void> {
    const memory = await this.load();
    // Check if contact already exists
    const existingIndex = memory.contacts.findIndex(c => c.email === contact.email);
    if (existingIndex >= 0) {
      memory.contacts[existingIndex] = contact;
    } else {
      memory.contacts.push(contact);
    }
    await this.save(memory);
  }

  /**
   * Add a grant to memory
   */
  async addGrant(grant: GrantMemory): Promise<void> {
    const memory = await this.load();
    memory.grants.push(grant);
    await this.save(memory);
  }

  /**
   * Remove expired grants
   */
  async cleanExpiredGrants(): Promise<number> {
    const memory = await this.load();
    const now = new Date();
    const originalLength = memory.grants.length;

    memory.grants = memory.grants.filter(grant => {
      if (grant.expires === 'Permanent') return true;
      const expiresAt = new Date(grant.expires);
      return expiresAt > now;
    });

    if (memory.grants.length !== originalLength) {
      await this.save(memory);
    }

    return originalLength - memory.grants.length;
  }

  /**
   * Add a history entry
   */
  async addHistoryEntry(entry: HistoryEntry): Promise<void> {
    const memory = await this.load();
    memory.history.push(entry);
    // Keep only last 100 entries
    if (memory.history.length > 100) {
      memory.history = memory.history.slice(-100);
    }
    await this.save(memory);
  }

  /**
   * Update user profile in memory
   */
  async updateUserProfile(updates: Partial<Memory['user']>): Promise<void> {
    const memory = await this.load();
    memory.user = { ...memory.user, ...updates };
    await this.save(memory);
  }

  /**
   * Update stats
   */
  async incrementStat(stat: keyof State['stats'], amount: number = 1): Promise<void> {
    const state = await this.loadState();
    state.stats[stat] += amount;
    await this.saveState(state);
  }

  /**
   * Set active project
   */
  async setActiveProject(projectName: string | null): Promise<void> {
    const state = await this.loadState();
    state.activeProject = projectName;
    await this.saveState(state);
  }

  /**
   * Set active session
   */
  async setActiveSession(session: State['activeSession']): Promise<void> {
    const state = await this.loadState();
    state.activeSession = session;
    await this.saveState(state);
  }

  /**
   * Clear session
   */
  async clearSession(): Promise<void> {
    const state = await this.loadState();
    state.activeSession = null;
    await this.saveState(state);
  }

  /**
   * Parse MEMORY.md content into Memory object
   */
  private parseMemoryMarkdown(content: string): Memory {
    const memory: Memory = {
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

    // Parse user profile section
    const userMatch = content.match(/## User Profile\n([\s\S]*?)(?=\n##|$)/);
    if (userMatch) {
      const userSection = userMatch[1];
      const nameMatch = userSection.match(/\*\*Name:\*\*\s*(.+)/);
      const roleMatch = userSection.match(/\*\*Role:\*\*\s*(.+)/);
      const tzMatch = userSection.match(/\*\*Timezone:\*\*\s*(.+)/);
      const toneMatch = userSection.match(/\*\*Preferred tone:\*\*\s*(.+)/);

      if (nameMatch) memory.user.name = nameMatch[1].trim();
      if (roleMatch) memory.user.role = roleMatch[1].trim();
      if (tzMatch) memory.user.timezone = tzMatch[1].trim();
      if (toneMatch) memory.user.preferredTone = toneMatch[1].trim() as Memory['user']['preferredTone'];
    }

    // Parse communication style section
    const commMatch = content.match(/## Communication Style\n([\s\S]*?)(?=\n##|$)/);
    if (commMatch) {
      const commSection = commMatch[1];
      const signOffMatch = commSection.match(/\*\*Email sign-off:\*\*\s*(.+)/);
      const formatMatch = commSection.match(/\*\*Format:\*\*\s*(.+)/);
      const includeMatch = commSection.match(/\*\*Always include:\*\*\s*(.+)/);

      if (signOffMatch) memory.preferences.emailSignOff = signOffMatch[1].trim();
      if (formatMatch) memory.preferences.format = formatMatch[1].trim() as Memory['preferences']['format'];
      if (includeMatch) {
        memory.preferences.alwaysInclude = includeMatch[1].split(',').map(s => s.trim());
      }
    }

    // Parse contacts table
    const contactsMatch = content.match(/## Known Contacts\n\|.*\n\|.*\n([\s\S]*?)(?=\n##|$)/);
    if (contactsMatch) {
      const lines = contactsMatch[1].trim().split('\n');
      for (const line of lines) {
        if (line.includes('(no contacts added)')) continue;
        const cells = line.split('|').map(c => c.trim()).filter(c => c);
        if (cells.length >= 4) {
          memory.contacts.push({
            name: cells[0],
            email: cells[1],
            priority: cells[2] as ContactMemory['priority'],
            notes: cells[3],
          });
        }
      }
    }

    // Parse grants table
    const grantsMatch = content.match(/## Active Grants\n\|.*\n\|.*\n([\s\S]*?)(?=\n##|$)/);
    if (grantsMatch) {
      const lines = grantsMatch[1].trim().split('\n');
      for (const line of lines) {
        if (line.includes('(no active grants)')) continue;
        const cells = line.split('|').map(c => c.trim()).filter(c => c);
        if (cells.length >= 3) {
          memory.grants.push({
            scope: cells[0],
            granted: cells[1],
            expires: cells[2],
          });
        }
      }
    }

    // Parse history
    const historyMatch = content.match(/## Research History\n([\s\S]*?)(?=\n---|$)/);
    if (historyMatch) {
      const lines = historyMatch[1].trim().split('\n');
      for (const line of lines) {
        if (line.startsWith('(no research')) continue;
        const histMatch = line.match(/\*\*(\d{4}-\d{2}-\d{2})\*\*\s*\((\w+)\):\s*(.+)/);
        if (histMatch) {
          memory.history.push({
            date: histMatch[1],
            type: histMatch[2] as HistoryEntry['type'],
            summary: histMatch[3],
          });
        }
      }
    }

    return memory;
  }

  /**
   * Generate MEMORY.md content from Memory object
   */
  private generateMemoryMarkdown(memory: Memory): string {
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
   * Get memory summary for context
   */
  async getSummary(): Promise<string> {
    const memory = await this.load();
    const state = await this.loadState();

    const parts: string[] = [];

    parts.push(`User: ${memory.user.name}`);
    if (memory.user.role) parts.push(`Role: ${memory.user.role}`);
    parts.push(`Timezone: ${memory.user.timezone}`);
    parts.push(`Preferred tone: ${memory.user.preferredTone}`);

    if (state.activeProject) {
      parts.push(`Active project: ${state.activeProject}`);
    }

    if (memory.contacts.length > 0) {
      parts.push(`Known contacts: ${memory.contacts.length}`);
    }

    return parts.join('\n');
  }
}
