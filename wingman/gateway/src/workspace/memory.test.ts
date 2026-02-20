/**
 * Tests for Memory Manager
 */

import * as path from 'path';
import fs from 'fs-extra';
import { tmpdir } from 'os';
import { initializeWorkspace } from './initializer.js';
import { MemoryManager } from './memory.js';
import { ContactMemory, GrantMemory, HistoryEntry } from './types.js';

describe('MemoryManager', () => {
  let testDir: string;
  let memoryManager: MemoryManager;

  beforeEach(async () => {
    testDir = path.join(tmpdir(), `wingman-memory-test-${Date.now()}`);
    await initializeWorkspace(testDir, 'test-workspace');
    memoryManager = new MemoryManager(testDir);
  });

  afterEach(async () => {
    await fs.remove(testDir);
  });

  describe('load', () => {
    it('should load memory from MEMORY.md', async () => {
      const memory = await memoryManager.load();

      expect(memory).toBeDefined();
      expect(memory.user).toBeDefined();
      expect(memory.user.name).toBe('User');
    });

    it('should cache memory after first load', async () => {
      const memory1 = await memoryManager.load();
      const memory2 = await memoryManager.load();

      expect(memory1).toBe(memory2);
    });
  });

  describe('loadState', () => {
    it('should load state from STATE.json', async () => {
      const state = await memoryManager.loadState();

      expect(state).toBeDefined();
      expect(state.lastUpdated).toBeDefined();
      expect(state.activeProject).toBeNull();
      expect(state.stats).toBeDefined();
    });
  });

  describe('save', () => {
    it('should save memory to MEMORY.md', async () => {
      const memory = await memoryManager.load();
      memory.user.name = 'Test User';

      await memoryManager.save(memory);

      // Reload and verify
      memoryManager = new MemoryManager(testDir);
      const reloaded = await memoryManager.load();

      expect(reloaded.user.name).toBe('Test User');
    });
  });

  describe('saveState', () => {
    it('should save state to STATE.json', async () => {
      const state = await memoryManager.loadState();
      state.activeProject = 'test-project';

      await memoryManager.saveState(state);

      // Reload and verify
      memoryManager = new MemoryManager(testDir);
      const reloaded = await memoryManager.loadState();

      expect(reloaded.activeProject).toBe('test-project');
    });
  });

  describe('addContact', () => {
    it('should add a new contact', async () => {
      const contact: ContactMemory = {
        name: 'John Doe',
        email: 'john@example.com',
        priority: 'high',
        notes: 'Test contact',
      };

      await memoryManager.addContact(contact);

      const memory = await memoryManager.load();
      expect(memory.contacts).toHaveLength(1);
      expect(memory.contacts[0].name).toBe('John Doe');
    });

    it('should update existing contact with same email', async () => {
      const contact1: ContactMemory = {
        name: 'John Doe',
        email: 'john@example.com',
        priority: 'high',
        notes: 'Original',
      };

      const contact2: ContactMemory = {
        name: 'John Updated',
        email: 'john@example.com',
        priority: 'medium',
        notes: 'Updated',
      };

      await memoryManager.addContact(contact1);
      await memoryManager.addContact(contact2);

      const memory = await memoryManager.load();
      expect(memory.contacts).toHaveLength(1);
      expect(memory.contacts[0].name).toBe('John Updated');
      expect(memory.contacts[0].notes).toBe('Updated');
    });
  });

  describe('addGrant', () => {
    it('should add a grant', async () => {
      const grant: GrantMemory = {
        scope: 'gmail.send',
        granted: '2026-02-20',
        expires: '2026-02-21',
      };

      await memoryManager.addGrant(grant);

      const memory = await memoryManager.load();
      expect(memory.grants).toHaveLength(1);
      expect(memory.grants[0].scope).toBe('gmail.send');
    });
  });

  describe('addHistoryEntry', () => {
    it('should add a history entry', async () => {
      const entry: HistoryEntry = {
        date: '2026-02-20',
        type: 'research',
        summary: 'Test research',
      };

      await memoryManager.addHistoryEntry(entry);

      const memory = await memoryManager.load();
      expect(memory.history).toHaveLength(1);
      expect(memory.history[0].summary).toBe('Test research');
    });

    it('should limit history to 100 entries', async () => {
      for (let i = 0; i < 110; i++) {
        const entry: HistoryEntry = {
          date: `2026-02-${String(i % 28 + 1).padStart(2, '0')}`,
          type: 'email',
          summary: `Entry ${i}`,
        };
        await memoryManager.addHistoryEntry(entry);
      }

      const memory = await memoryManager.load();
      expect(memory.history.length).toBeLessThanOrEqual(100);
    });
  });

  describe('setActiveProject', () => {
    it('should update active project in state', async () => {
      await memoryManager.setActiveProject('my-project');

      const state = await memoryManager.loadState();
      expect(state.activeProject).toBe('my-project');
    });

    it('should clear active project when set to null', async () => {
      await memoryManager.setActiveProject('my-project');
      await memoryManager.setActiveProject(null);

      const state = await memoryManager.loadState();
      expect(state.activeProject).toBeNull();
    });
  });

  describe('incrementStat', () => {
    it('should increment a stat', async () => {
      await memoryManager.incrementStat('emailsProcessed');
      await memoryManager.incrementStat('emailsProcessed', 5);

      const state = await memoryManager.loadState();
      expect(state.stats.emailsProcessed).toBe(6);
    });
  });

  describe('getSummary', () => {
    it('should return formatted summary', async () => {
      const memory = await memoryManager.load();
      memory.user.name = 'Test User';
      memory.user.role = 'Developer';
      await memoryManager.save(memory);

      await memoryManager.setActiveProject('alpha');

      const summary = await memoryManager.getSummary();

      expect(summary).toContain('Test User');
      expect(summary).toContain('Developer');
      expect(summary).toContain('alpha');
    });
  });
});
