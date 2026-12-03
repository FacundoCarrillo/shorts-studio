import React, { useMemo } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import timeline from '../data/timeline.json';

const FONT_FAMILY = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const MAX_BLOCK_CHARS = 12;

const MONEY_WORDS = new Set([
  'US$', 'DÓLARES', 'DOLARES', 'DÓLAR', 'DOLAR', 'PLATA', 'DINERO',
  'BILLETES', 'BILLETE', 'EFECTIVO', 'MILLÓN', 'MILLON', 'MILLONES',
  'CIEN', 'CINCUENTA', 'MIL', 'COBRAR', 'PREMIO', 'PAGO', 'REGALADA',
  'CERO', 'ORO', 'FORTUNA', 'VALIJA',
]);

const HIGHLIGHT_WORDS = new Set([
  'CONTRATO', 'TRATO', 'TRAMPA', 'PROHIBIDO', 'PERDIÓ', 'PERDIO',
  'PERDÉS', 'PERDES', 'ANULADO', 'PUERTA', 'LLAVE', 'PICAPORTE',
  'ABRIR', 'ABRIÓ', 'ABRIO', 'ABRÍ', 'ABRI', 'GOLPEARON', 'POLICÍA',
  'POLICIA', 'VIVO', 'DIEZ', 'SEGUNDOS', 'DOS', 'TODO', 'NADA',
  'FURIA', 'OJERAS', 'FINAL', 'FINALES', 'QUINCE', 'NUNCA', 'SECRETO',
  'REGLA', 'REGLAS', 'TELÉFONO', 'TELEFONO', 'ROJO', 'SILENCIO',
  'ESCONDERSE', 'APAGAR', 'OPCIÓN', 'OPCION', 'COMENTÁ', 'COMENTA',
  'MONITORES', 'PASILLO', 'OSCURO', 'PASOS', 'ALGUIEN', 'NOCTURNO',
  'GANADORA', 'MAÑANA', 'JAMÁS', 'JAMAS', 'HABLAR', 'SONAR', 'TRES',
  'A', 'B',
  'CEREBRO', 'CORAZÓN', 'CORAZON', 'CUERPO', 'TIERRA', 'GRAVEDAD',
  'ALUCINACIONES', 'PARANOIA', 'EXTREMA', 'MUERTE', 'MORTAL', 'CRÍTICO',
  'CRITICO', 'HORAS', 'DÍAS', 'DIAS', 'DÍA', 'DIA', 'ONCE', 'CINCO',
  'AGUANTARÍAS', 'AGUANTARIAS', 'SOL', 'LUNA', 'VENUS', 'OXÍGENO',
  'INSECTOS', 'OCÉANOS', 'PRESIÓN', 'INFARTO', 'COLAPSA', 'SECUELAS',
]);

function getWordColor(rawWord) {
  const upper = String(rawWord || '').toUpperCase();
  const stripped = upper.replace(/[¡!¿?.,;:"'()]/g, '');
  if (/\d/.test(stripped) || upper.includes('$') || MONEY_WORDS.has(stripped)) {
    return '#4ADE80'; // Bright money green
  }
  if (HIGHLIGHT_WORDS.has(stripped)) {
    return '#FACC15'; // Punchy viral yellow
  }
  return '#FFFFFF';
}

/**
 * Groups wordTimestamps into dynamic 1-or-2-word blocks (max 12 chars),
 * never merging across scene/speaker cuts or sentence-ending punctuation.
 */
function buildSubtitleBlocks(words) {
  const blocks = [];
  let i = 0;
  while (i < words.length) {
    const w1 = words[i];
    const w2 = words[i + 1];
    const t1 = String(w1.word || '').trim();
    const endsSentence = /[.!?…:]$/.test(t1);

    if (
      w2 &&
      !endsSentence &&
      w1.sceneId === w2.sceneId &&
      w1.speaker === w2.speaker
    ) {
      const t2 = String(w2.word || '').trim();
      const combined = `${t1} ${t2}`;
      if (combined.length <= MAX_BLOCK_CHARS) {
        blocks.push({
          key: `${w1.index}-${w2.index}`,
          tokens: [t1.toUpperCase(), t2.toUpperCase()],
          startFrame: w1.startFrame,
          endFrame: w2.endFrame,
          totalChars: combined.length,
        });
        i += 2;
        continue;
      }
    }

    blocks.push({
      key: `${w1.index}`,
      tokens: [t1.toUpperCase()],
      startFrame: w1.startFrame,
      endFrame: w1.endFrame,
      totalChars: t1.length,
    });
    i += 1;
  }

  // Ensure non-overlapping frame ranges
  for (let k = 0; k < blocks.length - 1; k++) {
    if (blocks[k].endFrame > blocks[k + 1].startFrame) {
      blocks[k].endFrame = blocks[k + 1].startFrame;
    }
  }
  return blocks;
}

/**
 * Renders dynamic 1-to-2 word subtitle blocks (max 12 chars) centered in the lower third,
 * extra-bold white with 4px outer black outline, crisp drop shadow, spring pop-in,
 * and green/yellow emphasis on money figures and key words.
 */
export const OneWordSubtitles = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const blocks = useMemo(() => buildSubtitleBlocks(timeline.wordTimestamps || []), []);
  const active = blocks.find((b) => frame >= b.startFrame && frame < b.endFrame);
  if (!active) return null;

  const localFrame = Math.max(0, frame - active.startFrame);
  const pop = spring({
    fps,
    frame: localFrame,
    config: {
      damping: 14,
      stiffness: 320,
      mass: 0.55,
    },
  });

  const scale = interpolate(pop, [0, 1], [0.78, 1.0]);
  const fontSize = active.totalChars > 10 ? 78 : active.totalChars > 8 ? 84 : 92;
  const choiceStart = timeline.choice && typeof timeline.choice.startFrame === 'number' ? timeline.choice.startFrame : null;
  const inChoicePhase = choiceStart !== null && frame >= choiceStart;

  return (
    <div
      style={{
        position: 'absolute',
        left: 44,
        right: 168,
        bottom: inChoicePhase ? 640 : 308,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 80,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          gap: 20,
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${scale})`,
          whiteSpace: 'nowrap',
        }}
      >
        {active.tokens.map((token, idx) => (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              fontFamily: FONT_FAMILY,
              fontWeight: 900,
              fontSize,
              lineHeight: 1.05,
              letterSpacing: 1.2,
              textAlign: 'center',
              color: getWordColor(token),
              WebkitTextStroke: '8px #000000',
              paintOrder: 'stroke fill',
              textShadow: '0 6px 0 #000000, 0 12px 24px rgba(0, 0, 0, 0.58)',
            }}
          >
            {token}
          </span>
        ))}
      </div>
    </div>
  );
};
