import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import * as Speech from 'expo-speech';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

const AUDIO_DB_NAME = 'sumi_audio.db';
const AUDIO_DB_MARKER = 'sumi_audio_v1.ready';

let activeRunId = 0;
let activeDone: (() => void) | null = null;
let activeSub: { remove: () => void } | null = null;
let activeTimeout: ReturnType<typeof setTimeout> | null = null;

let player: AudioPlayer | null = null;
let audioModePromise: Promise<void> | null = null;
let audioDbPromise: Promise<SQLite.SQLiteDatabase | null> | null = null;
let fallbackVoicePromise: Promise<string | undefined> | null = null;
let cacheSlot = 0;

function katakanaToHiragana(text: string): string {
  return [...text]
    .map((ch) => {
      const code = ch.codePointAt(0);
      if (code !== undefined && code >= 0x30a1 && code <= 0x30f6) {
        return String.fromCodePoint(code - 0x60);
      }
      return ch;
    })
    .join('');
}

function buildLookupKeys(text: string): string[] {
  const candidates = new Set<string>();
  const trimmed = text.trim();
  if (!trimmed) return [];
  candidates.add(trimmed);

  const hira = katakanaToHiragana(trimmed);
  if (hira !== trimmed) candidates.add(hira);

  const stripped = trimmed.replace(/[「」『』（）()\s]+/g, '');
  if (stripped && stripped !== trimmed) {
    candidates.add(stripped);
    const strippedHira = katakanaToHiragana(stripped);
    if (strippedHira !== stripped) candidates.add(strippedHira);
  }

  return [...candidates];
}

async function ensureAudioMode(): Promise<void> {
  if (!audioModePromise) {
    audioModePromise = setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
    }).catch(() => {
      audioModePromise = null;
    });
  }
  await audioModePromise;
}

function getPlayer(): AudioPlayer {
  if (!player) {
    player = createAudioPlayer(null, { updateInterval: 80 });
  }
  return player;
}

async function getAudioDb(): Promise<SQLite.SQLiteDatabase | null> {
  if (Platform.OS === 'web') return null;

  if (!audioDbPromise) {
    audioDbPromise = (async () => {
      try {
        const marker = new File(Paths.document, AUDIO_DB_MARKER);
        if (!marker.exists) {
          await SQLite.importDatabaseFromAssetAsync(AUDIO_DB_NAME, {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            assetId: require('@/assets/sumi_audio.db') as number,
            forceOverwrite: true,
          });
          marker.writeSync('ok');
        }
        return await SQLite.openDatabaseAsync(AUDIO_DB_NAME);
      } catch {
        audioDbPromise = null;
        return null;
      }
    })();
  }

  return audioDbPromise;
}

/**
 * Pre-warms the bundled NanamiNeural SQLite audio database in the background
 * so the first spoken item plays without copy latency.
 */
export function warmupAudioDb(): void {
  if (Platform.OS !== 'web') {
    void getAudioDb();
  }
}

async function lookupClipBytes(text: string): Promise<Uint8Array | null> {
  const db = await getAudioDb();
  if (!db) return null;

  const keys = buildLookupKeys(text);
  for (const key of keys) {
    const row = await db.getFirstAsync<{ mp3: Uint8Array }>(
      'SELECT mp3 FROM audio_clips WHERE text = ?',
      key
    );
    if (row?.mp3 && row.mp3.length > 0) {
      return row.mp3;
    }
  }
  return null;
}

async function getBestFallbackVoice(): Promise<string | undefined> {
  if (!fallbackVoicePromise) {
    fallbackVoicePromise = (async () => {
      try {
        const voices = await Speech.getAvailableVoicesAsync();
        const japanese = voices.filter((v) => v.language.toLowerCase().startsWith('ja'));
        if (japanese.length === 0) return undefined;

        const score = (v: Speech.Voice): number => {
          let s = 0;
          const label = `${v.name} ${v.identifier}`.toLowerCase();
          if (v.quality === Speech.VoiceQuality.Enhanced) s += 100;
          if (/natural|neural|nanami|kyoko|o-ren|google|network|enhanced|jab|jac/.test(label)) {
            s += 50;
          }
          if (v.language.toLowerCase().replace('_', '-') === 'ja-jp') s += 10;
          return s;
        };

        japanese.sort((a, b) => score(b) - score(a));
        return japanese[0]?.identifier;
      } catch {
        return undefined;
      }
    })();
  }
  return fallbackVoicePromise;
}

