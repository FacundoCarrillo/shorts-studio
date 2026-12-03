import React from 'react';
import { interpolate, spring, useVideoConfig } from 'remotion';

// Props visuales del nicho "Dilemas con plata y contratos imposibles".
// - MoneyStageProps: objetos DENTRO del escenario (se mueven con la cámara).
// - MoneyHud: overlays en pantalla (cifra, día, cuenta regresiva, celular con notificaciones bancarias).

const INK = '#0D0F14';
const STROKE = 4.2;
const FONT = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const GREEN = '#52B788';
const GREEN_DARK = '#2D6A4F';
const RED = '#E63946';

const formatUsd = (n) => `US$ ${Math.round(n).toLocaleString('es-AR')}`;

// ==================== PIEZAS BASE ====================
const Bill = ({ x = 0, y = 0, rot = 0, scale = 1 }) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}>
    <rect x="-46" y="-22" width="92" height="44" rx="5" fill={GREEN} stroke={INK} strokeWidth={STROKE} />
    <rect x="-36" y="-13" width="72" height="26" rx="3" fill="none" stroke={GREEN_DARK} strokeWidth="2.5" />
    <circle cx="0" cy="0" r="10" fill="#95D5B2" stroke={GREEN_DARK} strokeWidth="2.5" />
    <text x="0" y="5" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="14" fill={GREEN_DARK}>$</text>
  </g>
);

const CashStack = ({ x, y, layers = 5 }) => (
  <g transform={`translate(${x}, ${y})`}>
    <ellipse cx="0" cy="12" rx="70" ry="14" fill="rgba(8,12,22,0.32)" />
    {Array.from({ length: layers }).map((_, i) => (
      <g key={i} transform={`translate(0, ${-i * 13})`}>
        <rect x="-58" y="-14" width="116" height="26" rx="4" fill={i % 2 === 0 ? GREEN : '#40916C'} stroke={INK} strokeWidth={STROKE} />
      </g>
    ))}
    {/* Faja de papel */}
    <rect x="-14" y={-14 - (layers - 1) * 13} width="28" height={26 + (layers - 1) * 13} fill="#FFE169" stroke={INK} strokeWidth="3" />
    <text x="0" y={-2 - (layers - 1) * 13} textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="16" fill={GREEN_DARK}>$</text>
  </g>
);

const ContractPaper = ({ x, y, rot = -6, scale = 1, w = 270, h = 340, stampText = 'FIRMADO', voidStamp = false, stampProgress = 1 }) => {
  const stampScale = interpolate(stampProgress, [0, 1], [2.2, 1]);
  const stampOpacity = interpolate(stampProgress, [0, 0.3, 1], [0, 1, 1]);
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}>
      <rect x="8" y="10" width={w} height={h} rx="6" fill="rgba(8,12,22,0.28)" />
      <rect x="0" y="0" width={w} height={h} rx="6" fill="#FFFBEA" stroke={INK} strokeWidth={STROKE} />
      <text x={w / 2} y="44" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="30" fill={INK}>CONTRATO</text>
      {[80, 108, 136, 164, 192].map((ly, i) => (
        <line key={ly} x1="24" y1={ly} x2={w - 24 - (i % 2) * 40} y2={ly} stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
      ))}
      {/* Letra chica */}
      {[218, 230, 242].map((ly) => (
        <line key={ly} x1="24" y1={ly} x2={w - 24} y2={ly} stroke="#CBD5E1" strokeWidth="3" />
      ))}
      {/* Firma */}
      <path d={`M24,${h - 50} q20,-28 40,0 t40,0 t40,-6`} fill="none" stroke="#1D3557" strokeWidth="4" strokeLinecap="round" />
      {/* Sello rojo */}
      <g
        transform={`translate(${w - 70}, ${h - 70}) scale(${stampScale}) rotate(-14)`}
        opacity={stampOpacity}
      >
        <circle cx="0" cy="0" r="46" fill="rgba(230,57,70,0.14)" stroke={RED} strokeWidth="6" />
        <circle cx="0" cy="0" r="36" fill="none" stroke={RED} strokeWidth="3" />
        <text x="0" y="7" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="17" fill={RED}>
          {voidStamp ? 'NULO' : stampText}
        </text>
      </g>
      {voidStamp && (
        <g transform={`translate(${w / 2}, ${h / 2}) scale(${stampScale}) rotate(-18)`} opacity={stampOpacity}>
          <rect x="-156" y="-38" width="312" height="76" rx="8" fill="rgba(255,255,255,0.85)" stroke={RED} strokeWidth="9" />
          <text x="0" y="18" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="50" fill={RED}>ANULADO</text>
        </g>
      )}
    </g>
  );
};

