interface ChatUpdatedEvent {
  chatId?: string;
}

type Listener<T> = (event: T) => void;

const listeners = new Set<Listener<ChatUpdatedEvent>>();

export function onChatUpdated(listener: Listener<ChatUpdatedEvent>): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitChatUpdated(event: ChatUpdatedEvent = {}): void {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch (error) {
      console.error('[chat-events] Listener error:', error);
    }
  }
}
