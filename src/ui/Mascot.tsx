// The same art as Mr. Buzz in the admin, cut into layers: a shared head, and for every expression
// its own eyes, brows and mouth, antennae and body.
import type { CSSProperties } from 'react';
import sphere from '../assets/bee/sphere.webp';

const files = import.meta.glob('../assets/bee/*-*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const layer = (mood: string, part: 'body' | 'ant' | 'eyes' | 'face') => files[`../assets/bee/${mood}-${part}.webp`];

/** `parcel` is the delighted face holding a box; `cash` holds notes, and keeps still. */
export type Mood = 'calm' | 'happy' | 'excited' | 'thinking' | 'sleepy' | 'surprised' | 'parcel' | 'cash';

const HANDS = (y: number) => (
  <g fill="#232020"><ellipse cx="60" cy={y} rx="11" ry="15" /><ellipse cx="155" cy={y} rx="11" ry="15" /></g>
);

const note = (y: number, fill = '#DDF1D6') => (
  <g stroke="#4F8A57" strokeWidth="3" strokeLinejoin="round">
    <path d={`M62 ${y}h90v42H62z`} fill={fill} />
    <circle cx="107" cy={y + 21} r="11" fill="#BFE0B8" strokeWidth="2.5" />
    <circle cx="74" cy={y + 21} r="3.5" fill="#BFE0B8" strokeWidth="0" />
    <circle cx="140" cy={y + 21} r="3.5" fill="#BFE0B8" strokeWidth="0" />
  </g>
);

export default function Mascot({ mood, height, eyesClosed }: { mood: Mood; height: number; eyesClosed?: boolean }) {
  // Holding something takes the arms-down body with a glad face.
  const held = mood === 'parcel' || mood === 'cash';
  const body = held ? 'calm' : mood;
  const face = mood === 'parcel' ? 'excited' : mood === 'cash' ? 'happy' : mood;

  return (
    <div className={`mascot${mood === 'cash' ? '' : ' floats'}`} role="img" aria-label="eBee mascot"
      style={{ '--h': `${height}px` } as CSSProperties}>
      <img src={layer(body, 'body')} alt="" />
      <img src={layer(body, 'ant')} alt="" />
      <img src={sphere} alt="" />
      {/* Where the eyes and mouth may show: the front of the head. */}
      <div className="front">
        <div>
          <img src={layer(eyesClosed ? 'sleepy' : face, 'eyes')} alt="" />
          <img src={layer(face, 'face')} alt="" />
        </div>
      </div>
      {mood === 'parcel' && (
        <svg viewBox="0 0 215 255">
          <g stroke="#7C5526" strokeWidth="3" strokeLinejoin="round">
            <path d="M62 190h91v58H62z" fill="#D3A263" />
            <path d="M62 190h91v15H62z" fill="#E3BA80" />
            <path d="M107.5 214l12 7v14l-12 7-12-7v-14z" fill="#FFC107" />
          </g>
          <path d="M99 190h17v15H99z" fill="#F3DCAE" />
          {HANDS(222)}
        </svg>
      )}
      {mood === 'cash' && (
        <svg viewBox="0 0 215 255">
          {note(212, '#BFE0B8')}
          {note(205)}
          <path d="M96 205h22v50H96z" fill="#FFC107" stroke="#4F8A57" strokeWidth="3" />
          <g transform="rotate(-8 107 218)">{note(192)}</g>
          {HANDS(230)}
        </svg>
      )}
    </div>
  );
}
