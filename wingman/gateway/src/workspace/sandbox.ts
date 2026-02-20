/**
 * Workspace Sandbox
 * Security layer that confines all operations to the workspace directory
 * and enforces MCP whitelist restrictions
 */

import * as path from 'path';
import fs from 'fs-extra';
import { SandboxConfig, SecurityViolation, MCPServerConfig } from './types.js';

export class WorkspaceSandbox {
  private workspaceRoot: string;
  private config: SandboxConfig;
  private mcpWhitelist: Map<string, MCPServerConfig> = new Map();
  private violations: SecurityViolation[] = [];
  private auditLogPath: string;

  constructor(workspaceRoot: string, mcpConfig?: { servers: MCPServerConfig[] }) {
    this.workspaceRoot = path.resolve(workspaceRoot);
    this.auditLogPath = path.join(workspaceRoot, '.wingman', 'memory', 'SECURITY_AUDIT.md');

    this.config = {
      workspaceRoot: this.workspaceRoot,
      allowedPaths: [],
      deniedPatterns: [
        '../',
        '..\\',
        '/etc/',
        '/root/',
        '~',
        '$HOME',
        '%USERPROFILE%',
      ],
      maxFileSize: 10 * 1024 * 1024, // 10MB
      allowedExtensions: [
        '.md', '.txt', '.json', '.yaml', '.yml',
        '.csv', '.tsv',
        '.js', '.ts', '.mjs', '.cjs',
        '.py', '.sh', '.bash',
        '.html', '.css',
        '.xml', '.svg',
        '.pdf',
        '.png', '.jpg', '.jpeg', '.gif', '.webp',
      ],
    };

    // Load MCP whitelist
    if (mcpConfig?.servers) {
      for (const server of mcpConfig.servers) {
        this.mcpWhitelist.set(server.name, server);
      }
    }
  }

  /**
   * Validate a path is within the workspace
   */
  validatePath(targetPath: string): { valid: boolean; resolvedPath: string; violation?: SecurityViolation } {
    const resolvedPath = path.resolve(this.workspaceRoot, targetPath);

    // Check for path traversal attempts
    for (const pattern of this.config.deniedPatterns) {
      if (targetPath.includes(pattern)) {
        const violation: SecurityViolation = {
          type: 'path_traversal',
          path: targetPath,
          timestamp: new Date().toISOString(),
          details: `Path contains denied pattern: ${pattern}`,
        };
        this.logViolation(violation);
        return { valid: false, resolvedPath, violation };
      }
    }

    // Check if path is within workspace
    if (!resolvedPath.startsWith(this.workspaceRoot)) {
      const violation: SecurityViolation = {
        type: 'unauthorized_access',
        path: targetPath,
        timestamp: new Date().toISOString(),
        details: `Path resolves outside workspace: ${resolvedPath}`,
      };
      this.logViolation(violation);
      return { valid: false, resolvedPath, violation };
    }

    return { valid: true, resolvedPath };
  }

  /**
   * Validate file extension
   */
  validateExtension(filePath: string): { valid: boolean; violation?: SecurityViolation } {
    const ext = path.extname(filePath).toLowerCase();

    // Allow files without extension (directories, etc.)
    if (!ext) return { valid: true };

    if (!this.config.allowedExtensions.includes(ext)) {
      const violation: SecurityViolation = {
        type: 'extension_denied',
        path: filePath,
        timestamp: new Date().toISOString(),
        details: `File extension '${ext}' is not allowed`,
      };
      this.logViolation(violation);
      return { valid: false, violation };
    }

    return { valid: true };
  }

  /**
   * Validate file size
   */
  async validateFileSize(filePath: string): Promise<{ valid: boolean; violation?: SecurityViolation }> {
    try {
      const stat = await fs.stat(filePath);

      if (stat.size > this.config.maxFileSize) {
        const violation: SecurityViolation = {
          type: 'size_limit',
          path: filePath,
          timestamp: new Date().toISOString(),
          details: `File size ${stat.size} exceeds limit ${this.config.maxFileSize}`,
        };
        this.logViolation(violation);
        return { valid: false, violation };
      }

      return { valid: true };
    } catch {
      // File doesn't exist yet, size validation passes
      return { valid: true };
    }
  }

  /**
   * Full validation for a file operation
   */
  async validateFileOperation(
    targetPath: string,
    operation: 'read' | 'write' | 'delete'
  ): Promise<{ valid: boolean; resolvedPath?: string; violations: SecurityViolation[] }> {
    const violations: SecurityViolation[] = [];

    // Validate path
    const pathResult = this.validatePath(targetPath);
    if (!pathResult.valid) {
      violations.push(pathResult.violation!);
      return { valid: false, violations };
    }

    // Validate extension
    const extResult = this.validateExtension(targetPath);
    if (!extResult.valid) {
      violations.push(extResult.violation!);
      return { valid: false, violations };
    }

    // For read operations, check file size
    if (operation === 'read') {
      const sizeResult = await this.validateFileSize(pathResult.resolvedPath);
      if (!sizeResult.valid) {
        violations.push(sizeResult.violation!);
        return { valid: false, violations };
      }
    }

    return { valid: true, resolvedPath: pathResult.resolvedPath, violations };
  }

