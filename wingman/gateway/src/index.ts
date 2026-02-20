/**
 * Wingman Gateway
 * Main entry point for the Wingman AI Copilot
 */

export { Workspace } from './workspace/index.js';
export {
  initializeWorkspace,
  isValidWorkspace,
  getWorkspaceInfo,
  MemoryManager,
  ProjectManager,
  ReferenceManager,
  WorkspaceSandbox,
} from './workspace/index.js';
export * from './workspace/types.js';

/**
 * Gateway version
 */
export const VERSION = '0.1.0';
