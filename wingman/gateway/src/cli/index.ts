#!/usr/bin/env node

/**
 * Wingman CLI
 * Command-line interface for Wingman workspace management
 */

import { Command } from 'commander';
import chalk from 'chalk';
import * as path from 'path';
import fs from 'fs-extra';
import {
  initializeWorkspace,
  isValidWorkspace,
  getWorkspaceInfo,
  Workspace,
} from '../workspace/index.js';

const program = new Command();

program
  .name('wingman')
  .description('Wingman - AI Copilot Workspace Manager')
  .version('0.1.0');

// ============================================================================
// Init Command
// ============================================================================

program
  .command('init [path]')
  .description('Initialize a new Wingman workspace')
  .option('-n, --name <name>', 'Workspace name')
  .option('-f, --force', 'Force initialization even if directory exists')
  .action(async (targetPath?: string, options?: { name?: string; force?: boolean }) => {
    const workspacePath = targetPath
      ? path.resolve(targetPath)
      : process.cwd();

    console.log(chalk.blue('\n🚀 Initializing Wingman workspace...\n'));
    console.log(chalk.gray(`  Path: ${workspacePath}`));

    // Check if already a workspace
    if (!options?.force && await isValidWorkspace(workspacePath)) {
      console.log(chalk.yellow('\n⚠️  Directory is already a Wingman workspace.'));
      console.log(chalk.gray('   Use --force to reinitialize.\n'));
      return;
    }

    // Check if directory exists and has content
    if (await fs.pathExists(workspacePath)) {
      const entries = await fs.readdir(workspacePath);
      if (entries.length > 0 && !options?.force) {
        console.log(chalk.yellow('\n⚠️  Directory is not empty.'));
        console.log(chalk.gray('   Use --force to initialize anyway.\n'));
        return;
      }
    }

    const name = options?.name || path.basename(workspacePath);
    const result = await initializeWorkspace(workspacePath, name);

    if (result.success) {
      console.log(chalk.green('\n✅ Workspace initialized successfully!\n'));
      console.log(chalk.blue('Created:'));
      result.created.slice(0, 10).forEach(p => {
        console.log(chalk.gray(`  • ${path.relative(workspacePath, p)}`));
      });
      if (result.created.length > 10) {
        console.log(chalk.gray(`  ... and ${result.created.length - 10} more files`));
      }

      console.log(chalk.blue('\nNext steps:'));
      console.log(chalk.gray('  1. Edit .wingman/config/channels.yaml to configure Telegram/Discord'));
      console.log(chalk.gray('  2. Edit .wingman/memory/MEMORY.md with your profile'));
      console.log(chalk.gray('  3. Run `npm run start` to launch the gateway\n'));
    } else {
      console.log(chalk.red('\n❌ Failed to initialize workspace:'));
      result.errors.forEach(e => console.log(chalk.red(`  • ${e}`)));
      process.exit(1);
    }
  });

// ============================================================================
// Status Command
// ============================================================================

program
  .command('status [path]')
  .description('Show workspace status')
  .action(async (targetPath?: string) => {
    const workspacePath = targetPath
      ? path.resolve(targetPath)
      : process.cwd();

    console.log(chalk.blue('\n📋 Wingman Workspace Status\n'));

    const info = await getWorkspaceInfo(workspacePath);

    if (!info.valid) {
      console.log(chalk.red('  ❌ Not a valid Wingman workspace'));
      console.log(chalk.gray(`     ${info.error}\n`));
      return;
    }

    console.log(chalk.green('  ✅ Valid workspace'));
    console.log(chalk.gray(`     Version: ${info.config?.version}`));
    console.log(chalk.gray(`     Name: ${info.config?.name}`));
    console.log(chalk.gray(`     Created: ${info.config?.created?.split('T')[0]}`));

    // Load full workspace for detailed status
    const workspace = new Workspace(workspacePath);
    const status = await workspace.getStatus();

    console.log(chalk.blue('\n  📊 Statistics:'));
    console.log(chalk.gray(`     Emails processed: ${status.stats.emailsProcessed}`));
    console.log(chalk.gray(`     Emails sent: ${status.stats.emailsSent}`));
    console.log(chalk.gray(`     Research queries: ${status.stats.researchQueries}`));
    console.log(chalk.gray(`     Digests generated: ${status.stats.digestsGenerated}`));

    console.log(chalk.blue('\n  📁 Resources:'));
    console.log(chalk.gray(`     Projects: ${status.projectCount}`));
    console.log(chalk.gray(`     References: ${status.referenceCount}`));

    if (status.projectName) {
      console.log(chalk.blue('\n  🎯 Active Project:'));
      console.log(chalk.gray(`     ${status.projectName}`));
    }

    console.log();
  });

// ============================================================================
// Project Commands
// ============================================================================

const projectCmd = program
  .command('project')
  .description('Manage projects');

projectCmd
  .command('list [workspace]')
  .description('List all projects')
  .action(async (workspacePath?: string) => {
    const wsPath = workspacePath
      ? path.resolve(workspacePath)
      : process.cwd();

    const info = await getWorkspaceInfo(wsPath);
    if (!info.valid) {
      console.log(chalk.red('\n❌ Not a valid Wingman workspace\n'));
      return;
    }

    const workspace = new Workspace(wsPath);
    const projects = await workspace.projects.listProjects();

    console.log(chalk.blue('\n📁 Projects\n'));

    if (projects.length === 0) {
      console.log(chalk.gray('  No projects found.\n'));
      return;
    }

    for (const project of projects) {
      const active = info.state?.activeProject === project.name;
      const marker = active ? chalk.green('●') : chalk.gray('○');
      console.log(`  ${marker} ${chalk.bold(project.displayName)}`);
      console.log(chalk.gray(`    ${project.description}`));
      console.log(chalk.gray(`    Last accessed: ${project.lastAccessed.split('T')[0]}`));
    }
    console.log();
  });

