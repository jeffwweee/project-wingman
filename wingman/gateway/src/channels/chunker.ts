/**
 * Message Chunker
 * Splits long messages while preserving code blocks and tables
 */

import { ChunkingConfig, MessageChunk } from './types.js';

const DEFAULT_CONFIG: ChunkingConfig = {
  maxLength: 4096,
  preserveCodeBlocks: true,
  preserveTables: true,
  addContinuationMarkers: true,
};

const CONTINUATION_HEADER = '📄 _Continued from previous message..._';
const CONTINUATION_FOOTER = '📄 _Continued in next message..._';

interface ProtectedRegion {
  start: number;
  end: number;
  type: 'code' | 'table';
}

export class MessageChunker {
  private config: ChunkingConfig;

  constructor(config?: Partial<ChunkingConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Chunk a message into multiple parts
   */
  chunk(text: string): MessageChunk[] {
    // If within limit, return as single chunk
    if (text.length <= this.config.maxLength) {
      return [{
        index: 0,
        total: 1,
        text,
        isFirst: true,
        isLast: true,
      }];
    }

    // Find protected regions (code blocks, tables)
    const protectedRegions = this.findProtectedRegions(text);

    // Find safe split points
    const splitPoints = this.findSplitPoints(text, protectedRegions);

    // Split the text
    const chunks = this.splitAtPoints(text, splitPoints);

    return chunks.map((chunk, index) => ({
      index,
      total: chunks.length,
      text: chunk,
      isFirst: index === 0,
      isLast: index === chunks.length - 1,
    }));
  }

  /**
   * Chunk and add continuation markers
   */
  chunkWithMarkers(text: string): MessageChunk[] {
    const rawChunks = this.chunk(text);

    if (rawChunks.length === 1 || !this.config.addContinuationMarkers) {
      return rawChunks;
    }

    return rawChunks.map((chunk) => {
      let text = chunk.text;

      if (!chunk.isFirst) {
        text = CONTINUATION_HEADER + '\n\n' + text;
      }

      if (!chunk.isLast) {
        text = text + '\n\n' + CONTINUATION_FOOTER;
      }

      return {
        ...chunk,
        text,
      };
    });
  }

  /**
   * Find protected regions (code blocks and tables)
   */
  private findProtectedRegions(text: string): ProtectedRegion[] {
    const regions: ProtectedRegion[] = [];

    // Find code blocks (``` ... ```)
    if (this.config.preserveCodeBlocks) {
      const codeBlockRegex = /```[\s\S]*?```/g;
      let match;
      while ((match = codeBlockRegex.exec(text)) !== null) {
        regions.push({
          start: match.index,
          end: match.index + match[0].length,
          type: 'code',
        });
      }
    }

    // Find tables (lines starting with | and containing |)
    if (this.config.preserveTables) {
      const lines = text.split('\n');
      let tableStart = -1;
      let tableEnd = -1;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const isTableLine = line.startsWith('|') && line.endsWith('|');

        if (isTableLine) {
          if (tableStart === -1) {
            tableStart = i;
          }
          tableEnd = i;
        } else if (tableStart !== -1) {
          // Table ended, record it
          const startPos = lines.slice(0, tableStart).join('\n').length + (tableStart > 0 ? 1 : 0);
          const endPos = lines.slice(0, tableEnd + 1).join('\n').length;
          regions.push({
            start: startPos,
            end: endPos,
            type: 'table',
          });
          tableStart = -1;
          tableEnd = -1;
        }
      }

      // Handle table at end of text
      if (tableStart !== -1) {
        const startPos = lines.slice(0, tableStart).join('\n').length + (tableStart > 0 ? 1 : 0);
        regions.push({
          start: startPos,
          end: text.length,
          type: 'table',
        });
      }
    }

    // Sort by start position
    return regions.sort((a, b) => a.start - b.start);
  }

  /**
   * Check if a position is within a protected region
   */
  private isInProtectedRegion(pos: number, regions: ProtectedRegion[]): boolean {
    return regions.some(region => pos >= region.start && pos <= region.end);
  }

