export interface SessionInfo {
  id: string;
  title: string;
  agent?: string;
  parent?: string;
  time: {
    created: number;
    updated: number;
  };
  share?: {
    key: string;
    url: string;
  };
}

export interface MessagePart {
  type: 'text' | 'tool_use' | 'tool_result' | 'thinking';
  id?: string;
  text?: string;
  name?: string;
  input?: any;
  content?: any;
  tool_use_id?: string;
  is_error?: boolean;
}

export interface MessageInfo {
  id: string;
  session: string;
  role: 'user' | 'assistant';
  sender?: string;
  time: {
    created: number;
    updated: number;
  };
  parent?: string;
  reverted?: boolean;
  state?: 'pending' | 'streaming' | 'complete' | 'error';
}

export interface MessageWithParts {
  info: MessageInfo;
  parts: MessagePart[];
}

export interface TodoItem {
  content: string;
  activeForm: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface CreateSessionInput {
  title?: string;
  agent?: string;
  parent?: string;
}

export interface PromptInput {
  text: string;
  agent?: string;
}

export interface FileDiff {
  path: string;
  type: 'added' | 'modified' | 'deleted';
  diff?: string;
}
