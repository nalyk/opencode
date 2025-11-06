import { Injectable, NgZone } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { ServerEvent } from '../models/event.model';

@Injectable({
  providedIn: 'root'
})
export class SseService {
  private eventSource: EventSource | null = null;
  private events$ = new Subject<ServerEvent>();

  constructor(private ngZone: NgZone) {}

  connect(url: string = '/api/event'): Observable<ServerEvent> {
    if (this.eventSource) {
      this.disconnect();
    }

    this.ngZone.runOutsideAngular(() => {
      this.eventSource = new EventSource(url);

      this.eventSource.onmessage = (event) => {
        this.ngZone.run(() => {
          try {
            const data = JSON.parse(event.data);
            this.events$.next(data);
          } catch (error) {
            console.error('Failed to parse SSE event:', error);
          }
        });
      };

      this.eventSource.onerror = (error) => {
        this.ngZone.run(() => {
          console.error('SSE error:', error);
          // Attempt to reconnect after a delay
          setTimeout(() => this.reconnect(url), 5000);
        });
      };
    });

    return this.events$.asObservable();
  }

  private reconnect(url: string): void {
    if (this.eventSource?.readyState === EventSource.CLOSED) {
      console.log('Attempting to reconnect SSE...');
      this.connect(url);
    }
  }

  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  getEvents(): Observable<ServerEvent> {
    return this.events$.asObservable();
  }
}