  /**
   * Find safe split points
   */
  private findSplitPoints(text: string, regions: ProtectedRegion[]): number[] {
    const splitPoints: number[] = [];
    let currentPos = 0;
    const targetLength = this.config.maxLength - 200; // Leave room for markers

    while (currentPos < text.length) {
      const targetPos = currentPos + targetLength;

      if (targetPos >= text.length) {
        break;
      }

      // Find the best split point near targetPos
      const splitPoint = this.findBestSplitPoint(text, currentPos, targetPos, regions);

      if (splitPoint > currentPos) {
        splitPoints.push(splitPoint);
        currentPos = splitPoint;
      } else {
        // Can't find a good split point, force split at paragraph or line break
        const forcedPoint = this.findForcedSplitPoint(text, targetPos);
        splitPoints.push(forcedPoint);
        currentPos = forcedPoint;
      }
    }

    return splitPoints;
  }

  /**
   * Find the best split point near target position
   */
  private findBestSplitPoint(
    text: string,
    startPos: number,
    targetPos: number,
    regions: ProtectedRegion[]
  ): number {
    // Look for paragraph breaks (double newline) near targetPos
    const searchStart = Math.max(startPos, targetPos - 500);
    const searchEnd = Math.min(text.length, targetPos + 200);

    // Try to find paragraph break
    const searchText = text.slice(searchStart, searchEnd);
    const paragraphBreak = searchText.lastIndexOf('\n\n');

    if (paragraphBreak !== -1) {
      const absPos = searchStart + paragraphBreak + 2; // After the double newline
      if (!this.isInProtectedRegion(absPos, regions)) {
        return absPos;
      }
    }

    // Try to find single line break
    const lineBreak = searchText.lastIndexOf('\n');
    if (lineBreak !== -1) {
      const absPos = searchStart + lineBreak + 1;
      if (!this.isInProtectedRegion(absPos, regions)) {
        return absPos;
      }
    }

    // Try to find sentence end
    const sentenceEnd = this.findSentenceEnd(searchText);
    if (sentenceEnd !== -1) {
      const absPos = searchStart + sentenceEnd + 1;
      if (!this.isInProtectedRegion(absPos, regions)) {
        return absPos;
      }
    }

    return -1;
  }

  /**
   * Find sentence end (., !, ?) followed by space
   */
  private findSentenceEnd(text: string): number {
    const match = text.match(/[.!?]\s/);
    return match && match.index !== undefined ? match.index + 1 : -1;
  }

  /**
   * Force a split at the best available position
   */
  private findForcedSplitPoint(text: string, pos: number): number {
    // Try to find any newline before pos
    const prevNewline = text.lastIndexOf('\n', pos);
    if (prevNewline > pos - 500) {
      return prevNewline + 1;
    }

    // Try to find any newline after pos
    const nextNewline = text.indexOf('\n', pos);
    if (nextNewline !== -1 && nextNewline < pos + 200) {
      return nextNewline + 1;
    }

    // Force split at exact position
    return pos;
  }

  /**
   * Split text at given points
   */
  private splitAtPoints(text: string, points: number[]): string[] {
    if (points.length === 0) {
      return [text];
    }

    const chunks: string[] = [];
    let lastPos = 0;

    for (const point of points) {
      chunks.push(text.slice(lastPos, point).trim());
      lastPos = point;
    }

    // Add remaining text
    if (lastPos < text.length) {
      chunks.push(text.slice(lastPos).trim());
    }

    return chunks.filter(chunk => chunk.length > 0);
  }
}

/**
 * Create a chunker with platform-specific config
 */
export function createChunker(platform: 'telegram' | 'discord'): MessageChunker {
  const configs: Record<string, Partial<ChunkingConfig>> = {
    telegram: { maxLength: 4096 },
    discord: { maxLength: 2000 },
  };

  return new MessageChunker(configs[platform]);
}
