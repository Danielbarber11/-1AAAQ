
export interface Email {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  snippet: string;
  body: string;
  date: string;
  isRead: boolean;
  isStarred: boolean;
  folder: 'inbox' | 'sent' | 'drafts' | 'spam' | 'trash';
  avatarColor?: string;
}

export interface PresentationSlide {
  title: string;
  content: string;
  bgColor?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  imageUrl?: string;
  websiteCode?: string;
  presentation?: PresentationSlide[];
  toolUsed?: 'gmail' | 'drive' | 'calendar' | 'docs' | 'sheets' | 'slides' | 'youtube' | 'maps' | 'photos';
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  date: string;
}

export interface ConnectedTools {
  gmail: boolean;
  drive: boolean;
  calendar: boolean;
  docs: boolean;
  sheets: boolean;
  slides: boolean;
  youtube: boolean;
  maps: boolean;
  photos: boolean;
}

export interface User {
  email: string;
  name: string;
  isGoogleUser?: boolean;
  connectedTools?: ConnectedTools;
}

export type ViewState = 'landing' | 'auth' | 'app';

export type AuthMode = 'signin' | 'signup';

export enum FolderType {
  Inbox = 'inbox',
  Starred = 'starred',
  Snoozed = 'snoozed',
  Sent = 'sent',
  Drafts = 'drafts',
}

export interface AppConfig {
  version: number;
  lastUpdated: string;
  updatedBy: string;
  homeTitle: string;
  homeSubtitle: string;
  systemAnnouncement: string; // Empty string means no announcement
  prompts: string[];
}