const WallClock = ({ x, y, r = 54, localFrame }) => {
  const minuteAngle = localFrame * 18; // agujas girando rápido = paso del tiempo
  const hourAngle = localFrame * 1.5;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx="0" cy="0" r={r} fill="#FFFFFF" stroke={INK} strokeWidth={STROKE + 1.5} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return (
          <line key={i} x1={Math.sin(a) * (r - 8)} y1={-Math.cos(a) * (r - 8)} x2={Math.sin(a) * (r - 16)} y2={-Math.cos(a) * (r - 16)} stroke={INK} strokeWidth="3" />
        );
      })}
      <line x1="0" y1="0" x2="0" y2={-(r - 24)} stroke={INK} strokeWidth="6" strokeLinecap="round" transform={`rotate(${hourAngle})`} />
      <line x1="0" y1="0" x2="0" y2={-(r - 12)} stroke={RED} strokeWidth="4" strokeLinecap="round" transform={`rotate(${minuteAngle})`} />
      <circle cx="0" cy="0" r="5" fill={INK} />
    </g>
  );
};

// Cajón de la mesa de luz del dormitorio (coordenadas de BedroomScene: translate(175 + parallax*0.72, 985))
const NightstandDrawer = ({ parallaxX, localFrame, mode }) => {
  const bx = 175 + parallaxX * 0.72;
  const by = 985;
  const buzzing = mode === 'drawer_buzzing' || mode === 'drawer_taped';
  const shake = buzzing ? Math.sin(localFrame * 2.6) * 4 : 0;
  return (
    <g transform={`translate(${bx + shake}, ${by})`}>
      {mode === 'drawer_phone' && (
        <g transform="translate(26, 20)">
          <rect x="0" y="0" width="34" height="56" rx="6" fill="#1F2937" stroke={INK} strokeWidth="3.5" transform="rotate(-12)" />
        </g>
      )}
      {buzzing && (
        <g>
          {[0, 1, 2].map((i) => {
            const pulse = ((localFrame * 0.12 + i * 0.33) % 1);
            return (
              <path
                key={i}
                d={`M${-18 - pulse * 30},${60 - 20} q${-10},20 0,40 M${153 + pulse * 30},${60 - 20} q10,20 0,40`}
                fill="none"
                stroke={RED}
                strokeWidth="5"
                strokeLinecap="round"
                opacity={1 - pulse}
              />
            );
          })}
        </g>
      )}
      {mode === 'drawer_taped' && (
        <g>
          <rect x="4" y="66" width="128" height="24" rx="3" fill="#C9A227" stroke={INK} strokeWidth="3" transform="rotate(-14 68 78)" opacity="0.95" />
          <rect x="4" y="66" width="128" height="24" rx="3" fill="#E9C46A" stroke={INK} strokeWidth="3" transform="rotate(14 68 78)" opacity="0.95" />
        </g>
      )}
    </g>
  );
};

const FallingBills = ({ localFrame, count = 14, direction = 'down' }) => (
  <g>
    {Array.from({ length: count }).map((_, i) => {
      const speed = 13 + (i % 5) * 3;
      const startY = direction === 'down' ? -120 - ((i * 211) % 700) : 1250 + ((i * 97) % 300);
      const yPos = direction === 'down' ? startY + localFrame * speed : startY - localFrame * speed * 1.4;
      const xBase = (i * 139 + 60) % 1080;
      const sway = Math.sin(localFrame * 0.18 + i) * (direction === 'down' ? 40 : 18);
      const drift = direction === 'up' ? localFrame * (i % 2 === 0 ? 6 : -6) : 0;
      const rot = Math.sin(localFrame * 0.22 + i * 1.7) * 38 + (direction === 'up' ? localFrame * 6 : 0);
      return <Bill key={i} x={xBase + sway + drift} y={yPos} rot={rot} scale={0.9 + (i % 3) * 0.15} />;
    })}
  </g>
);

