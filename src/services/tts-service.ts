import * as Speech from 'expo-speech';

export async function stopSpeaking(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors if no active utterance
  }
}

export function speakJapanese(
  text: string,
  rate: 0.75 | 1.0 = 1.0,
  onDone?: () => void
): void {
  const cleaned = text.trim();
  if (!cleaned) {
    onDone?.();
    return;
  }
  Speech.stop();
  Speech.speak(cleaned, {
    language: 'ja-JP',
    rate,
    pitch: 1.0,
    onDone,
    onStopped: onDone,
    onError: onDone,
  });
}

export function speakSequence(
  items: { id: string; text: string }[],
  rate: 0.75 | 1.0,
  onIndexChange: (id: string | null) => void
): () => void {
  let cancelled = false;

  const playAt = (index: number) => {
    if (cancelled || index >= items.length) {
      onIndexChange(null);
      return;
    }
    const current = items[index];
    onIndexChange(current.id);
    Speech.speak(current.text, {
      language: 'ja-JP',
      rate,
      pitch: 1.0,
      onDone: () => {
        if (!cancelled) {
          playAt(index + 1);
        }
      },
      onError: () => {
        if (!cancelled) {
          playAt(index + 1);
        }
      },
    });
  };

  Speech.stop();
  playAt(0);

  return () => {
    cancelled = true;
    Speech.stop();
    onIndexChange(null);
  };
}
