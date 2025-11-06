import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { StateService } from '../../services/state.service';
import { MessageWithParts, MessagePart } from '../../models/session.model';
import { Subscription } from 'rxjs';
import { MessageComponent } from '../message/message.component';

@Component({
  selector: 'app-session-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, MessageComponent],
  template: `
    <div class="session-detail">
      <div class="messages-container" #messagesContainer>
        <div *ngIf="messages.length === 0" class="empty-state">
          <p>No messages yet</p>
          <p class="hint">Start a conversation by typing a message below</p>
        </div>

        <app-message
          *ngFor="let message of messages; trackBy: trackByMessageId"
          [message]="message"
        ></app-message>

        <div *ngIf="loading" class="loading-indicator">
          <div class="loading-spinner"></div>
          <span>AI is thinking...</span>
        </div>
      </div>

      <div class="input-container">
        <div class="input-wrapper">
          <textarea
            [(ngModel)]="inputText"
            (keydown)="onKeyDown($event)"
            placeholder="Type your message... (Shift+Enter for new line, Enter to send)"
            class="message-input"
            rows="1"
            #messageInput
          ></textarea>
          <button
            class="send-btn"
            [disabled]="!inputText.trim() || loading"
            (click)="sendMessage()"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .session-detail {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
    }

    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      text-align: center;
      color: var(--text-secondary);
    }

    .empty-state p {
      margin: 0.5rem 0;
    }

    .hint {
      font-size: 0.875rem;
      color: var(--text-tertiary);
    }

    .loading-indicator {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem;
      color: var(--text-secondary);
    }

    .loading-spinner {
      width: 20px;
      height: 20px;
      border: 2px solid var(--bg-tertiary);
      border-top-color: var(--primary);
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .input-container {
      padding: 1rem;
      background: var(--bg-secondary);
      border-top: 1px solid var(--border);
    }

    .input-wrapper {
      display: flex;
      gap: 0.75rem;
      align-items: flex-end;
    }

    .message-input {
      flex: 1;
      padding: 0.75rem;
      background: var(--bg-tertiary);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--text-primary);
      font-family: inherit;
      font-size: 0.875rem;
      resize: none;
      max-height: 200px;
      min-height: 44px;
    }

    .message-input:focus {
      outline: none;
      border-color: var(--primary);
    }

    .send-btn {
      padding: 0.75rem 1.25rem;
      background: var(--primary);
      color: white;
      border: none;
      border-radius: var(--radius);
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .send-btn:hover:not(:disabled) {
      background: var(--primary-hover);
    }

    .send-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `]
})
export class SessionDetailComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  @ViewChild('messageInput') private messageInput!: ElementRef;

  sessionId: string = '';
  messages: MessageWithParts[] = [];
  inputText: string = '';
  loading: boolean = false;
  private subscriptions = new Subscription();
  private shouldScrollToBottom = false;

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private stateService: StateService
  ) {}

  ngOnInit(): void {
    // Subscribe to route params and add to subscriptions for proper cleanup
    const routeSubscription = this.route.params.subscribe(params => {
      this.sessionId = params['id'];
      this.loadSession();
      this.loadMessages();
    });
    this.subscriptions.add(routeSubscription);
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    // Unsubscribe from all subscriptions to prevent memory leaks
    this.subscriptions.unsubscribe();
  }

  loadSession(): void {
    this.apiService.getSession(this.sessionId).subscribe({
      next: (session) => {
        this.stateService.setCurrentSession(session);
      },
      error: (error) => {
        console.error('Failed to load session:', error);
      }
    });
  }

  loadMessages(): void {
    this.apiService.getMessages(this.sessionId).subscribe({
      next: (messages) => {
        this.messages = messages;
        this.shouldScrollToBottom = true;
      },
      error: (error) => {
        console.error('Failed to load messages:', error);
      }
    });
  }

  sendMessage(): void {
    if (!this.inputText.trim() || this.loading) return;

    const text = this.inputText.trim();
    this.inputText = '';
    this.loading = true;

    this.apiService.sendMessage(this.sessionId, { text }).subscribe({
      next: (response) => {
        // Reload messages after sending
        this.loadMessages();
        this.loading = false;
      },
      error: (error) => {
        console.error('Failed to send message:', error);
        this.loading = false;
      }
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  trackByMessageId(index: number, message: MessageWithParts): string {
    return message.info.id;
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop =
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {
      console.error('Error scrolling to bottom:', err);
    }
  }
}
