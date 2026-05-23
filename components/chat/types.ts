import type { UIMessage } from '@ai-sdk/react';
import type { DirectChatTransport } from 'ai';
import type { Scenario } from '@/lib/system-prompt';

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
  scenario: Scenario;
  onTitleChange: (title: string) => void;
}

export interface ChatInnerProps {
  transport: DirectChatTransport;
  initialMessages: UIMessage[];
  chatId: number;
  onTitleChange: (title: string) => void;
}