function clearActiveAudioState(invokeDone: boolean): void {
  if (activeTimeout) {
    clearTimeout(activeTimeout);
    activeTimeout = null;
  }
  if (activeSub) {
    activeSub.remove();
    activeSub = null;
  }
  try {
    player?.pause();
  } catch {
    // Ignore pause errors when player is idle
  }
  if (invokeDone && activeDone) {
    const cb = activeDone;
    activeDone = null;
    cb();
  } else {
    activeDone = null;
  }
}

async function speakWithFallback(
  cleaned: string,
  rate: 0.75 | 1.0,
  runId: number,
  finishOnce: () => void
): Promise<void> {
  const voice = await getBestFallbackVoice();
  if (runId !== activeRunId) return;

  Speech.speak(cleaned, {
    language: 'ja-JP',
    voice,
    rate: rate === 0.75 ? 0.75 : 0.9,
    pitch: 1.0,
    onDone: finishOnce,
    onStopped: finishOnce,
    onError: finishOnce,
  });
}

async function playBundledOrFallback(
  cleaned: string,
  rate: 0.75 | 1.0,
  runId: number,
  finishOnce: () => void
): Promise<void> {
  try {
    const mp3Bytes = await lookupClipBytes(cleaned);
    if (runId !== activeRunId) return;

    if (mp3Bytes) {
      await ensureAudioMode();
      if (runId !== activeRunId) return;

      const slot = cacheSlot;
      cacheSlot = 1 - cacheSlot;
      const clipFile = new File(Paths.cache, `sumi_tts_${slot}.mp3`);
      clipFile.writeSync(mp3Bytes);

      const audioPlayer = getPlayer();
      audioPlayer.pause();
      audioPlayer.replace({ uri: clipFile.uri });
      audioPlayer.setPlaybackRate(rate === 0.75 ? 0.75 : 0.95, 'high');

      activeSub = audioPlayer.addListener('playbackStatusUpdate', (status) => {
        if (runId !== activeRunId) return;
        if (status.didJustFinish || status.error) {
          if (activeTimeout) {
            clearTimeout(activeTimeout);
            activeTimeout = null;
          }
          activeSub?.remove();
          activeSub = null;
          if (status.error) {
            void speakWithFallback(cleaned, rate, runId, finishOnce);
          } else {
            finishOnce();
          }
        }
      });

      activeTimeout = setTimeout(() => {
        if (runId !== activeRunId) return;
        activeSub?.remove();
        activeSub = null;
        activeTimeout = null;
        finishOnce();
      }, 25000);

      audioPlayer.play();
      return;
    }
  } catch {
    if (activeTimeout) {
      clearTimeout(activeTimeout);
      activeTimeout = null;
    }
    activeSub?.remove();
    activeSub = null;
  }

  if (runId !== activeRunId) return;
  await speakWithFallback(cleaned, rate, runId, finishOnce);
}

/**
 * Stops any currently playing bundled audio clip or fallback speech utterance.
 */
export async function stopSpeaking(): Promise<void> {
  activeRunId += 1;
  clearActiveAudioState(false);
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors if no active utterance
  }
}

/**
 * Speaks a Japanese text string using the bundled natural NanamiNeural clip when
 * available, falling back to the best available device Japanese voice.
 */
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

  const runId = ++activeRunId;
  clearActiveAudioState(true);
  try {
    void Speech.stop();
  } catch {
    // Ignore stop errors if no active utterance
  }

  let finished = false;
  const finishOnce = () => {
    if (finished) return;
    finished = true;
    if (activeDone === finishOnce) {
      activeDone = null;
    }
    onDone?.();
  };
  activeDone = finishOnce;

  void playBundledOrFallback(cleaned, rate, runId, finishOnce);
}

/**
 * Plays a sequence of Japanese utterances cleanly in order, reporting each active item ID.
 */
export function speakSequence(
  items: { id: string; text: string }[],
  rate: 0.75 | 1.0,
  onIndexChange: (id: string | null) => void
): () => void {
  let cancelled = false;
  let idx = 0;

  const playNext = () => {
    if (cancelled) return;
    if (idx >= items.length) {
      onIndexChange(null);
      return;
    }
    const item = items[idx++];
    onIndexChange(item.id);
    speakJapanese(item.text, rate, () => {
      if (!cancelled) {
        playNext();
      }
    });
  };

  playNext();

  return () => {
    cancelled = true;
    void stopSpeaking();
    onIndexChange(null);
  };
}
