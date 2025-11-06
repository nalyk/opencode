export interface ServerEvent {
  type: string;
  properties: any;
}

export interface SessionUpdateEvent {
  sessionID: string;
  session: any;
}

export interface MessageUpdateEvent {
  sessionID: string;
  messageID: string;
  message: any;
}

export interface PartUpdateEvent {
  sessionID: string;
  messageID: string;
  partID: string;
  part: any;
}
