/**
 * Reference Manager
 * Handles loading and searching reference documents
 */

import * as path from 'path';
import fs from 'fs-extra';
import { glob } from 'glob';

export interface ReferenceDocument {
  name: string;
  path: string;
  category: 'docs' | 'best-practices' | 'knowledge';
  content?: string;
  lastModified: string;
}

export class ReferenceManager {
  private _workspacePath: string;
  private referencesPath: string;
  private cache: Map<string, ReferenceDocument> = new Map();

  constructor(workspacePath: string) {
    this._workspacePath = workspacePath;
    this.referencesPath = path.join(workspacePath, 'references');
  }

  /** Get the workspace path */
  get workspacePath(): string {
    return this._workspacePath;
  }

  /**
   * List all reference documents
   */
  async listDocuments(): Promise<ReferenceDocument[]> {
    const documents: ReferenceDocument[] = [];
    const categories: ReferenceDocument['category'][] = ['docs', 'best-practices', 'knowledge'];

    for (const category of categories) {
      const categoryPath = path.join(this.referencesPath, category);
      if (!(await fs.pathExists(categoryPath))) continue;

      const files = await glob('**/*.md', { cwd: categoryPath });

      for (const file of files) {
        const fullPath = path.join(categoryPath, file);
        const stat = await fs.stat(fullPath);
        const name = path.basename(file, '.md');

        documents.push({
          name,
          path: fullPath,
          category,
          lastModified: stat.mtime.toISOString(),
        });
      }
    }

    return documents;
  }

  /**
   * Get a specific document by name and category
   */
  async getDocument(name: string, category?: ReferenceDocument['category']): Promise<ReferenceDocument | null> {
    const documents = await this.listDocuments();
    const doc = documents.find(d =>
      d.name.toLowerCase() === name.toLowerCase() &&
      (!category || d.category === category)
    );

    if (!doc) return null;

    // Load content if not cached
    if (!doc.content) {
      doc.content = await fs.readFile(doc.path, 'utf-8');
      this.cache.set(doc.path, doc);
    }

    return doc;
  }

  /**
   * Search documents by content
   */
  async searchDocuments(query: string, options?: {
    category?: ReferenceDocument['category'];
    limit?: number;
  }): Promise<Array<ReferenceDocument & { matches: string[] }>> {
    const documents = await this.listDocuments();
    const results: Array<ReferenceDocument & { matches: string[] }> = [];
    const queryLower = query.toLowerCase();

    for (const doc of documents) {
      if (options?.category && doc.category !== options.category) continue;

      // Load content
      if (!doc.content) {
        doc.content = await fs.readFile(doc.path, 'utf-8');
      }

      const contentLower = doc.content.toLowerCase();
      const matches: string[] = [];

      // Check if name matches
      if (doc.name.toLowerCase().includes(queryLower)) {
        matches.push(`name: ${doc.name}`);
      }

      // Check content for matches
      if (contentLower.includes(queryLower)) {
        // Find context around match
        const lines = doc.content.split('\n');
        for (const line of lines) {
          if (line.toLowerCase().includes(queryLower)) {
            matches.push(line.trim().substring(0, 100));
            if (matches.length >= 3) break;
          }
        }
      }

      if (matches.length > 0) {
        results.push({ ...doc, matches });
      }

      if (options?.limit && results.length >= options.limit) break;
    }

    return results;
  }

  /**
   * Get all reference content combined (for context injection)
   */
  async getAllContent(options?: {
    category?: ReferenceDocument['category'];
    maxLength?: number;
  }): Promise<string> {
    const documents = await this.listDocuments();
    const parts: string[] = [];
    let totalLength = 0;
    const maxLength = options?.maxLength || 10000;

    for (const doc of documents) {
      if (options?.category && doc.category !== options.category) continue;

      if (!doc.content) {
        doc.content = await fs.readFile(doc.path, 'utf-8');
      }

      const header = `\n---\n# Reference: ${doc.name} (${doc.category})\n---\n`;
      const content = header + doc.content;

      if (totalLength + content.length > maxLength) {
        break;
      }

      parts.push(content);
      totalLength += content.length;
    }

    return parts.join('\n');
  }

  /**
   * Add a new reference document
   */
  async addDocument(
    name: string,
    category: ReferenceDocument['category'],
    content: string
  ): Promise<ReferenceDocument> {
    const categoryPath = path.join(this.referencesPath, category);
    await fs.ensureDir(categoryPath);

    const safeName = name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const filePath = path.join(categoryPath, `${safeName}.md`);

    await fs.writeFile(filePath, content);

    return {
      name: safeName,
      path: filePath,
      category,
      content,
      lastModified: new Date().toISOString(),
    };
  }

  /**
   * Update an existing reference document
   */
  async updateDocument(
    name: string,
    category: ReferenceDocument['category'],
    content: string
  ): Promise<boolean> {
    const filePath = path.join(this.referencesPath, category, `${name}.md`);

    if (!(await fs.pathExists(filePath))) {
      return false;
    }

    await fs.writeFile(filePath, content);
    this.cache.delete(filePath);

    return true;
  }

  /**
   * Delete a reference document
   */
  async deleteDocument(name: string, category: ReferenceDocument['category']): Promise<boolean> {
    const filePath = path.join(this.referencesPath, category, `${name}.md`);

    if (!(await fs.pathExists(filePath))) {
      return false;
    }

    await fs.unlink(filePath);
    this.cache.delete(filePath);

    return true;
  }

  /**
   * Get reference summary for context
   */
  async getSummary(): Promise<string> {
    const documents = await this.listDocuments();

    if (documents.length === 0) {
      return 'No reference documents available.';
    }

    const byCategory: Record<string, string[]> = {
      docs: [],
      'best-practices': [],
      knowledge: [],
    };

    for (const doc of documents) {
      byCategory[doc.category].push(doc.name);
    }

    const parts: string[] = ['Reference documents available:'];

    for (const [category, names] of Object.entries(byCategory)) {
      if (names.length > 0) {
        parts.push(`- ${category}: ${names.join(', ')}`);
      }
    }

    return parts.join('\n');
  }
}
