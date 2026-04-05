import structuredClone from '@ungap/structured-clone';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  // structuredClone polyfill
  if (!('structuredClone' in globalThis)) {
    globalThis.structuredClone = structuredClone;
  }

  // TextEncoderStream / TextDecoderStream polyfills
  const { TextEncoderStream, TextDecoderStream } = require('@stardazed/streams-text-encoding');
  if (!('TextEncoderStream' in globalThis)) {
    globalThis.TextEncoderStream = TextEncoderStream;
  }
  if (!('TextDecoderStream' in globalThis)) {
    globalThis.TextDecoderStream = TextDecoderStream;
  }
}
