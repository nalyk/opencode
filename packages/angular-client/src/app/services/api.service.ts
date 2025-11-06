import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SessionInfo, MessageWithParts, CreateSessionInput, PromptInput, TodoItem, FileDiff } from '../models/session.model';
import { ConfigInfo, ProvidersResponse } from '../models/config.model';
import { FileNode, FileContent, FileStatus } from '../models/file.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  // Backend serves endpoints WITHOUT /api prefix!
  private baseUrl = '';

  constructor(private http: HttpClient) {}

  // Session endpoints
  getSessions(directory?: string): Observable<SessionInfo[]> {
    const params = directory ? new HttpParams().set('directory', directory) : undefined;
    return this.http.get<SessionInfo[]>(`${this.baseUrl}/session`, { params });
  }

  getSession(id: string): Observable<SessionInfo> {
    return this.http.get<SessionInfo>(`${this.baseUrl}/session/${id}`);
  }

  createSession(input?: CreateSessionInput): Observable<SessionInfo> {
    return this.http.post<SessionInfo>(`${this.baseUrl}/session`, input || {});
  }

  deleteSession(id: string): Observable<boolean> {
    return this.http.delete<boolean>(`${this.baseUrl}/session/${id}`);
  }

  updateSession(id: string, updates: { title?: string }): Observable<SessionInfo> {
    return this.http.patch<SessionInfo>(`${this.baseUrl}/session/${id}`, updates);
  }

  forkSession(id: string, messageID: string): Observable<SessionInfo> {
    return this.http.post<SessionInfo>(`${this.baseUrl}/session/${id}/fork`, { messageID });
  }

  abortSession(id: string): Observable<boolean> {
    return this.http.post<boolean>(`${this.baseUrl}/session/${id}/abort`, {});
  }

  shareSession(id: string): Observable<SessionInfo> {
    return this.http.post<SessionInfo>(`${this.baseUrl}/session/${id}/share`, {});
  }

  unshareSession(id: string): Observable<SessionInfo> {
    return this.http.delete<SessionInfo>(`${this.baseUrl}/session/${id}/share`);
  }

  // Message endpoints
  getMessages(sessionId: string): Observable<MessageWithParts[]> {
    return this.http.get<MessageWithParts[]>(`${this.baseUrl}/session/${sessionId}/message`);
  }

  getMessage(sessionId: string, messageId: string): Observable<MessageWithParts> {
    return this.http.get<MessageWithParts>(`${this.baseUrl}/session/${sessionId}/message/${messageId}`);
  }

  sendMessage(sessionId: string, input: PromptInput): Observable<any> {
    return this.http.post(`${this.baseUrl}/session/${sessionId}/message`, input);
  }

  revertMessage(sessionId: string, messageId: string): Observable<SessionInfo> {
    return this.http.post<SessionInfo>(`${this.baseUrl}/session/${sessionId}/revert`, { messageID: messageId });
  }

  unrevertMessages(sessionId: string): Observable<SessionInfo> {
    return this.http.post<SessionInfo>(`${this.baseUrl}/session/${sessionId}/unrevert`, {});
  }

  // Todo endpoints
  getTodos(sessionId: string): Observable<TodoItem[]> {
    return this.http.get<TodoItem[]>(`${this.baseUrl}/session/${sessionId}/todo`);
  }

  // Diff endpoints
  getSessionDiff(sessionId: string, messageId?: string): Observable<FileDiff[]> {
    const params = messageId ? new HttpParams().set('messageID', messageId) : undefined;
    return this.http.get<FileDiff[]>(`${this.baseUrl}/session/${sessionId}/diff`, { params });
  }

  // Config endpoints
  getConfig(): Observable<ConfigInfo> {
    return this.http.get<ConfigInfo>(`${this.baseUrl}/config`);
  }

  updateConfig(config: ConfigInfo): Observable<ConfigInfo> {
    return this.http.patch<ConfigInfo>(`${this.baseUrl}/config`, config);
  }

  getProviders(): Observable<ProvidersResponse> {
    return this.http.get<ProvidersResponse>(`${this.baseUrl}/config/providers`);
  }

  getAgents(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/agent`);
  }

  // File endpoints
  listFiles(path: string): Observable<FileNode[]> {
    return this.http.get<FileNode[]>(`${this.baseUrl}/file`, {
      params: new HttpParams().set('path', path)
    });
  }

  readFile(path: string): Observable<FileContent> {
    return this.http.get<FileContent>(`${this.baseUrl}/file/content`, {
      params: new HttpParams().set('path', path)
    });
  }

  getFileStatus(): Observable<FileStatus[]> {
    return this.http.get<FileStatus[]>(`${this.baseUrl}/file/status`);
  }

  searchFiles(query: string, includeDirs = true): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/find/file`, {
      params: new HttpParams()
        .set('query', query)
        .set('dirs', includeDirs ? 'true' : 'false')
    });
  }

  searchText(pattern: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/find`, {
      params: new HttpParams().set('pattern', pattern)
    });
  }
}
