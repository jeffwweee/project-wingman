/**
 * Tests for Workspace Initializer
 */

import * as path from 'path';
import fs from 'fs-extra';
import { tmpdir } from 'os';
import {
  initializeWorkspace,
  isValidWorkspace,
  getWorkspaceInfo,
} from './initializer.js';

describe('Workspace Initializer', () => {
  let testDir: string;

  beforeEach(async () => {
    // Create a unique temp directory for each test
    testDir = path.join(tmpdir(), `wingman-test-${Date.now()}`);
    await fs.ensureDir(testDir);
  });

  afterEach(async () => {
    // Clean up test directory
    await fs.remove(testDir);
  });

  describe('initializeWorkspace', () => {
    it('should create workspace structure', async () => {
      const result = await initializeWorkspace(testDir, 'test-workspace');

      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.created.length).toBeGreaterThan(0);
    });

    it('should create .wingman directory', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const wingmanDir = path.join(testDir, '.wingman');
      expect(await fs.pathExists(wingmanDir)).toBe(true);
    });

    it('should create config files', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const configFiles = [
        '.wingman/config/workspace.yaml',
        '.wingman/config/channels.yaml',
        '.wingman/config/mcp-whitelist.yaml',
        '.wingman/config/permissions.yaml',
        '.wingman/config/push.yaml',
      ];

      for (const file of configFiles) {
        const filePath = path.join(testDir, file);
        expect(await fs.pathExists(filePath)).toBe(true);
      }
    });

    it('should create memory files', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const memoryFiles = [
        '.wingman/memory/MEMORY.md',
        '.wingman/memory/PREFERENCES.md',
        '.wingman/memory/PERMISSIONS.md',
        '.wingman/memory/STATE.json',
      ];

      for (const file of memoryFiles) {
        const filePath = path.join(testDir, file);
        expect(await fs.pathExists(filePath)).toBe(true);
      }
    });

    it('should create projects directory with default project', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const projectsDir = path.join(testDir, 'projects');
      const defaultProject = path.join(projectsDir, 'default');

      expect(await fs.pathExists(projectsDir)).toBe(true);
      expect(await fs.pathExists(defaultProject)).toBe(true);
      expect(await fs.pathExists(path.join(defaultProject, 'context.md'))).toBe(true);
      expect(await fs.pathExists(path.join(defaultProject, 'tasks.json'))).toBe(true);
      expect(await fs.pathExists(path.join(defaultProject, 'memory.md'))).toBe(true);
    });

    it('should create references directory structure', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const refDirs = [
        'references',
        'references/docs',
        'references/best-practices',
        'references/knowledge',
      ];

      for (const dir of refDirs) {
        const dirPath = path.join(testDir, dir);
        expect(await fs.pathExists(dirPath)).toBe(true);
      }
    });

    it('should create inbox directory structure', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const inboxDirs = ['inbox', 'inbox/emails', 'inbox/tasks'];

      for (const dir of inboxDirs) {
        const dirPath = path.join(testDir, dir);
        expect(await fs.pathExists(dirPath)).toBe(true);
      }
    });

    it('should create README.md', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const readmePath = path.join(testDir, 'README.md');
      expect(await fs.pathExists(readmePath)).toBe(true);

      const content = await fs.readFile(readmePath, 'utf-8');
      expect(content).toContain('test-workspace');
    });

    it('should create .gitignore', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const gitignorePath = path.join(testDir, '.gitignore');
      expect(await fs.pathExists(gitignorePath)).toBe(true);
    });

    it('should use workspace name from path if not provided', async () => {
      const customPath = path.join(testDir, 'my-custom-workspace');
      await initializeWorkspace(customPath);

      const configPath = path.join(customPath, '.wingman', 'config', 'workspace.yaml');
      const { default: yaml } = await import('yaml');
      const content = await fs.readFile(configPath, 'utf-8');
      const config = yaml.parse(content);

      expect(config.name).toBe('my-custom-workspace');
    });
  });

  describe('isValidWorkspace', () => {
    it('should return true for valid workspace', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const valid = await isValidWorkspace(testDir);
      expect(valid).toBe(true);
    });

    it('should return false for non-workspace directory', async () => {
      const valid = await isValidWorkspace(testDir);
      expect(valid).toBe(false);
    });

    it('should return false for missing .wingman directory', async () => {
      await fs.ensureDir(path.join(testDir, 'projects'));

      const valid = await isValidWorkspace(testDir);
      expect(valid).toBe(false);
    });

    it('should return false for missing config files', async () => {
      await fs.ensureDir(path.join(testDir, '.wingman', 'config'));
      await fs.ensureDir(path.join(testDir, 'projects'));

      const valid = await isValidWorkspace(testDir);
      expect(valid).toBe(false);
    });
  });

  describe('getWorkspaceInfo', () => {
    it('should return config and state for valid workspace', async () => {
      await initializeWorkspace(testDir, 'test-workspace');

      const info = await getWorkspaceInfo(testDir);

      expect(info.valid).toBe(true);
      expect(info.config).toBeDefined();
      expect(info.config?.name).toBe('test-workspace');
      expect(info.state).toBeDefined();
    });

    it('should return error for invalid workspace', async () => {
      const info = await getWorkspaceInfo(testDir);

      expect(info.valid).toBe(false);
      expect(info.error).toBeDefined();
    });
  });
});