/**
 * Objetos de plata dentro del escenario. `layer` = 'back' (detrás de los personajes) o 'front' (delante).
 */
export const MoneyStageProps = ({ props = [], env, parallaxX = 0, localFrame = 0, layer = 'back' }) => {
  const { fps } = useVideoConfig();
  const has = (p) => props.includes(p);
  const stampProgress = spring({ fps, frame: Math.max(0, localFrame - 8), config: { damping: 12, stiffness: 180 } });
  const px = parallaxX;

  if (layer === 'back') {
    return (
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {has('wall_clock') && (env === 'living_room' || env === 'bedroom') && (
          <WallClock x={545 + px * 0.45} y={env === 'bedroom' ? 320 : 345} localFrame={localFrame} />
        )}
        {(has('drawer_phone') || has('drawer_buzzing') || has('drawer_taped')) && env === 'bedroom' && (
          <NightstandDrawer
            parallaxX={px}
            localFrame={localFrame}
            mode={has('drawer_taped') ? 'drawer_taped' : has('drawer_buzzing') ? 'drawer_buzzing' : 'drawer_phone'}
          />
        )}
        {has('contract_fridge') && env === 'kitchen_hall' && (
          <ContractPaper x={196 + px * 0.65} y={765} rot={4} scale={0.56} stampProgress={1} />
        )}
      </svg>
    );
  }

  // ---------- FRONT LAYER ----------
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {has('cash_stacks') && (
        <g transform={`translate(${px * 0.9}, 0)`}>
          <CashStack x={735} y={1395} layers={6} />
          <CashStack x={870} y={1430} layers={4} />
          <CashStack x={620} y={1440} layers={3} />
        </g>
      )}
      {has('contract') && (
        <ContractPaper x={95 + px * 0.6} y={1060} rot={-7} stampProgress={stampProgress} />
      )}
      {has('contract_void') && (
        <ContractPaper x={600 + px * 0.6} y={960} rot={8} voidStamp stampProgress={stampProgress} />
      )}
      {has('cash_rain') && <FallingBills localFrame={localFrame} direction="down" />}
      {has('cash_fly_away') && <FallingBills localFrame={localFrame} direction="up" count={12} />}
    </svg>
  );
};

