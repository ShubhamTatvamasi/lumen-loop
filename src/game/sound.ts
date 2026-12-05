export type SoundName = 'select' | 'connect' | 'remove' | 'error' | 'win';

let context: AudioContext | null = null;

function tone(
  audio: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  volume = 0.035,
) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export function playSound(name: SoundName, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    const now = context.currentTime;
    if (name === 'select') tone(context, 330, now, 0.08, 0.018);
    if (name === 'connect') {
      tone(context, 420, now, 0.1);
      tone(context, 630, now + 0.055, 0.13);
    }
    if (name === 'remove') tone(context, 240, now, 0.1, 0.025);
    if (name === 'error') tone(context, 150, now, 0.12, 0.02);
    if (name === 'win') {
      [392, 523.25, 659.25, 783.99].forEach((frequency, index) =>
        tone(context!, frequency, now + index * 0.09, 0.34, 0.04),
      );
    }
  } catch {
    // Audio is an enhancement; unsupported browsers stay silent.
  }
}
