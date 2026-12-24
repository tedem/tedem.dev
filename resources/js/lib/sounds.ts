import { readPreference, writePreference } from '@/lib/preference-storage';
import { useSyncExternalStore } from 'react';

/**
 * Small mechanical sounds for the site's controls, made on the fly with Web Audio (no
 * files). Off until the visitor turns them on in the footer; the choice is remembered as a
 * preference (lib/preference-storage.ts: between visits only with consent). Every call is a
 * no-op while they're off, so callers need not check.
 */

const CHANGE_EVENT = 'tedem:sounds';

export type Sound = 'click' | 'tick' | 'pop' | 'thud';

/** Overall loudness, applied to every sound; they should stay in the background. */
const VOLUME = 0.35;

let audio: AudioContext | null = null;

function isEnabled() {
  return readPreference('sounds') === 'on';
}

export function setSoundsEnabled(enabled: boolean) {
  writePreference('sounds', enabled ? 'on' : null);
  window.dispatchEvent(new Event(CHANGE_EVENT));
  if (enabled) playSound('click', true);
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Whether sounds are on; false while prerendering. */
export function useSoundsEnabled() {
  return useSyncExternalStore(subscribe, isEnabled, () => false);
}

/** A short burst of filtered noise: the body of a click. */
function noise(context: AudioContext, at: number, length: number, frequency: number, volume: number) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;

  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 1.2;
  const gain = context.createGain();
  gain.gain.value = volume * VOLUME;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(at);
}

/** A short tone that glides from one pitch to another. */
function tone(context: AudioContext, at: number, from: number, to: number, length: number, volume: number) {
  const oscillator = context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume * VOLUME, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + length + 0.02);
}

/**
 * Plays one of the sounds, if they're on: `click` for switches and tabs, `tick` for a
 * key press, `pop` when something is copied, `thud` when the logo hits an edge.
 */
export function playSound(sound: Sound, force = false) {
  if (typeof window === 'undefined' || (!force && !isEnabled())) return;

  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    const now = audio.currentTime;

    switch (sound) {
      case 'click':
        noise(audio, now, 0.025, 3200, 0.35);
        noise(audio, now + 0.045, 0.02, 2400, 0.2);
        break;
      case 'tick':
        noise(audio, now, 0.012, 5200 + Math.random() * 900, 0.18);
        break;
      case 'pop':
        tone(audio, now, 880, 1320, 0.09, 0.12);
        break;
      case 'thud':
        tone(audio, now, 160, 60, 0.12, 0.3);
        noise(audio, now, 0.03, 900, 0.25);
        break;
    }
  } catch {
    // No Web Audio: Stay quiet.
  }
}
