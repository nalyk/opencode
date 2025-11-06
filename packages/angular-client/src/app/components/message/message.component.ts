import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { marked } from 'marked';
import {
  MessageWithParts,
  MessagePart,
  MessageInfo,
  TextPart,
  ReasoningPart,
  ToolPart,
  FilePart,
  StepFinishPart,
  RetryPart,
  PatchPart,
  AssistantMessageInfo
} from '../../models/session.model';

@Component({
  selector: 'app-message',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="message" [class.user]="message.info.role === 'user'" [class.assistant]="message.info.role === 'assistant'">
      <div class="message-header">
        <div class="message-header-left">
          <span class="role">{{ message.info.role === 'user' ? 'You' : 'Assistant' }}</span>
          <span *ngIf="isAssistant(message.info)" class="model-badge">{{ getAssistantInfo(message.info).modelID }}</span>
          <span *ngIf="isAssistant(message.info) && getAssistantInfo(message.info).mode" class="mode-badge">
            {{ getAssistantInfo(message.info).mode }}
          </span>
        </div>
        <div class="message-header-right">
          <span *ngIf="isAssistant(message.info)" class="cost">{{ formatCost(getAssistantInfo(message.info).cost) }}</span>
          <span class="time">{{ formatTime(message.info.time.created) }}</span>
        </div>
      </div>

      <div class="message-content">
        <div *ngFor="let part of message.parts; trackBy: trackByPartId" class="message-part">

          <!-- Text Part -->
          <div *ngIf="part.type === 'text'" class="text-part"
               [class.synthetic]="isTextPart(part) && part.synthetic"
               [innerHTML]="formatText(getTextPartText(part))"></div>

          <!-- Reasoning/Thinking Part -->
          <div *ngIf="part.type === 'reasoning'" class="reasoning-part">
            <div class="reasoning-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              <span>Reasoning</span>
              <span *ngIf="isReasoningPart(part) && part.time?.end" class="duration">
                {{ formatDuration(part.time.start, part.time.end) }}
              </span>
            </div>
            <div class="reasoning-content">{{ getReasoningPartText(part) }}</div>
          </div>

          <!-- Tool Part -->
          <div *ngIf="part.type === 'tool'" class="tool-part"
               [class.pending]="getToolPart(part).state.status === 'pending'"
               [class.running]="getToolPart(part).state.status === 'running'"
               [class.completed]="getToolPart(part).state.status === 'completed'"
               [class.error]="getToolPart(part).state.status === 'error'">
            <div class="tool-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
              </svg>
              <span class="tool-name">{{ getToolPart(part).tool }}</span>
              <span class="tool-status-badge" [class.status-pending]="getToolPart(part).state.status === 'pending'"
                    [class.status-running]="getToolPart(part).state.status === 'running'"
                    [class.status-completed]="getToolPart(part).state.status === 'completed'"
                    [class.status-error]="getToolPart(part).state.status === 'error'">
                {{ getToolPart(part).state.status }}
              </span>
              <span *ngIf="getToolPart(part).state.time?.end" class="tool-duration">
                {{ formatDuration(getToolPart(part).state.time?.start, getToolPart(part).state.time?.end) }}
              </span>
            </div>

            <div *ngIf="getToolPart(part).state.title" class="tool-title">{{ getToolPart(part).state.title }}</div>

            <details class="tool-details" [open]="getToolPart(part).state.status === 'error'">
              <summary>Input</summary>
              <pre class="tool-input">{{ formatJson(getToolPart(part).state.input) }}</pre>
            </details>

            <div *ngIf="getToolPart(part).state.status === 'running'" class="tool-running">
              <div class="loading-spinner"></div>
              <span>Executing...</span>
            </div>

            <div *ngIf="getToolPart(part).state.status === 'completed' && getToolPart(part).state.output" class="tool-output">
              <strong>Output:</strong>
              <pre>{{ getToolPart(part).state.output }}</pre>
            </div>

            <div *ngIf="getToolPart(part).state.status === 'error' && getToolPart(part).state.error" class="tool-error">
              <strong>Error:</strong>
              <pre>{{ getToolPart(part).state.error }}</pre>
            </div>
          </div>

          <!-- File Part -->
          <div *ngIf="part.type === 'file'" class="file-part">
            <div class="file-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                <polyline points="13 2 13 9 20 9"></polyline>
              </svg>
              <span>{{ getFilePart(part).filename || 'File' }}</span>
              <span class="file-mime">{{ getFilePart(part).mime }}</span>
            </div>
          </div>

          <!-- Retry Part -->
          <div *ngIf="part.type === 'retry'" class="retry-part">
            <div class="retry-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="23 4 23 10 17 10"></polyline>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
              </svg>
              <span>Retry attempt {{ getRetryPart(part).attempt }}</span>
            </div>
            <div class="retry-message">{{ getRetryPart(part).error?.data?.message || 'Retrying...' }}</div>
          </div>

          <!-- Step Finish Part - Hidden (stats shown in header instead) -->

          <!-- Patch Part (code changes) -->
          <div *ngIf="part.type === 'patch'" class="patch-part">
            <div class="patch-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
              <span>Code changes ({{ getPatchPart(part).files.length }} files)</span>
            </div>
            <ul class="patch-files">
              <li *ngFor="let file of getPatchPart(part).files">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                  <polyline points="13 2 13 9 20 9"></polyline>
                </svg>
                {{ file }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Error display if message has error -->
      <div *ngIf="isAssistant(message.info) && getAssistantInfo(message.info).error" class="message-error">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <div>
          <strong>{{ getAssistantInfo(message.info).error.name || 'Error' }}:</strong>
          {{ getAssistantInfo(message.info).error.data?.message || 'Unknown error' }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .message {
      margin-bottom: 1.5rem;
      padding: 1rem;
      border-radius: var(--radius);
      background: var(--bg-secondary);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .message.user {
      background: var(--bg-tertiary);
      margin-left: 2rem;
    }

    .message.assistant {
      margin-right: 2rem;
    }

    .message-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid var(--border);
    }

    .message-header-left,
    .message-header-right {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .role {
      font-weight: 600;
      font-size: 0.875rem;
      color: var(--text-primary);
    }

    .model-badge,
    .mode-badge {
      font-size: 0.75rem;
      padding: 0.125rem 0.5rem;
      border-radius: 9999px;
      background: var(--bg-primary);
      color: var(--text-secondary);
      border: 1px solid var(--border);
    }

    .cost {
      font-size: 0.75rem;
      color: var(--text-secondary);
      font-weight: 500;
    }

    .time {
      font-size: 0.75rem;
      color: var(--text-tertiary);
    }

    .duration {
      font-size: 0.75rem;
      color: var(--text-tertiary);
      margin-left: auto;
    }

    .message-content {
      line-height: 1.6;
    }

    .message-part {
      margin-bottom: 0.75rem;
    }

    .message-part:last-child {
      margin-bottom: 0;
    }

    .text-part {
      color: var(--text-primary);
    }

    .text-part.synthetic {
      opacity: 0.7;
      font-size: 0.875rem;
      font-style: italic;
    }

    .reasoning-part {
      padding: 0.75rem;
      background: rgba(251, 191, 36, 0.1);
      border-left: 3px solid var(--warning);
      border-radius: 4px;
      margin: 0.5rem 0;
    }

    .reasoning-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 600;
      font-size: 0.875rem;
      color: var(--warning);
      margin-bottom: 0.5rem;
    }

    .reasoning-content {
      font-size: 0.875rem;
      color: var(--text-secondary);
      white-space: pre-wrap;
      font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
    }

    .tool-part {
      padding: 0.75rem;
      background: var(--bg-primary);
      border-left: 3px solid var(--primary);
      border-radius: 4px;
      margin: 0.5rem 0;
    }

    .tool-part.running {
      border-left-color: #3b82f6;
      background: rgba(59, 130, 246, 0.05);
    }

    .tool-part.completed {
      border-left-color: #10b981;
      background: rgba(16, 185, 129, 0.05);
    }

    .tool-part.error {
      border-left-color: var(--error);
      background: rgba(239, 68, 68, 0.05);
    }

    .tool-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 600;
      font-size: 0.875rem;
      margin-bottom: 0.5rem;
      flex-wrap: wrap;
    }

    .tool-name {
      color: var(--text-primary);
    }

    .tool-status-badge {
      font-size: 0.7rem;
      padding: 0.125rem 0.5rem;
      border-radius: 9999px;
      font-weight: 500;
      text-transform: uppercase;
    }

    .tool-status-badge.status-pending {
      background: rgba(156, 163, 175, 0.2);
      color: #6b7280;
    }

    .tool-status-badge.status-running {
      background: rgba(59, 130, 246, 0.2);
      color: #3b82f6;
    }

    .tool-status-badge.status-completed {
      background: rgba(16, 185, 129, 0.2);
      color: #10b981;
    }

    .tool-status-badge.status-error {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
    }

    .tool-duration {
      font-size: 0.75rem;
      color: var(--text-tertiary);
      margin-left: auto;
    }

    .tool-title {
      font-size: 0.875rem;
      color: var(--text-secondary);
      margin-bottom: 0.5rem;
    }

    .tool-details {
      margin: 0.5rem 0;
    }

    .tool-details summary {
      cursor: pointer;
      font-size: 0.875rem;
      font-weight: 500;
      padding: 0.25rem 0;
      color: var(--text-secondary);
      user-select: none;
    }

    .tool-details summary:hover {
      color: var(--text-primary);
    }

    .tool-input,
    .tool-output pre,
    .tool-error pre {
      margin: 0.5rem 0 0 0;
      padding: 0.5rem;
      background: var(--bg-secondary);
      border-radius: 4px;
      font-size: 0.75rem;
      overflow-x: auto;
      font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
      line-height: 1.5;
    }

    .tool-running {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem;
      color: #3b82f6;
      font-size: 0.875rem;
    }

    .loading-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(59, 130, 246, 0.2);
      border-top-color: #3b82f6;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .tool-output,
    .tool-error {
      margin-top: 0.5rem;
    }

    .tool-output strong,
    .tool-error strong {
      font-size: 0.875rem;
      color: var(--text-primary);
      display: block;
      margin-bottom: 0.25rem;
    }

    .file-part {
      padding: 0.5rem 0.75rem;
      background: rgba(139, 92, 246, 0.05);
      border-left: 3px solid #8b5cf6;
      border-radius: 4px;
      margin: 0.5rem 0;
    }

    .file-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.875rem;
      color: var(--text-primary);
    }

    .file-mime {
      font-size: 0.75rem;
      color: var(--text-tertiary);
      margin-left: auto;
    }

    .retry-part {
      padding: 0.75rem;
      background: rgba(251, 191, 36, 0.1);
      border-left: 3px solid var(--warning);
      border-radius: 4px;
      margin: 0.5rem 0;
    }

    .retry-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 600;
      font-size: 0.875rem;
      color: var(--warning);
      margin-bottom: 0.5rem;
    }

    .retry-message {
      font-size: 0.875rem;
      color: var(--text-secondary);
    }

    .step-finish-part {
      padding: 0.75rem;
      background: rgba(139, 92, 246, 0.05);
      border-radius: 4px;
      margin: 0.5rem 0;
    }

    .metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 0.75rem;
    }

    .metric {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .metric-label {
      font-size: 0.75rem;
      color: var(--text-tertiary);
      text-transform: uppercase;
      font-weight: 500;
    }

    .metric-value {
      font-size: 0.875rem;
      color: var(--text-primary);
      font-weight: 600;
    }

    .patch-part {
      padding: 0.75rem;
      background: rgba(16, 185, 129, 0.05);
      border-left: 3px solid #10b981;
      border-radius: 4px;
      margin: 0.5rem 0;
    }

    .patch-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 600;
      font-size: 0.875rem;
      color: #10b981;
      margin-bottom: 0.5rem;
    }

    .patch-files {
      list-style: none;
      padding: 0;
      margin: 0;
    }

    .patch-files li {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.25rem 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
      font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
    }

    .message-error {
      margin-top: 0.75rem;
      padding: 0.75rem;
      background: rgba(239, 68, 68, 0.1);
      border-left: 3px solid var(--error);
      border-radius: 4px;
      display: flex;
      align-items: flex-start;
      gap: 0.5rem;
      color: var(--error);
    }

    .message-error svg {
      flex-shrink: 0;
      margin-top: 0.125rem;
    }

    .message-error strong {
      display: block;
      margin-bottom: 0.25rem;
    }
  `]
})
export class MessageComponent {
  @Input() message!: MessageWithParts;

  constructor(private sanitizer: DomSanitizer) {
    marked.setOptions({
      breaks: true,
      gfm: true,
    });
  }

  // Type guards and helper methods
  isAssistant(info: MessageInfo): info is AssistantMessageInfo {
    return info.role === 'assistant';
  }

  getAssistantInfo(info: MessageInfo): AssistantMessageInfo {
    return info as AssistantMessageInfo;
  }

  isTextPart(part: MessagePart): part is TextPart {
    return part.type === 'text';
  }

  isReasoningPart(part: MessagePart): part is ReasoningPart {
    return part.type === 'reasoning';
  }

  getTextPartText(part: MessagePart): string {
    return this.isTextPart(part) ? part.text : '';
  }

  getReasoningPartText(part: MessagePart): string {
    return this.isReasoningPart(part) ? part.text : '';
  }

  getToolPart(part: MessagePart): ToolPart {
    return part as ToolPart;
  }

  getFilePart(part: MessagePart): FilePart {
    return part as FilePart;
  }

  getRetryPart(part: MessagePart): RetryPart {
    return part as RetryPart;
  }

  getStepFinishPart(part: MessagePart): StepFinishPart {
    return part as StepFinishPart;
  }

  getPatchPart(part: MessagePart): PatchPart {
    return part as PatchPart;
  }

  // Formatting methods
  formatTime(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  formatCost(cost: number): string {
    return `💰 $${cost.toFixed(4)}`;
  }

  formatDuration(start?: number, end?: number): string {
    if (!start || !end) return '';
    const duration = end - start;
    if (duration < 1000) return `${duration}ms`;
    if (duration < 60000) return `${(duration / 1000).toFixed(1)}s`;
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  }

  formatText(text: string): string {
    const html = marked.parse(text, { async: false }) as string;
    return this.sanitizer.sanitize(1, html) || '';
  }

  formatJson(obj: unknown): string {
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  }

  trackByPartId(index: number, part: MessagePart): string {
    return part.id;
  }
}
