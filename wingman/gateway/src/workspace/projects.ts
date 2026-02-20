/**
 * Project Manager
 * Handles project context loading, switching, and management
 */

import * as path from 'path';
import fs from 'fs-extra';
import { Project } from './types.js';
import { MemoryManager } from './memory.js';

export class ProjectManager {
  private _workspacePath: string;
  private projectsPath: string;
  private memoryManager: MemoryManager;
  private currentProject: Project | null = null;

  constructor(workspacePath: string, memoryManager: MemoryManager) {
    this._workspacePath = workspacePath;
    this.projectsPath = path.join(workspacePath, 'projects');
    this.memoryManager = memoryManager;
  }

  /** Get the workspace path */
  get workspacePath(): string {
    return this._workspacePath;
  }

  /**
   * List all available projects
   */
  async listProjects(): Promise<Project[]> {
    const projects: Project[] = [];
    const entries = await fs.readdir(this.projectsPath, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const project = await this.loadProject(entry.name);
        if (project) {
          projects.push(project);
        }
      }
    }

    return projects.sort((a, b) =>
      new Date(b.lastAccessed).getTime() - new Date(a.lastAccessed).getTime()
    );
  }

  /**
   * Load a project by name
   */
  async loadProject(name: string): Promise<Project | null> {
    const projectDir = path.join(this.projectsPath, name);

    if (!(await fs.pathExists(projectDir))) {
      return null;
    }

    const contextPath = path.join(projectDir, 'context.md');
    const tasksPath = path.join(projectDir, 'tasks.json');
    const memoryPath = path.join(projectDir, 'memory.md');

    // Get stats for last accessed time
    const stat = await fs.stat(projectDir);

    return {
      name,
      displayName: this.formatDisplayName(name),
      description: await this.extractDescription(contextPath),
      created: stat.birthtime.toISOString(),
      lastAccessed: stat.mtime.toISOString(),
      context: contextPath,
      tasks: tasksPath,
      memory: memoryPath,
    };
  }

  /**
   * Switch to a project
   */
  async switchProject(name: string): Promise<{
    success: boolean;
    project?: Project;
    context?: string;
    error?: string;
  }> {
    const project = await this.loadProject(name);

    if (!project) {
      return {
        success: false,
        error: `Project '${name}' not found. Available projects: ${(await this.listProjects()).map(p => p.name).join(', ')}`,
      };
    }

    // Load project context
    let contextContent = '';
    try {
      contextContent = await fs.readFile(project.context, 'utf-8');
    } catch {
      contextContent = `# ${project.displayName}\n\nNo context available.`;
    }

    // Update state
    await this.memoryManager.setActiveProject(name);

    // Update last accessed time
    const touchPath = path.join(this.projectsPath, name, '.touch');
    await fs.writeFile(touchPath, new Date().toISOString());

    this.currentProject = project;

    return {
      success: true,
      project,
      context: contextContent,
    };
  }

  /**
   * Get the current active project
   */
  async getCurrentProject(): Promise<Project | null> {
    if (this.currentProject) {
      return this.currentProject;
    }

    const state = await this.memoryManager.loadState();
    if (state.activeProject) {
      this.currentProject = await this.loadProject(state.activeProject);
      return this.currentProject;
    }

    return null;
  }

  /**
   * Get the current project context
   */
  async getCurrentContext(): Promise<string> {
    const project = await this.getCurrentProject();
    if (!project) {
      return 'No active project. Use `/project use <name>` to switch to a project.';
    }

    try {
      return await fs.readFile(project.context, 'utf-8');
    } catch {
      return `# ${project.displayName}\n\nContext file not found.`;
    }
  }

  /**
   * Create a new project
   */
  async createProject(name: string, description?: string): Promise<{
    success: boolean;
    project?: Project;
    error?: string;
  }> {
    const safeName = this.sanitizeName(name);
    const projectDir = path.join(this.projectsPath, safeName);

    if (await fs.pathExists(projectDir)) {
      return {
        success: false,
        error: `Project '${safeName}' already exists.`,
      };
    }

    try {
      await fs.ensureDir(projectDir);

      // Create context.md
      const contextContent = `# ${this.formatDisplayName(safeName)}

${description || 'Project description goes here.'}

## Tech Stack

- (Add technologies here)

## Conventions

- (Add coding conventions here)

## Notes

- (Add project notes here)
`;
      await fs.writeFile(path.join(projectDir, 'context.md'), contextContent);

      // Create tasks.json
      const tasksContent = {
        project: safeName,
        last_updated: new Date().toISOString(),
        features: [],
      };
      await fs.writeJson(path.join(projectDir, 'tasks.json'), tasksContent, { spaces: 2 });

      // Create memory.md
      const memoryContent = `# Project Memory: ${this.formatDisplayName(safeName)}

## Session Log

### ${new Date().toISOString().split('T')[0]}
- Project created

## Notes

Project-specific notes will be stored here.
`;
      await fs.writeFile(path.join(projectDir, 'memory.md'), memoryContent);

      const project = await this.loadProject(safeName);
      if (!project) {
        return { success: false, error: 'Failed to load created project' };
      }
      return { success: true, project };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update project context
   */
  async updateProjectContext(name: string, context: string): Promise<boolean> {
    const projectDir = path.join(this.projectsPath, name);
    if (!(await fs.pathExists(projectDir))) {
      return false;
    }

    await fs.writeFile(path.join(projectDir, 'context.md'), context);
    return true;
  }

  /**
   * Get project memory
   */
  async getProjectMemory(name: string): Promise<string> {
    const memoryPath = path.join(this.projectsPath, name, 'memory.md');
    try {
      return await fs.readFile(memoryPath, 'utf-8');
    } catch {
      return '';
    }
  }

  /**
   * Append to project memory
   */
  async appendProjectMemory(name: string, entry: string): Promise<boolean> {
    const memoryPath = path.join(this.projectsPath, name, 'memory.md');
    if (!(await fs.pathExists(memoryPath))) {
      return false;
    }

    const timestamp = new Date().toISOString();
    const content = `\n### ${timestamp}\n${entry}\n`;
    await fs.appendFile(memoryPath, content);
    return true;
  }

  /**
   * Sanitize project name for filesystem
   */
  private sanitizeName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);
  }

  /**
   * Format display name from filesystem name
   */
  private formatDisplayName(name: string): string {
    return name
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Extract description from context.md
   */
  private async extractDescription(contextPath: string): Promise<string> {
    try {
      const content = await fs.readFile(contextPath, 'utf-8');
      // Get first paragraph after title
      const lines = content.split('\n');
      let inFirstParagraph = false;
      const paragraphs: string[] = [];

      for (const line of lines) {
        if (line.startsWith('# ')) continue;
        if (line.trim() === '') {
          if (inFirstParagraph) break;
          continue;
        }
        inFirstParagraph = true;
        paragraphs.push(line.trim());
      }

      return paragraphs.join(' ').substring(0, 100) || 'No description';
    } catch {
      return 'No description';
    }
  }
}
