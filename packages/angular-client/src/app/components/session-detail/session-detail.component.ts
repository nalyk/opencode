import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { StateService } from '../../services/state.service';
import { MessageWithParts } from '../../models/session.model';
import { Subscription } from 'rxjs';
import { MessageComponent } from '../message/message.component';
import { ModelSelectorComponent } from '../model-selector/model-selector.component';

/**
 * v3.0 Session Detail Component - Real-time message streaming
 *
 * Features:
 * - Subscribes to state service for real-time message updates via SSE
 * - Displays streaming text, thinking, tool calls as they happen
 * - Auto-scrolls to bottom on new messages
 * - Shows loading state during AI response
 */
@Component({
  selector: 'app-session-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, MessageComponent, ModelSelectorComponent],
  template: `
    <div class="session-detail">
      <div class="header-bar">
        <app-model-selector
          (modelSelected)="onModelSelected($event)"
        ></app-model-selector>

        <div class="controls">
          <select class="control-select" [(ngModel)]="selectedAgent" title="Agent">
            <option *ngFor="let agent of availableAgents" [value]="agent.name">
              {{ agent.name | titlecase }}
            </option>
          </select>

          <select class="control-select" [(ngModel)]="selectedMode" title="Mode">
            <option value="code">Code</option>
            <option value="plan">Plan</option>
          </select>
        </div>

        <div class="session-stats">
          <div class="stat">
            <span class="stat-label">TOKENS IN:</span>
            <span class="stat-value">{{ sessionStats.tokensIn.toLocaleString() }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">TOKENS OUT:</span>
            <span class="stat-value">{{ sessionStats.tokensOut.toLocaleString() }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">REASONING:</span>
            <span class="stat-value">{{ sessionStats.reasoning.toLocaleString() }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">COST:</span>
            <span class="stat-value">💰 {{ formatCost(sessionStats.cost) }}</span>
          </div>
        </div>
      </div>

      <div class="messages-container" #messagesContainer>
        <div *ngIf="messages.length === 0 && !loading" class="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <p>Start a Conversation</p>
          <p class="hint">Send a message to begin interacting with the AI assistant</p>
        </div>

        <app-message
          *ngFor="let message of messages; trackBy: trackByMessageId"
          [message]="message"
        ></app-message>

        <div *ngIf="loading && lastUserMessage" class="user-message-preview">
          <div class="message-bubble">{{ lastUserMessage }}</div>
        </div>

        <div *ngIf="loading" class="loading-indicator">
          <div class="loading-spinner"></div>
          <span>AI is responding...</span>
        </div>
      </div>

      <!-- Fixed input at bottom (outside messages-container) -->
      <div class="input-container">
        <div class="input-wrapper">
          <textarea
            [(ngModel)]="inputText"
            (keydown)="onKeyDown($event)"
            placeholder="Type your message... (Shift+Enter for new line, Enter to send)"
            class="message-input"
            rows="1"
            #messageInput
            [disabled]="loading"
          ></textarea>
          <button
            class="send-btn"
            [disabled]="!inputText.trim() || loading"
            (click)="sendMessage()"
            title="Send message"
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
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
    }

    .session-detail {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
    }

    .header-bar {
      display: flex;
      align-items: center;
      gap: 1rem;
      background: var(--bg-secondary);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }

    .controls {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }

    .control-select {
      padding: 0.4rem 0.6rem;
      background: var(--bg-tertiary);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--text-primary);
      font-size: 0.75rem;
      cursor: pointer;
    }

    .control-select:hover {
      border-color: var(--primary);
    }

    .control-select:focus {
      outline: none;
      border-color: var(--primary);
    }

    .session-stats {
      display: flex;
      gap: 1.5rem;
      padding: 0.5rem 1rem;
      align-items: center;
      margin-left: auto;
    }

    .stat {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .stat-label {
      font-size: 0.625rem;
      color: var(--text-tertiary);
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }

    .stat-value {
      font-size: 0.875rem;
      color: var(--text-primary);
      font-weight: 500;
      font-family: 'Courier New', monospace;
    }

    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
      scroll-behavior: smooth;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      text-align: center;
      color: var(--text-secondary);
      gap: 1rem;
    }

    .empty-state svg {
      opacity: 0.3;
    }

    .empty-state p {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 500;
    }

    .hint {
      font-size: 0.875rem !important;
      font-weight: 400 !important;
      color: var(--text-tertiary) !important;
    }

    .user-message-preview {
      margin-bottom: 1rem;
      display: flex;
      justify-content: flex-end;
    }

    .message-bubble {
      max-width: 70%;
      padding: 0.75rem 1rem;
      background: var(--bg-tertiary);
      border-radius: var(--radius);
      color: var(--text-primary);
      opacity: 0.7;
    }

    .loading-indicator {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem;
      color: var(--text-secondary);
      font-size: 0.875rem;
    }

    .loading-spinner {
      width: 20px;
      height: 20px;
      border: 2px solid rgba(59, 130, 246, 0.2);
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
      line-height: 1.5;
    }

    .message-input:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    .message-input:disabled {
      opacity: 0.6;
      cursor: not-allowed;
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
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
    }

    .send-btn:active:not(:disabled) {
      transform: translateY(0);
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
  lastUserMessage: string = '';
  selectedModel: { providerID: string; modelID: string } | null = null;
  sessionStats = { tokensIn: 0, tokensOut: 0, reasoning: 0, cost: 0 };
  toolsConfig: { [key: string]: boolean } = {};
  availableAgents: Array<{name: string; description?: string; mode: string}> = [];
  selectedAgent: string = 'build';
  selectedMode: string = 'code';
  customInstructions: string[] = [];
  private subscriptions = new Subscription();
  private shouldScrollToBottom = false;
  private previousMessageCount = 0;

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private stateService: StateService
  ) {
    console.log('[Session Detail] v3.0 Component initialized');
  }

  ngOnInit(): void {
    // Load tools config from backend
    this.apiService.getConfig().subscribe({
      next: (config: any) => {
        this.toolsConfig = config.tools || {};
        console.log('[Session Detail] ✓ Tools config loaded:', this.toolsConfig);
      },
      error: (error) => {
        console.error('[Session Detail] ✗ Failed to load config:', error);
      }
    });

    // Load available agents from backend
    this.apiService.getAgents().subscribe({
      next: (agents) => {
        this.availableAgents = agents.filter(a => a.mode === 'primary');
        console.log('[Session Detail] ✓ Agents loaded:', this.availableAgents.map(a => a.name));
      },
      error: (error) => {
        console.error('[Session Detail] ✗ Failed to load agents:', error);
      }
    });

    // Subscribe to route params
    const routeSubscription = this.route.params.subscribe(params => {
      this.sessionId = params['id'];
      console.log(`[Session Detail] Loading session: ${this.sessionId}`);
      this.loadSession();
      this.loadMessages();
      this.subscribeToLiveUpdates();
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
    console.log('[Session Detail] Component destroyed, cleaning up...');
    this.subscriptions.unsubscribe();
  }

  loadSession(): void {
    this.apiService.getSession(this.sessionId).subscribe({
      next: (session) => {
        this.stateService.setCurrentSession(session);
        console.log(`[Session Detail] ✓ Session loaded: ${session.title}`);
      },
      error: (error) => {
        console.error('[Session Detail] ✗ Failed to load session:', error);
      }
    });
  }

  loadMessages(): void {
    console.log(`[Session Detail] Loading messages for session ${this.sessionId}...`);
    this.apiService.getMessages(this.sessionId).subscribe({
      next: (messages) => {
        this.stateService.setMessages(this.sessionId, messages);
        this.messages = messages;
        this.shouldScrollToBottom = true;
        console.log(`[Session Detail] ✓ Loaded ${messages.length} messages`);
      },
      error: (error) => {
        console.error('[Session Detail] ✗ Failed to load messages:', error);
      }
    });
  }

  /**
   * Subscribe to real-time message updates from state service (SSE)
   * This is CRITICAL for v3.0 - enables live streaming!
   */
  subscribeToLiveUpdates(): void {
    console.log('[Session Detail] ⚡ Subscribing to live updates...');

    const messagesSubscription = this.stateService.messages$.subscribe(messagesMap => {
      const sessionMessages = messagesMap.get(this.sessionId);
      if (sessionMessages) {
        const previousCount = this.messages.length;
        this.messages = sessionMessages;

        // Calculate session stats
        this.calculateSessionStats();

        // Auto-scroll if new messages or parts added
        if (this.messages.length > previousCount || this.hasNewParts()) {
          this.shouldScrollToBottom = true;
        }

        // Check if assistant is still responding
        const lastMessage = this.messages[this.messages.length - 1];
        if (lastMessage && lastMessage.info.role === 'assistant') {
          const hasUnfinishedParts = lastMessage.parts.some(part => {
            if (part.type === 'tool') {
              const toolPart = part as any;
              return toolPart.state?.status === 'pending' || toolPart.state?.status === 'running';
            }
            return false;
          });

          if (!hasUnfinishedParts && this.loading) {
            this.loading = false;
            console.log('[Session Detail] ✓ Response completed');
          }
        }
      }
    });

    this.subscriptions.add(messagesSubscription);
    console.log('[Session Detail] ✓ Live updates enabled');
  }

  private hasNewParts(): boolean {
    const currentPartsCount = this.messages.reduce((sum, msg) => sum + msg.parts.length, 0);
    const hasNew = currentPartsCount > this.previousMessageCount;
    this.previousMessageCount = currentPartsCount;
    return hasNew;
  }

  sendMessage(): void {
    if (!this.inputText.trim() || this.loading) return;

    const text = this.inputText.trim();
    this.lastUserMessage = text;
    this.inputText = '';
    this.loading = true;

    console.log(`[Session Detail] ⚡ Sending message to ${this.sessionId}...`);

    // Build message payload with selected model and MCP tools
    const payload: any = {
      parts: [
        {
          type: 'text',
          text: text
        }
      ]
    };

    // Include MCP tools from backend config
    if (Object.keys(this.toolsConfig).length > 0) {
      payload.tools = this.toolsConfig;
    }

    // Include agent and mode
    payload.agent = this.selectedAgent;
    payload.mode = this.selectedMode;

    // Include custom instructions if any
    if (this.customInstructions.length > 0) {
      payload.system = this.customInstructions;
    }

    // Include model if one is selected
    if (this.selectedModel) {
      payload.model = this.selectedModel;
      console.log(`[Session Detail] Using model: ${this.selectedModel.providerID}/${this.selectedModel.modelID}`);
    } else {
      console.log(`[Session Detail] No model selected, backend will use default`);
    }

    this.apiService.sendMessage(this.sessionId, payload).subscribe({
      next: (response) => {
        console.log('[Session Detail] ✓ Message sent, waiting for SSE updates...');
        // Don't reload - SSE will push updates in real-time!
        // The loading state will be cleared when message completes via SSE
      },
      error: (error) => {
        console.error('[Session Detail] ✗ Failed to send message:', error);
        this.loading = false;
        this.lastUserMessage = '';
      }
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  onModelSelected(model: { providerID: string; modelID: string }): void {
    this.selectedModel = model;
    console.log(`[Session Detail] ✓ Model selected: ${model.providerID}/${model.modelID}`);
  }

  trackByMessageId(index: number, message: MessageWithParts): string {
    return message.info.id;
  }

  private scrollToBottom(): void {
    try {
      const container = this.messagesContainer.nativeElement;
      container.scrollTop = container.scrollHeight;
    } catch (err) {
      // Ignore scroll errors
    }
  }

  /**
   * Calculate aggregate stats from all step-finish parts in messages
   */
  private calculateSessionStats(): void {
    let tokensIn = 0;
    let tokensOut = 0;
    let reasoning = 0;
    let cost = 0;

    this.messages.forEach(message => {
      message.parts.forEach(part => {
        if (part.type === 'step-finish') {
          const stepFinish = part as any;
          tokensIn += stepFinish.tokens?.input || 0;
          tokensOut += stepFinish.tokens?.output || 0;
          reasoning += stepFinish.tokens?.reasoning || 0;
          cost += stepFinish.cost || 0;
        }
      });
    });

    this.sessionStats = { tokensIn, tokensOut, reasoning, cost };
  }

  /**
   * Format cost for display
   */
  formatCost(cost: number): string {
    return `$${cost.toFixed(4)}`;
  }
}
