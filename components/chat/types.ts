import type { UIMessage } from '@ai-sdk/react';
import type { DirectChatTransport } from 'ai';

export interface PendingFile {
  id: number;
  type: 'file';
  mediaType: string;
  url: string;
  filename: string;
}

export interface ChatViewProps {
  chatId: number;
  initialModelId: string;
  chatTitle: string;
  scenario: string;
  onTitleChange: (title: string) => void;
}

export interface ChatInnerProps {
  transport: DirectChatTransport;
  initialMessages: UIMessage[];
  chatId: number;
  onTitleChange: (title: string) => void;
}
