import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SseService } from './services/sse.service';
import { StateService } from './services/state.service';
import { Subscription, Observable } from 'rxjs';
import { HeaderComponent } from './components/header/header.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';

/**
 * v3.0 App Component - Root component with SSE integration
 *
 * Responsibilities:
 * - Initialize SSE connection for real-time updates
 * - Route SSE events to state service
 * - Manage global UI layout
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, HeaderComponent, SidebarComponent],
  template: `
    <div class="app-container">
      <app-header></app-header>
      <div class="main-container">
        <app-sidebar *ngIf="sidebarOpen$ | async"></app-sidebar>
        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-container {
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
      background: var(--bg-primary);
    }

    .main-container {
      display: flex;
      flex: 1;
      overflow: hidden;
    }

    .content {
      flex: 1;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  sidebarOpen$: Observable<boolean>;
  private subscriptions = new Subscription();

  constructor(
    private sseService: SseService,
    private stateService: StateService
  ) {
    this.sidebarOpen$ = this.stateService.sidebarOpen$;
    console.log('[App Component] v3.0 OpenCode Web Client initialized');
  }

  ngOnInit(): void {
    console.log('[App Component] Starting SSE integration...');

    // Connect to SSE - backend serves SSE at /event NOT /api/event!
    this.sseService.connect('/event');

    // Subscribe to connection state
    this.subscriptions.add(
      this.sseService.connectionState$Observable.subscribe(state => {
        console.log(`[App Component] Connection state: ${state}`);
        this.stateService.setConnectionState(state as any);
      })
    );

    // Subscribe to connection errors
    this.subscriptions.add(
      this.sseService.connectionErrors.subscribe(error => {
        console.error('[App Component] Connection error:', error);
      })
    );

    // ========== Message Part Updates (CRITICAL for streaming) ==========
    this.subscriptions.add(
      this.sseService.messageParts$.subscribe(event => {
        const { part, delta } = event.properties;
        this.stateService.updateMessagePart(
          part.sessionID,
          part.messageID,
          part,
          delta
        );
      })
    );

    // ========== Message Updates ==========
    this.subscriptions.add(
      this.sseService.messageUpdates$.subscribe(event => {
        const { info } = event.properties;
        this.stateService.updateMessage(info.sessionID, info.id, info);
      })
    );

    // ========== Session Updates ==========
    this.subscriptions.add(
      this.sseService.sessionUpdates$.subscribe(event => {
        const { info } = event.properties;
        this.stateService.updateSession(info.id, info);
      })
    );

    // ========== Todo Updates ==========
    this.subscriptions.add(
      this.sseService.todoUpdates$.subscribe(event => {
        const { sessionID, todos } = event.properties;
        this.stateService.setTodos(sessionID, todos);
      })
    );

    // ========== Permission Requests ==========
    this.subscriptions.add(
      this.sseService.permissions$.subscribe(event => {
        const permission = event.properties;
        this.stateService.addPermission(permission.sessionID, permission);
      })
    );

    // ========== Session Errors ==========
    this.subscriptions.add(
      this.sseService.sessionErrors$.subscribe(event => {
        const { sessionID, error } = event.properties;
        console.error(`[App Component] Session error for ${sessionID}:`, error);
        // Could show a toast notification here
      })
    );

    console.log('[App Component] ✓ SSE integration complete');
  }

  ngOnDestroy(): void {
    console.log('[App Component] Cleaning up...');
    this.subscriptions.unsubscribe();
    this.sseService.disconnect();
  }
}
