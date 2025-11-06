import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { marked } from 'marked';
import { MessageWithParts, MessagePart } from '../../models/session.model';

@Component({
  selector: 'app-message',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="message" [class.user]="message.info.role === 'user'" [class.assistant]="message.info.role === 'assistant'">
      <div class="message-header">
        <span class="role">{{ message.info.role === 'user' ? 'You' : 'Assistant' }}</span>
        <span class="time">{{ formatTime(message.info.time.created) }}</span>
      </div>

      <div class="message-content">
        <div *ngFor="let part of message.parts" class="message-part">
          <div *ngIf="part.type === 'text'" class="text-part" [innerHTML]="formatText(part.text || '')"></div>

          <div *ngIf="part.type === 'thinking'" class="thinking-part">
            <div class="thinking-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              Thinking
            </div>
            <div class="thinking-content">{{ part.text }}</div>
          </div>

          <div *ngIf="part.type === 'tool_use'" class="tool-use-part">
            <div class="tool-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
              </svg>
              Using tool: {{ part.name }}
            </div>
            <pre *ngIf="part.input" class="tool-input">{{ formatJson(part.input) }}</pre>
          </div>

          <div *ngIf="part.type === 'tool_result'" class="tool-result-part" [class.error]="part.is_error">
            <div class="tool-result-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 11 12 14 22 4"></polyline>
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
              </svg>
              Tool result {{ part.is_error ? '(error)' : '' }}
            </div>
            <pre class="tool-result-content">{{ formatContent(part.content) }}</pre>
          </div>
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

    .role {
      font-weight: 600;
      font-size: 0.875rem;
    }

    .time {
      font-size: 0.75rem;
      color: var(--text-tertiary);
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
      white-space: pre-wrap;
      word-wrap: break-word;
    }

    .thinking-part {
      padding: 0.75rem;
      background: var(--bg-primary);
      border-left: 3px solid var(--warning);
      border-radius: 4px;
    }

    .thinking-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 600;
      font-size: 0.875rem;
      color: var(--warning);
      margin-bottom: 0.5rem;
    }

    .thinking-content {
      font-size: 0.875rem;
      color: var(--text-secondary);
      font-style: italic;
    }

    .tool-use-part,
    .tool-result-part {
      padding: 0.75rem;
      background: var(--bg-primary);
      border-left: 3px solid var(--primary);
      border-radius: 4px;
    }

    .tool-result-part.error {
      border-left-color: var(--error);
    }

    .tool-header,
    .tool-result-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 600;
      font-size: 0.875rem;
      margin-bottom: 0.5rem;
    }

    .tool-input,
    .tool-result-content {
      margin: 0;
      padding: 0.5rem;
      background: var(--bg-secondary);
      border-radius: 4px;
      font-size: 0.75rem;
      overflow-x: auto;
    }
  `]
})
export class MessageComponent {
  @Input() message!: MessageWithParts;

  constructor(private sanitizer: DomSanitizer) {
    // Configure marked for security
    marked.setOptions({
      breaks: true,
      gfm: true,
    });
  }

  formatTime(timestamp: number): string {
    return new Date(timestamp).toLocaleTimeString();
  }

  formatText(text: string): string {
    // Use marked to parse markdown safely
    const html = marked.parse(text, { async: false }) as string;
    // Sanitize the output to prevent XSS using SecurityContext.HTML (value: 1)
    return this.sanitizer.sanitize(1, html) || '';
  }

  formatJson(obj: unknown): string {
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  }

  formatContent(content: unknown): string {
    if (typeof content === 'string') {
      return content;
    }
    return this.formatJson(content);
  }
}