projectCmd
  .command('use <name> [workspace]')
  .description('Switch to a project')
  .action(async (name: string, workspacePath?: string) => {
    const wsPath = workspacePath
      ? path.resolve(workspacePath)
      : process.cwd();

    const info = await getWorkspaceInfo(wsPath);
    if (!info.valid) {
      console.log(chalk.red('\n❌ Not a valid Wingman workspace\n'));
      return;
    }

    const workspace = new Workspace(wsPath);
    const result = await workspace.projects.switchProject(name);

    if (result.success) {
      console.log(chalk.green(`\n✅ Switched to project: ${result.project?.displayName}\n`));
    } else {
      console.log(chalk.red(`\n❌ ${result.error}\n`));
    }
  });

projectCmd
  .command('create <name> [workspace]')
  .description('Create a new project')
  .option('-d, --description <desc>', 'Project description')
  .action(async (name: string, workspacePath?: string, options?: { description?: string }) => {
    const wsPath = workspacePath
      ? path.resolve(workspacePath)
      : process.cwd();

    const info = await getWorkspaceInfo(wsPath);
    if (!info.valid) {
      console.log(chalk.red('\n❌ Not a valid Wingman workspace\n'));
      return;
    }

    const workspace = new Workspace(wsPath);
    const result = await workspace.projects.createProject(name, options?.description);

    if (result.success) {
      console.log(chalk.green(`\n✅ Created project: ${result.project?.displayName}\n`));
    } else {
      console.log(chalk.red(`\n❌ ${result.error}\n`));
    }
  });

// ============================================================================
// Memory Commands
// ============================================================================

const memoryCmd = program
  .command('memory')
  .description('Manage workspace memory');

memoryCmd
  .command('show [workspace]')
  .description('Show workspace memory')
  .action(async (workspacePath?: string) => {
    const wsPath = workspacePath
      ? path.resolve(workspacePath)
      : process.cwd();

    const info = await getWorkspaceInfo(wsPath);
    if (!info.valid) {
      console.log(chalk.red('\n❌ Not a valid Wingman workspace\n'));
      return;
    }

    const workspace = new Workspace(wsPath);
    const summary = await workspace.memory.getSummary();

    console.log(chalk.blue('\n🧠 Workspace Memory\n'));
    console.log(summary);
    console.log();
  });

// ============================================================================
// Reference Commands
// ============================================================================

const refCmd = program
  .command('ref')
  .description('Manage reference documents');

refCmd
  .command('list [workspace]')
  .description('List reference documents')
  .action(async (workspacePath?: string) => {
    const wsPath = workspacePath
      ? path.resolve(workspacePath)
      : process.cwd();

    const info = await getWorkspaceInfo(wsPath);
    if (!info.valid) {
      console.log(chalk.red('\n❌ Not a valid Wingman workspace\n'));
      return;
    }

    const workspace = new Workspace(wsPath);
    const docs = await workspace.references.listDocuments();

    console.log(chalk.blue('\n📚 Reference Documents\n'));

    if (docs.length === 0) {
      console.log(chalk.gray('  No reference documents found.\n'));
      return;
    }

    const byCategory: Record<string, typeof docs> = {
      docs: [],
      'best-practices': [],
      knowledge: [],
    };

    for (const doc of docs) {
      byCategory[doc.category].push(doc);
    }

    for (const [category, documents] of Object.entries(byCategory)) {
      if (documents.length > 0) {
        console.log(chalk.bold(`  ${category}:`));
        for (const doc of documents) {
          console.log(chalk.gray(`    • ${doc.name}`));
        }
      }
    }
    console.log();
  });

// ============================================================================
// Validate Command
// ============================================================================

program
  .command('validate [path]')
  .description('Validate a workspace')
  .action(async (targetPath?: string) => {
    const workspacePath = targetPath
      ? path.resolve(targetPath)
      : process.cwd();

    console.log(chalk.blue('\n🔍 Validating workspace...\n'));

    const valid = await isValidWorkspace(workspacePath);

    if (valid) {
      console.log(chalk.green('  ✅ Valid Wingman workspace\n'));
    } else {
      console.log(chalk.red('  ❌ Not a valid Wingman workspace\n'));
      console.log(chalk.gray('  Required structure:'));
      console.log(chalk.gray('    .wingman/'));
      console.log(chalk.gray('      config/'));
      console.log(chalk.gray('      memory/'));
      console.log(chalk.gray('      skills/'));
      console.log(chalk.gray('    projects/'));
      console.log();
    }
  });

// ============================================================================
// Context Command (for debugging)
// ============================================================================

program
  .command('context [workspace]')
  .description('Show AI context (for debugging)')
  .action(async (workspacePath?: string) => {
    const wsPath = workspacePath
      ? path.resolve(workspacePath)
      : process.cwd();

    const info = await getWorkspaceInfo(wsPath);
    if (!info.valid) {
      console.log(chalk.red('\n❌ Not a valid Wingman workspace\n'));
      return;
    }

    const workspace = new Workspace(wsPath);
    const context = await workspace.getContext();

    console.log(chalk.blue('\n🤖 AI Context\n'));
    console.log(context);
    console.log();
  });

// Parse arguments
program.parse();
