import type { UIMessage } from '@ai-sdk/react';
import type { SQLiteDatabase } from 'expo-sqlite';
import { addMessage, updateChatTitle } from '@/db/queries';
import { emitChatUpdated } from '@/lib/chat-events';

interface UseChatPersistenceParams {
  db: SQLiteDatabase;
  chatId: number;
  initialMessages: UIMessage[];
  onTitleChange: (title: string) => void;
}

export function useChatPersistence({
  db,
  chatId,
  initialMessages,
  onTitleChange,
}: UseChatPersistenceParams) {
  const saveAssistantMessage = async (message: UIMessage) => {
    if (!message.parts || message.parts.length === 0) {
      return;
    }
    const parts = JSON.stringify(message.parts);
    await addMessage(db, chatId, 'assistant', parts);
    emitChatUpdated();

    const firstUserMessage = initialMessages.find((msg) => msg.role === 'user');
    if (!firstUserMessage && message.parts[0]?.type === 'text') {
      const newTitle = message.parts[0].text.slice(0, 50);
      const finalTitle =
        newTitle.length < message.parts[0].text.length ? `${newTitle}...` : newTitle;
      await updateChatTitle(db, chatId, finalTitle);
      onTitleChange(finalTitle);
    }
  };

  const saveUserMessage = async (parts: unknown[]) => {
    const userParts = JSON.stringify(parts);
    await addMessage(db, chatId, 'user', userParts);
    emitChatUpdated();
  };

  return { saveAssistantMessage, saveUserMessage };
}
