/**
 * Workspace Module Index
 * Exports all workspace-related functionality
 */

export * from './types.js';
export * from './initializer.js';
export * from './memory.js';
export * from './projects.js';
export * from './references.js';
export * from './sandbox.js';

// Re-export commonly used classes
import { MemoryManager } from './memory.js';
import { ProjectManager } from './projects.js';
import { ReferenceManager } from './references.js';
import { WorkspaceSandbox } from './sandbox.js';

/**
 * Main Workspace class that coordinates all workspace components
 */
export class Workspace {
  public readonly rootPath: string;
  public readonly memory: MemoryManager;
  public readonly projects: ProjectManager;
  public readonly references: ReferenceManager;
  public readonly sandbox: WorkspaceSandbox;

  constructor(workspacePath: string) {
    this.rootPath = workspacePath;
    this.memory = new MemoryManager(workspacePath);
    this.projects = new ProjectManager(workspacePath, this.memory);
    this.references = new ReferenceManager(workspacePath);
    this.sandbox = new WorkspaceSandbox(workspacePath);
  }

  /**
   * Get comprehensive workspace context for AI
   */
  async getContext(): Promise<string> {
    const parts: string[] = [];

    // Memory summary
    const memorySummary = await this.memory.getSummary();
    parts.push('## User & Memory');
    parts.push(memorySummary);

    // Current project
    const currentProject = await this.projects.getCurrentProject();
    if (currentProject) {
      parts.push('\n## Active Project');
      parts.push(`- **Name:** ${currentProject.displayName}`);
      parts.push(`- **Description:** ${currentProject.description}`);

      const projectContext = await this.projects.getCurrentContext();
      if (projectContext) {
        parts.push('\n### Project Context');
        parts.push(projectContext.substring(0, 500));
      }
    }

    // References summary
    const refSummary = await this.references.getSummary();
    parts.push('\n## References');
    parts.push(refSummary);

    return parts.join('\n');
  }

  /**
   * Get workspace status
   */
  async getStatus(): Promise<{
    valid: boolean;
    projectName: string | null;
    projectCount: number;
    referenceCount: number;
    stats: {
      emailsProcessed: number;
      emailsSent: number;
      researchQueries: number;
      digestsGenerated: number;
    };
  }> {
    const state = await this.memory.loadState();
    const projectList = await this.projects.listProjects();
    const refList = await this.references.listDocuments();

    return {
      valid: true,
      projectName: state.activeProject,
      projectCount: projectList.length,
      referenceCount: refList.length,
      stats: state.stats,
    };
  }
}
