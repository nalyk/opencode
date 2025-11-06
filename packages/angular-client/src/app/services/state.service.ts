import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SessionInfo } from '../models/session.model';

@Injectable({
  providedIn: 'root'
})
export class StateService {
  private currentSessionSubject = new BehaviorSubject<SessionInfo | null>(null);
  private sessionsSubject = new BehaviorSubject<SessionInfo[]>([]);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private sidebarOpenSubject = new BehaviorSubject<boolean>(true);

  currentSession$ = this.currentSessionSubject.asObservable();
  sessions$ = this.sessionsSubject.asObservable();
  loading$ = this.loadingSubject.asObservable();
  sidebarOpen$ = this.sidebarOpenSubject.asObservable();

  setCurrentSession(session: SessionInfo | null): void {
    this.currentSessionSubject.next(session);
  }

  getCurrentSession(): SessionInfo | null {
    return this.currentSessionSubject.value;
  }

  setSessions(sessions: SessionInfo[]): void {
    this.sessionsSubject.next(sessions);
  }

  getSessions(): SessionInfo[] {
    return this.sessionsSubject.value;
  }

  addSession(session: SessionInfo): void {
    const sessions = [...this.sessionsSubject.value, session];
    this.sessionsSubject.next(sessions);
  }

  updateSession(id: string, updates: Partial<SessionInfo>): void {
    const sessions = this.sessionsSubject.value.map(s =>
      s.id === id ? { ...s, ...updates } : s
    );
    this.sessionsSubject.next(sessions);

    const current = this.currentSessionSubject.value;
    if (current?.id === id) {
      this.currentSessionSubject.next({ ...current, ...updates });
    }
  }

  removeSession(id: string): void {
    const sessions = this.sessionsSubject.value.filter(s => s.id !== id);
    this.sessionsSubject.next(sessions);

    if (this.currentSessionSubject.value?.id === id) {
      this.currentSessionSubject.next(null);
    }
  }

  setLoading(loading: boolean): void {
    this.loadingSubject.next(loading);
  }

  toggleSidebar(): void {
    this.sidebarOpenSubject.next(!this.sidebarOpenSubject.value);
  }

  setSidebarOpen(open: boolean): void {
    this.sidebarOpenSubject.next(open);
  }
}
