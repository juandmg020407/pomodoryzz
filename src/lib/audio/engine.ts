/**
 * Motor de audio.
 *
 * Todo el sonido se sintetiza en el navegador con la Web Audio API. No hay
 * archivos que descargar, con tres consecuencias: la app no pide un solo byte
 * de audio por la red (`connect-src 'self'` sigue intacto), no hay que
 * resolver la licencia de ninguna pista, y el aviso suena instantáneamente
 * incluso sin conexión.
 */

let context: AudioContext | null = null;

/**
 * El contexto se crea perezosamente y solo tras un gesto del usuario: los
 * navegadores bloquean el audio iniciado sin interacción.
 */
function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;

  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (Ctor === undefined) return null;
    context = new Ctor();
  }

  if (context.state === "suspended") void context.resume();
  return context;
}

/** Prepara el aviso durante un gesto real para que pueda sonar al vencer. */
export function unlockAudio(): void {
  getContext();
}

/**
 * Campana de cuenco (rin) para el final de cada fase.
 *
 * Una campana no es un tono puro: sus parciales son inarmónicos, y esa es
 * justamente la razón de que se perciba como metal y no como un pitido. Las
 * proporciones utilizadas son las clásicas de un cuenco sonoro.
 */
export function playBell(volume: number, mode: "focus" | "break" = "focus"): void {
  const ctx = getContext();
  if (ctx === null) return;

  const now = ctx.currentTime;
  // El final de un descanso llama con un tono más alto y brillante; el de la
  // concentración, más grave y sereno.
  const fundamental = mode === "focus" ? 523.25 : 659.25;
  const partials = [1, 2.76, 5.4, 8.93];
  const gains = [1, 0.42, 0.22, 0.11];

  const master = ctx.createGain();
  master.gain.value = Math.min(1, Math.max(0, volume)) * 0.5;
  master.connect(ctx.destination);

  partials.forEach((ratio, index) => {
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = fundamental * ratio;

    // Los parciales agudos se apagan antes, como en una campana real.
    const decay = 3.4 / (1 + index * 0.85);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(gains[index] ?? 0.1, now + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(now);
    oscillator.stop(now + decay + 0.1);
  });
}

/* ========================================================================== */

export type AmbienceId = "rain" | "wind" | "river" | "night";

export const AMBIENCES: ReadonlyArray<{
  id: AmbienceId;
  label: { es: string; en: string };
}> = [
  { id: "rain", label: { es: "Lluvia", en: "Rain" } },
  { id: "wind", label: { es: "Viento", en: "Wind" } },
  { id: "river", label: { es: "Río", en: "River" } },
  { id: "night", label: { es: "Noche", en: "Night" } },
];

export function isAmbienceId(value: string): value is AmbienceId {
  return AMBIENCES.some((ambience) => ambience.id === value);
}

/**
 * Genera un búfer de ruido de dos segundos que después se reproduce en bucle.
 *
 * Se usa ruido marrón (integración del blanco) en lugar de blanco puro: su
 * energía se concentra en los graves, que es lo que hace que suene a lluvia o a
 * agua en vez de a estática de televisor.
 */
function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let last = 0;
  for (let index = 0; index < length; index += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[index] = last * 3.5;
  }
  return buffer;
}

interface AmbienceNodes {
  source: AudioBufferSourceNode;
  gain: GainNode;
  lfo?: OscillatorNode;
}

let ambience: AmbienceNodes | null = null;

/** Perfil de filtrado y movimiento de cada ambiente. */
const PROFILES: Record<
  AmbienceId,
  { cutoff: number; q: number; lfoRate: number; lfoDepth: number; gain: number }
> = {
  // Lluvia: banda ancha con un temblor rápido, como gotas sobre una superficie.
  rain: { cutoff: 3200, q: 0.6, lfoRate: 0.35, lfoDepth: 420, gain: 0.9 },
  // Viento: filtrado muy bajo con oscilación lenta, en rachas.
  wind: { cutoff: 620, q: 3.2, lfoRate: 0.08, lfoDepth: 300, gain: 1.1 },
  // Río: caudal continuo, medio-agudo y estable.
  river: { cutoff: 1800, q: 1.1, lfoRate: 0.16, lfoDepth: 160, gain: 0.95 },
  // Noche: casi solo graves, un fondo apenas presente.
  night: { cutoff: 340, q: 0.8, lfoRate: 0.05, lfoDepth: 60, gain: 1.3 },
};

export function startAmbience(id: AmbienceId, volume: number): void {
  const ctx = getContext();
  if (ctx === null) return;

  stopAmbience();

  const profile = PROFILES[id];
  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx);
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = profile.cutoff;
  filter.Q.value = profile.q;

  // El oscilador de baja frecuencia mueve el corte del filtro: sin ese
  // movimiento el bucle se delata al segundo pase.
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = profile.lfoRate;
  lfoGain.gain.value = profile.lfoDepth;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  const gain = ctx.createGain();
  gain.gain.value = 0;

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  source.start();
  lfo.start();

  // Entrada progresiva: un ambiente que aparece de golpe sobresalta.
  gain.gain.linearRampToValueAtTime(
    clampVolume(volume) * profile.gain,
    ctx.currentTime + 1.2,
  );

  ambience = { source, gain, lfo };
}

export function setAmbienceVolume(id: AmbienceId, volume: number): void {
  const ctx = getContext();
  if (ctx === null || ambience === null) return;

  ambience.gain.gain.linearRampToValueAtTime(
    clampVolume(volume) * PROFILES[id].gain,
    ctx.currentTime + 0.15,
  );
}

export function stopAmbience(): void {
  if (ambience === null) return;

  const { source, gain, lfo } = ambience;
  const ctx = context;

  try {
    if (ctx !== null) {
      // Salida suave antes de cortar, para que no haya un chasquido.
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.35);
      source.stop(ctx.currentTime + 0.4);
      lfo?.stop(ctx.currentTime + 0.4);
    } else {
      source.stop();
      lfo?.stop();
    }
  } catch {
    /* el nodo ya estaba detenido */
  }

  ambience = null;
}

function clampVolume(volume: number): number {
  return Math.min(1, Math.max(0, volume));
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
