/**
 * Tests for Workspace Sandbox
 */

import * as path from 'path';
import fs from 'fs-extra';
import { tmpdir } from 'os';
import { initializeWorkspace } from './initializer.js';
import { WorkspaceSandbox } from './sandbox.js';
import { MCPServerConfig } from './types.js';

describe('WorkspaceSandbox', () => {
  let testDir: string;
  let sandbox: WorkspaceSandbox;

  const mcpConfig = {
    servers: [
      { name: 'web-search', enabled: true, provider: 'brave' },
      { name: 'gmail', enabled: true, scopes: ['gmail.readonly', 'gmail.send'] },
      { name: 'disabled-server', enabled: false },
      { name: 'approval-required', enabled: true, requiresApproval: true },
    ] as MCPServerConfig[],
  };

  beforeEach(async () => {
    testDir = path.join(tmpdir(), `wingman-sandbox-test-${Date.now()}`);
    await initializeWorkspace(testDir, 'test-workspace');
    sandbox = new WorkspaceSandbox(testDir, mcpConfig);
  });

  afterEach(async () => {
    await fs.remove(testDir);
  });

  describe('validatePath', () => {
    it('should accept valid paths within workspace', () => {
      const result = sandbox.validatePath('projects/test/file.md');

      expect(result.valid).toBe(true);
      expect(result.resolvedPath).toBe(path.join(testDir, 'projects/test/file.md'));
    });

    it('should reject path traversal with ../', () => {
      const result = sandbox.validatePath('../etc/passwd');

      expect(result.valid).toBe(false);
      expect(result.violation?.type).toBe('path_traversal');
    });

    it('should reject absolute paths outside workspace', () => {
      const result = sandbox.validatePath('/etc/passwd');

      expect(result.valid).toBe(false);
      // /etc/passwd doesn't contain ../ so it's unauthorized_access, not path_traversal
      expect(result.violation?.type).toBe('unauthorized_access');
    });

    it('should reject paths with ~', () => {
      const result = sandbox.validatePath('~/secrets');

      expect(result.valid).toBe(false);
      expect(result.violation?.type).toBe('path_traversal');
    });

    it('should reject $HOME environment variable', () => {
      const result = sandbox.validatePath('$HOME/.ssh');

      expect(result.valid).toBe(false);
      expect(result.violation?.type).toBe('path_traversal');
    });
  });

  describe('validateExtension', () => {
    it('should accept allowed extensions', () => {
      const allowedExtensions = ['.md', '.txt', '.json', '.yaml', '.js', '.ts'];

      for (const ext of allowedExtensions) {
        const result = sandbox.validateExtension(`file${ext}`);
        expect(result.valid).toBe(true);
      }
    });

    it('should reject disallowed extensions', () => {
      const result = sandbox.validateExtension('malware.exe');

      expect(result.valid).toBe(false);
      expect(result.violation?.type).toBe('extension_denied');
    });

    it('should accept files without extension', () => {
      const result = sandbox.validateExtension('README');

      expect(result.valid).toBe(true);
    });
  });

  describe('isMCPAllowed', () => {
    it('should allow enabled whitelisted servers', () => {
      const result = sandbox.isMCPAllowed('web-search');

      expect(result.allowed).toBe(true);
      expect(result.config?.provider).toBe('brave');
    });

    it('should reject non-whitelisted servers', () => {
      const result = sandbox.isMCPAllowed('unknown-server');

      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('not whitelisted');
    });

    it('should reject disabled servers', () => {
      const result = sandbox.isMCPAllowed('disabled-server');

      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('disabled');
    });
  });

  describe('requiresMCPApproval', () => {
    it('should require approval for servers marked as such', () => {
      const requires = sandbox.requiresMCPSApproval('approval-required', 'read');

      expect(requires).toBe(true);
    });

    it('should not require approval for normal enabled servers', () => {
      const requires = sandbox.requiresMCPSApproval('web-search', 'search');

      expect(requires).toBe(false);
    });

    it('should require approval for unknown servers', () => {
      const requires = sandbox.requiresMCPSApproval('unknown-server', 'read');

      expect(requires).toBe(true);
    });
  });

  describe('safeReadFile', () => {
    it('should read valid files', async () => {
      const content = 'Test content';
      const filePath = path.join(testDir, 'test.md');
      await fs.writeFile(filePath, content);

      const result = await sandbox.safeReadFile('test.md');

      expect(result.success).toBe(true);
      expect(result.content).toBe(content);
    });

    it('should reject files outside workspace', async () => {
      const result = await sandbox.safeReadFile('../etc/passwd');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should reject files with disallowed extensions', async () => {
      const filePath = path.join(testDir, 'test.exe');
      await fs.writeFile(filePath, 'content');

      const result = await sandbox.safeReadFile('test.exe');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not allowed');
    });
  });

  describe('safeWriteFile', () => {
    it('should write valid files', async () => {
      const result = await sandbox.safeWriteFile('new-file.md', 'New content');

      expect(result.success).toBe(true);

      const content = await fs.readFile(path.join(testDir, 'new-file.md'), 'utf-8');
      expect(content).toBe('New content');
    });

    it('should create directories if needed', async () => {
      const result = await sandbox.safeWriteFile('new-dir/nested/file.md', 'content');

      expect(result.success).toBe(true);
      expect(await fs.pathExists(path.join(testDir, 'new-dir/nested/file.md'))).toBe(true);
    });

    it('should reject writes outside workspace', async () => {
      const result = await sandbox.safeWriteFile('../outside.md', 'content');

      expect(result.success).toBe(false);
    });
  });

  describe('safeDeleteFile', () => {
    it('should delete valid files', async () => {
      const filePath = path.join(testDir, 'to-delete.md');
      await fs.writeFile(filePath, 'content');

      const result = await sandbox.safeDeleteFile('to-delete.md');

      expect(result.success).toBe(true);
      expect(await fs.pathExists(filePath)).toBe(false);
    });

    it('should reject deletion outside workspace', async () => {
      const result = await sandbox.safeDeleteFile('../outside.md');

      expect(result.success).toBe(false);
    });
  });

  describe('safeListDir', () => {
    it('should list directory contents', async () => {
      await fs.writeFile(path.join(testDir, 'file1.md'), '1');
      await fs.writeFile(path.join(testDir, 'file2.md'), '2');

      const result = await sandbox.safeListDir('.');

      expect(result.success).toBe(true);
      expect(result.files).toContain('file1.md');
      expect(result.files).toContain('file2.md');
    });

    it('should reject listing outside workspace', async () => {
      const result = await sandbox.safeListDir('..');

      expect(result.success).toBe(false);
    });
  });

  describe('getViolations', () => {
    it('should track violations', () => {
      sandbox.validatePath('../etc/passwd');
      sandbox.validatePath('~/secrets');

      const violations = sandbox.getViolations();

      expect(violations).toHaveLength(2);
    });

    it('should clear violations', () => {
      sandbox.validatePath('../etc/passwd');
      sandbox.clearViolations();

      const violations = sandbox.getViolations();

      expect(violations).toHaveLength(0);
    });
  });
});
