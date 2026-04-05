type Listener = () => void;

const listeners = new Set<Listener>();

export function onChatUpdated(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitChatUpdated(): void {
  for (const listener of listeners) {
    listener();
  }
}
