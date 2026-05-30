import { useCallback, useRef } from 'react';

const SENTENCE_END_RE = /[.!?。！？]+/g;
const SENTENCE_FULL_RE = /[^.!?。！？]+[.!?。！？]+/g;

interface UseStreamingSentencesOptions {
  onSentence: (sentence: string) => void;
}

export function useStreamingSentences({ onSentence }: UseStreamingSentencesOptions) {
  const processedLengthRef = useRef(0);
  const onSentenceRef = useRef(onSentence);
  onSentenceRef.current = onSentence;

  const feed = useCallback((fullText: string) => {
    const unprocessed = fullText.slice(processedLengthRef.current);
    if (!unprocessed) return;

    let lastBoundary = -1;
    let match: RegExpExecArray | null;
    while ((match = SENTENCE_END_RE.exec(unprocessed)) !== null) {
      lastBoundary = match.index + match[0].length;
    }

    if (lastBoundary <= 0) return;

    const newSentences = unprocessed.slice(0, lastBoundary);
    processedLengthRef.current += lastBoundary;

    for (const match of newSentences.matchAll(SENTENCE_FULL_RE)) {
      const trimmed = match[0].trim();
      if (trimmed) {
        onSentenceRef.current(trimmed);
      }
    }
  }, []);

  const feedFinal = useCallback((fullText: string) => {
    const remaining = fullText.slice(processedLengthRef.current).trim();
    if (remaining) {
      processedLengthRef.current = fullText.length;
      onSentenceRef.current(remaining);
    }
  }, []);

  const reset = useCallback(() => {
    processedLengthRef.current = 0;
  }, []);

  return { feed, feedFinal, reset };
}