  /**
   * Check if MCP server is whitelisted and enabled
   */
  isMCPAllowed(serverName: string): { allowed: boolean; config?: MCPServerConfig; reason?: string } {
    const config = this.mcpWhitelist.get(serverName);

    if (!config) {
      const violation: SecurityViolation = {
        type: 'unauthorized_access',
        path: `mcp://${serverName}`,
        timestamp: new Date().toISOString(),
        details: `MCP server '${serverName}' is not in whitelist`,
      };
      this.logViolation(violation);
      return { allowed: false, reason: `MCP server '${serverName}' is not whitelisted` };
    }

    if (!config.enabled) {
      return { allowed: false, reason: `MCP server '${serverName}' is disabled`, config };
    }

    return { allowed: true, config };
  }

  /**
   * Check if MCP operation requires approval
   */
  requiresMCPSApproval(serverName: string, operation: string): boolean {
    const config = this.mcpWhitelist.get(serverName);

    if (!config) return true; // Unknown servers require approval

    if (config.requiresApproval) return true;

    // Check if operation is in allowed scopes
    if (config.scopes) {
      const scopeRequired = this.getScopeForOperation(operation);
      if (scopeRequired && !config.scopes.includes(scopeRequired)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get scope name for an operation
   */
  private getScopeForOperation(operation: string): string | null {
    const scopeMap: Record<string, string> = {
      'gmail.read': 'gmail.readonly',
      'gmail.send': 'gmail.send',
      'outlook.read': 'Mail.Read',
      'outlook.send': 'Mail.Send',
    };

    return scopeMap[operation] || null;
  }

  /**
   * Log a security violation
   */
  private logViolation(violation: SecurityViolation): void {
    this.violations.push(violation);
    this.appendAuditLog(violation);
  }

  /**
   * Append violation to audit log
   */
  private async appendAuditLog(violation: SecurityViolation): Promise<void> {
    const entry = `| ${violation.timestamp} | ${violation.type} | ${violation.path} | ${violation.details} |\n`;

    try {
      // Check if audit log exists
      if (!(await fs.pathExists(this.auditLogPath))) {
        const header = `# Security Audit Log

> All security violations are logged here.

| Timestamp | Type | Path | Details |
|-----------|------|------|---------|
`;
        await fs.writeFile(this.auditLogPath, header);
      }

      await fs.appendFile(this.auditLogPath, entry);
    } catch {
      // Silently fail if we can't write audit log
    }
  }

  /**
   * Get all violations
   */
  getViolations(): SecurityViolation[] {
    return [...this.violations];
  }

  /**
   * Clear violations (for testing)
   */
  clearViolations(): void {
    this.violations = [];
  }

  /**
   * Get workspace root
   */
  getWorkspaceRoot(): string {
    return this.workspaceRoot;
  }

  /**
   * Safe read file - validates and reads
   */
  async safeReadFile(filePath: string): Promise<{ success: boolean; content?: string; error?: string }> {
    const validation = await this.validateFileOperation(filePath, 'read');

    if (!validation.valid) {
      return {
        success: false,
        error: validation.violations.map(v => v.details).join('; '),
      };
    }

    try {
      const content = await fs.readFile(validation.resolvedPath!, 'utf-8');
      return { success: true, content };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Safe write file - validates and writes
   */
  async safeWriteFile(filePath: string, content: string | Buffer): Promise<{ success: boolean; error?: string }> {
    const validation = await this.validateFileOperation(filePath, 'write');

    if (!validation.valid) {
      return {
        success: false,
        error: validation.violations.map(v => v.details).join('; '),
      };
    }

    try {
      await fs.ensureDir(path.dirname(validation.resolvedPath!));
      await fs.writeFile(validation.resolvedPath!, content);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Safe delete file - validates and deletes
   */
  async safeDeleteFile(filePath: string): Promise<{ success: boolean; error?: string }> {
    const validation = await this.validateFileOperation(filePath, 'delete');

    if (!validation.valid) {
      return {
        success: false,
        error: validation.violations.map(v => v.details).join('; '),
      };
    }

    try {
      await fs.unlink(validation.resolvedPath!);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * List files in a directory (safely)
   */
  async safeListDir(dirPath: string): Promise<{ success: boolean; files?: string[]; error?: string }> {
    const pathValidation = this.validatePath(dirPath);

    if (!pathValidation.valid) {
      return {
        success: false,
        error: pathValidation.violation?.details,
      };
    }

    try {
      const entries = await fs.readdir(pathValidation.resolvedPath, { withFileTypes: true });
      const files = entries.map(e => e.name);
      return { success: true, files };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
