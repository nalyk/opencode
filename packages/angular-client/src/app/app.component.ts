import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SseService } from './services/sse.service';
import { StateService } from './services/state.service';
import { Subscription, Observable } from 'rxjs';
import { HeaderComponent } from './components/header/header.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { ServerEvent } from './models/event.model';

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
  private subscription?: Subscription;

  constructor(
    private sseService: SseService,
    private stateService: StateService
  ) {
    this.sidebarOpen$ = this.stateService.sidebarOpen$;
  }

  ngOnInit(): void {
    // Connect to SSE for real-time updates
    this.subscription = this.sseService.connect().subscribe(event => {
      console.log('SSE Event:', event);
      // Handle different event types
      this.handleEvent(event);
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.sseService.disconnect();
  }

  private handleEvent(event: ServerEvent): void {
    switch (event.type) {
      case 'session.update':
        // Handle session updates
        if (event.properties?.session) {
          this.stateService.updateSession(event.properties.sessionID, event.properties.session);
        }
        break;
      case 'message.update':
        // Handle message updates
        console.log('Message updated:', event.properties);
        break;
      // Add more event handlers as needed
    }
  }
}
