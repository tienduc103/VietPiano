/**
 * Khuông ngắn cho bộ công cụ nốt: khoá + một vài nốt tự do, không ô nhịp. Dùng chung VexFlow như `ScoreRenderer`.
 * Vùng nhìn cố định cho các nốt thường gặp, chỉ nới ra khi nốt đi rất xa → khuông không nhảy khi đổi nốt.
 */
import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow/bravura';
import type { Clef, Duration } from '../lessons/types';

export interface StaffNoteSpec {
  id: string;
  /** "C#4"; null = dấu lặng. */
  pitch: string | null;
  duration: Duration;
  /** Bậc so với dòng 1 (để nới vùng nhìn). */
  step: number;
  className?: string;
}

export interface NoteStaffSpec {
  clef: Clef;
  notes: readonly StaffNoteSpec[];
  /** Bề rộng theo đơn vị VexFlow (nhỏ = nốt to hơn). */
  width?: number;
  /** Vùng nhìn cố định [bậc thấp, bậc cao]; mặc định theo nốt thường gặp. */
  window?: readonly [number, number];
  /** Vẽ dải chạm cho từng dòng / khe trong [0, 8]. */
  zones?: boolean;
}

export interface RenderedNoteStaff {
  svg: SVGSVGElement;
  elements: Map<string, SVGElement>;
  stepFromY: (y: number) => number;
}

const STAVE_Y = 220;
const CANVAS_H = 560;
const LEDGER = { strokeStyle: 'currentColor', lineWidth: 2 };
/** Khoảng cách giữa hai bậc liền nhau (nửa khoảng dòng kẻ). */
export const STEP_UNITS = 5;
const SVG_NS = 'http://www.w3.org/2000/svg';

function vexKey(pitch: string): string {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(pitch)!;
  return `${m[1].toLowerCase()}${m[2]}/${m[3]}`;
}

export function renderNoteStaff(host: HTMLElement, spec: NoteStaffSpec): RenderedNoteStaff {
  host.innerHTML = '';
  const W = spec.width ?? 240;
  const renderer = new Renderer(host as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(W, CANVAS_H);
  const ctx = renderer.getContext();
  ctx.setFillStyle('currentColor');
  ctx.setStrokeStyle('currentColor');
  const stave = new Stave(6, STAVE_Y, W - 12);
  stave.addClef(spec.clef);
  stave.setDefaultLedgerLineStyle(LEDGER);
  stave.setContext(ctx).draw();

  const single = spec.notes.length === 1;
  const notes = spec.notes.map((n) => {
    if (n.pitch === null) return new StaveNote({ keys: [spec.clef === 'treble' ? 'b/4' : 'd/3'], duration: n.duration, type: 'r', clef: spec.clef, alignCenter: single });
    const note = new StaveNote({ keys: [vexKey(n.pitch)], duration: n.duration, clef: spec.clef, autoStem: true, alignCenter: single });
    const acc = /^[A-G]([#b])/.exec(n.pitch)?.[1];
    if (acc) note.addModifier(new Accidental(acc), 0);
    note.setLedgerLineStyle(LEDGER);
    return note;
  });
  if (notes.length > 0) {
    const voice = new Voice({ numBeats: 4, beatValue: 4 }).setStrict(false).addTickables(notes);
    new Formatter().joinVoices([voice]).format([voice], W - 100);
    voice.setStave(stave).draw(ctx, stave);
  }

  const svg = host.querySelector('svg') as SVGSVGElement;
  const bottom = stave.getYForLine(4);
  const yForStep = (step: number) => bottom - step * STEP_UNITS;
  const steps = spec.notes.map((n) => n.step);
  const [winLow, winHigh] = spec.window ?? [-5, 13];
  const low = Math.min(winLow, ...steps.map((s) => s - 8));
  const high = Math.max(winHigh, ...steps.map((s) => s + 8));
  svg.setAttribute('viewBox', `0 ${yForStep(high)} ${W} ${yForStep(low) - yForStep(high)}`);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.removeAttribute('style');
  svg.classList.add('note-staff-svg');
  // Một số nét VexFlow tô cứng → theo màu chữ (giao diện tối).
  for (const el of svg.querySelectorAll('[stroke="black"], [stroke="#444"], [fill="black"]')) {
    const stroke = el.getAttribute('stroke');
    if (stroke === 'black' || stroke === '#444') el.setAttribute('stroke', 'currentColor');
    if (el.getAttribute('fill') === 'black') el.setAttribute('fill', 'currentColor');
  }

  const elements = new Map<string, SVGElement>();
  spec.notes.forEach((n, i) => {
    const el = notes[i].getSVGElement();
    if (!el) return;
    el.classList.add('score-note');
    if (n.className) for (const c of n.className.split(' ')) el.classList.add(c);
    el.setAttribute('data-note-id', n.id);
    el.setAttribute('data-step', String(n.step));
    elements.set(n.id, el);
  });

  if (spec.zones) {
    for (let step = 0; step <= 8; step++) {
      const r = document.createElementNS(SVG_NS, 'rect');
      r.setAttribute('x', '0');
      r.setAttribute('y', String(yForStep(step) - STEP_UNITS / 2));
      r.setAttribute('width', String(W));
      r.setAttribute('height', String(STEP_UNITS));
      r.setAttribute('class', 'staff-zone');
      r.setAttribute('data-zone', String(step));
      svg.appendChild(r);
    }
  }

  return { svg, elements, stepFromY: (y) => Math.round((bottom - y) / STEP_UNITS) };
}