// ==================== HUD EN PANTALLA ====================
const PhoneMockup = ({ mode, localFrame, amount = 100000 }) => {
  const { fps } = useVideoConfig();
  const enter = spring({ fps, frame: localFrame, config: { damping: 14, stiffness: 170 } });
  const tx = interpolate(enter, [0, 1], [420, 0]);

  const notif = (title, body, color, idx, delay = 0) => {
    const pop = spring({ fps, frame: Math.max(0, localFrame - delay), config: { damping: 13, stiffness: 220 } });
    return (
      <div
        key={idx}
        style={{
          transform: `scale(${pop})`,
          opacity: pop,
          background: '#FFFFFF',
          borderRadius: 18,
          border: `3px solid ${INK}`,
          padding: '10px 14px',
          marginBottom: 10,
          boxShadow: '0 6px 0 rgba(0,0,0,0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 22, height: 22, borderRadius: 6, background: color, border: `2px solid ${INK}` }} />
          <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 17, color: INK }}>{title}</span>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 19, color: '#1E293B', marginTop: 4, lineHeight: 1.15 }}>{body}</div>
      </div>
    );
  };

  const isLocked = mode !== 'phone_unlocked';
  const screenBg = mode === 'phone_unlocked' ? '#D8F3DC' : '#1D3557';

  return (
    <div
      style={{
        position: 'absolute',
        left: 620,
        top: 520,
        width: 330,
        height: 660,
        transform: `translateX(${tx}px) rotate(4deg)`,
        borderRadius: 46,
        background: '#111827',
        border: `6px solid ${INK}`,
        boxShadow: '0 22px 0 rgba(0,0,0,0.28)',
        padding: 18,
        zIndex: 40,
      }}
    >
      <div style={{ width: '100%', height: '100%', borderRadius: 32, background: screenBg, overflow: 'hidden', padding: 16, boxSizing: 'border-box', position: 'relative' }}>
        {/* Candado */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10, marginBottom: 14 }}>
          <svg width="70" height="80" viewBox="0 0 70 80">
            <path
              d={isLocked ? 'M17,36 L17,24 A18,18 0 0,1 53,24 L53,36' : 'M17,36 L17,24 A18,18 0 0,1 51,16'}
              fill="none"
              stroke={isLocked ? '#FFFFFF' : GREEN_DARK}
              strokeWidth="9"
              strokeLinecap="round"
            />
            <rect x="6" y="34" width="58" height="42" rx="9" fill={isLocked ? '#FFD166' : GREEN} stroke={INK} strokeWidth="4" />
          </svg>
        </div>
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 26, color: isLocked ? '#FFFFFF' : GREEN_DARK, marginBottom: 14 }}>
          {mode === 'phone_locked' && 'BLOQUEADO 30 DÍAS'}
          {mode === 'phone_alerts' && '12 NOTIFICACIONES'}
          {mode === 'phone_deposit' && 'BANCO'}
          {mode === 'phone_unlocked' && 'DESBLOQUEADO'}
        </div>

        {mode === 'phone_alerts' && (
          <div>
            {notif('BANCO', 'Movimiento detectado en tu cuenta', RED, 0, 2)}
            {notif('BANCO', 'Verificá tu identidad ahora', '#FFB703', 1, 9)}
            {notif('BANCO', 'Tu cuenta será bloqueada', RED, 2, 16)}
          </div>
        )}
        {(mode === 'phone_deposit' || mode === 'phone_unlocked') && (
          <div>
            {notif('BANCO', `Depósito pendiente: ${formatUsd(amount)}`, GREEN, 0, 3)}
            {mode === 'phone_deposit' && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 8 }}>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} style={{ width: 44, height: 56, borderRadius: 10, background: '#FFFFFF', border: `3px solid ${INK}`, fontFamily: FONT, fontWeight: 900, fontSize: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', color: INK }}>
                    {localFrame > 10 + i * 6 ? '•' : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Overlays de pantalla: cifra del trato, contador de días, cuenta regresiva y celular con notificaciones.
 */
export const MoneyHud = ({ deal, hud = {}, props = [], localFrame = 0, durationInFrames = 66, sceneIndex = 0, countdownState = null }) => {
  const { fps } = useVideoConfig();
  const amount = (deal && deal.amountUsd) || 0;
  const totalDays = (deal && deal.days) || 30;
  const phoneMode = props.find((p) => p.startsWith('phone_'));
  const enter = spring({ fps, frame: localFrame, config: { damping: 13, stiffness: 200 } });

  // ---------- GANCHO: cifra gigante con contador que sube ----------
  if (sceneIndex === 0) {
    const countUp = interpolate(localFrame, [0, Math.max(10, durationInFrames * 0.65)], [0, amount], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return (
      <div style={{ position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 45 }}>
        <div
          style={{
            transform: `scale(${interpolate(enter, [0, 1], [0.6, 1])}) rotate(-3deg)`,
            background: GREEN,
            border: `7px solid ${INK}`,
            borderRadius: 28,
            padding: '18px 40px',
            boxShadow: '0 14px 0 rgba(0,0,0,0.3)',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 104,
            color: '#FFFFFF',
            WebkitTextStroke: '10px #000000',
            paintOrder: 'stroke fill',
            whiteSpace: 'nowrap',
          }}
        >
          {formatUsd(countUp)}
        </div>
      </div>
    );
  }

  const lost = Boolean(hud.lost);
  const showDayBar = typeof hud.day === 'number';

  return (
    <>
      {/* Badge persistente con la cifra en juego */}
      <div style={{ position: 'absolute', top: 78, left: 40, zIndex: 45, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            alignSelf: 'flex-start',
            background: lost ? RED : GREEN,
            border: `5px solid ${INK}`,
            borderRadius: 18,
            padding: '8px 22px',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 46,
            color: '#FFFFFF',
            WebkitTextStroke: '6px #000000',
            paintOrder: 'stroke fill',
            boxShadow: '0 8px 0 rgba(0,0,0,0.28)',
          }}
        >
          {lost ? 'US$ 0' : formatUsd(amount)}
        </div>

        {sceneIndex === 1 && deal && (
          <div
            style={{
              transform: `scale(${enter})`,
              transformOrigin: 'left top',
              maxWidth: 560,
              background: '#FFFBEA',
              border: `5px solid ${INK}`,
              borderRadius: 18,
              padding: '12px 20px',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 34,
              lineHeight: 1.1,
              color: INK,
              boxShadow: '0 8px 0 rgba(0,0,0,0.28)',
            }}
          >
            <span style={{ color: RED }}>REGLA:</span> {deal.rule.toUpperCase()}
          </div>
        )}

        {showDayBar && (
          <div
            style={{
              alignSelf: 'flex-start',
              background: '#FFFFFF',
              border: `5px solid ${INK}`,
              borderRadius: 18,
              padding: '8px 18px',
              boxShadow: '0 8px 0 rgba(0,0,0,0.28)',
              width: 330,
            }}
          >
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 34, color: INK }}>
              DÍA {hud.day}/{totalDays}
            </div>
            <div style={{ height: 16, borderRadius: 8, border: `3px solid ${INK}`, background: '#E2E8F0', overflow: 'hidden', marginTop: 6 }}>
              <div style={{ width: `${Math.min(100, (hud.day / totalDays) * 100)}%`, height: '100%', background: hud.day >= totalDays - 2 ? RED : GREEN }} />
            </div>
          </div>
        )}
      </div>

      {/* Cuenta regresiva grande (clímax y freeze del giro) */}
      {(() => {
        let range = null;
        let frozen = false;
        if (Array.isArray(hud.countdown)) {
          range = hud.countdown;
        } else if (countdownState) {
          range = [countdownState.from, countdownState.to];
          frozen = Boolean(countdownState.frozen);
        } else if (typeof hud.countdownFrom === 'number') {
          range = [hud.countdownFrom, Math.max(1, hud.countdownFrom - 4)];
        } else if (hud.countdown === true) {
          range = [6, 2];
        } else if (hud.freeze === true) {
          range = [2, 2];
          frozen = true;
        }
        if (!range) return null;

        const [from, to] = range;
        const sec = frozen
          ? Math.round(from)
          : Math.ceil(interpolate(localFrame, [0, durationInFrames], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
        const pulse = frozen ? 1 : 1 + 0.08 * Math.max(0, Math.sin(localFrame * 0.6));
        return (
          <div style={{ position: 'absolute', top: 92, right: 40, zIndex: 46 }}>
            <div
              style={{
                transform: `scale(${pulse})`,
                background: INK,
                border: `6px solid ${frozen ? '#FFD166' : RED}`,
                borderRadius: 22,
                padding: '6px 22px',
                fontFamily: "'Consolas', 'Courier New', monospace",
                fontWeight: 900,
                fontSize: 84,
                color: frozen ? '#FFD166' : RED,
                boxShadow: `0 0 34px ${frozen ? 'rgba(255,209,102,0.7)' : RED}`,
              }}
            >
              00:{String(Math.max(0, sec)).padStart(2, '0')}
            </div>
          </div>
        );
      })()}

      {/* Celular con notificaciones bancarias */}
      {phoneMode && <PhoneMockup mode={phoneMode} localFrame={localFrame} amount={amount} />}

      {/* Flash rojo en la pérdida final */}
      {lost && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: RED,
            opacity: interpolate(localFrame, [0, 10], [0.45, 0], { extrapolateRight: 'clamp' }),
            zIndex: 44,
            pointerEvents: 'none',
          }}
        />
      )}
    </>
  );
};
