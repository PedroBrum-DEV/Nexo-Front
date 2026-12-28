import { flushSync } from 'react-dom';
// Passagens com a View Transitions API. Navegador sem ela, ou quem pede menos movimento, troca direto.
export const nativeVeil: boolean = false;

type VT = { ready: Promise<void>; finished: Promise<void> };
type Doc = Document & { startViewTransition?: (cb: () => void | Promise<void>) => VT };
const CSS = `
::view-transition-group(root){animation:none}
html[data-vt=tema]::view-transition-old(root),html[data-vt=tema]::view-transition-new(root){animation:none;mix-blend-mode:normal}
html[data-vt=aba]::view-transition-old(root),html[data-vt=aba]::view-transition-new(root){animation:none;mix-blend-mode:normal}
html[data-vt=aba]::view-transition-old(root){display:none}
::view-transition-group(nexo-form){overflow:clip;border-radius:var(--vt-canto,0);animation:none}
::view-transition-group(nexo-tema){animation:none;z-index:3}
::view-transition-old(nexo-form){mix-blend-mode:normal;height:100%;animation:vt-vai .34s cubic-bezier(.4,0,1,1) both}
::view-transition-new(nexo-form){mix-blend-mode:normal;height:100%;animation:vt-vem .62s cubic-bezier(.16,1,.3,1) .2s both}
::view-transition-group(nexo-aba){animation-duration:.5s;animation-timing-function:cubic-bezier(.65,0,.2,1);z-index:3}
@keyframes vt-vai{to{opacity:0;filter:blur(6px);transform:translateX(calc(var(--vt-lado,1)*-22%))}}
@keyframes vt-vem{from{opacity:0;filter:blur(6px);transform:translateX(calc(var(--vt-lado,1)*22%))}}
html[data-vt=pagina]::view-transition{background:var(--vt-fundo,#0a2a40)}
html[data-vt=pagina]::view-transition-old(root){mix-blend-mode:normal;animation:vt-sai .38s cubic-bezier(.4,0,1,1) both}
html[data-vt=pagina]::view-transition-new(root){mix-blend-mode:normal;animation:vt-entra .72s cubic-bezier(.16,1,.3,1) .16s both}
::view-transition-group(nexo-logo){animation-duration:.78s;animation-timing-function:cubic-bezier(.65,0,.2,1);z-index:2}
@keyframes vt-sai{to{opacity:0;filter:blur(10px);transform:scale(1.03)}}
@keyframes vt-entra{from{opacity:0;filter:blur(14px);transform:scale(.98)}}`;

// de onde veio o toque: o círculo do tema se abre dali
let at: { x: number; y: number } | null = null;
if (typeof document !== 'undefined') {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  document.addEventListener('pointerdown', (e) => { at = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('keydown', () => { at = null; }, true);
}
let busy = false;
const can = () => !busy && typeof document !== 'undefined' && !!(document as Doc).startViewTransition && document.visibilityState === 'visible' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)); // durante a troca o navegador não roda requestAnimationFrame
function run(kind: 'tema' | 'pagina' | 'aba', update: () => void | Promise<void>): VT {
  const root = document.documentElement;
  busy = true; root.dataset.vt = kind;
  const t = (document as Doc).startViewTransition!(update);
  t.ready.catch(() => {});
  t.finished.catch(() => {}).then(() => { busy = false; delete root.dataset.vt; });
  return t;
}
/** O logo que está à vista (telas de baixo da pilha ficam escondidas). */
const logo = () => [...document.querySelectorAll<HTMLElement>('[role=img][aria-label="Nexo"]')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; });

const shown = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
const tabParts = (): [HTMLElement | undefined, string][] => [[shown('[id=nexo-form]'), 'nexo-form'], [shown('[id=nexo-form] [role=tab][aria-selected=true]'), 'nexo-aba'], [shown('[aria-label^="Usar tema"]'), 'nexo-tema']];
let tabUntil = 0;
/** A tela está chegando por uma troca de aba? Então ela já nasce montada: quem anima é a passagem. */
export const byTab = () => Date.now() < tabUntil;

/** Entrar <-> Criar conta: o formulário sai para um lado e o outro entra, a marcação da aba desliza e o painel da marca fica parado. */
export function tabShift(go: () => void, to: string, side: 1 | -1) {
  tabUntil = Date.now() + 700;
  if (!can()) { go(); return; }
  document.documentElement.style.setProperty('--vt-lado', String(side));
  document.documentElement.style.setProperty('--vt-canto', innerWidth < 900 ? '28px 28px 0 0' : '0'); // a folha do celular tem o topo arredondado
  const name = (l: [HTMLElement | undefined, string][], on: boolean) => l.forEach(([e, n]) => { if (on) e?.style.setProperty('view-transition-name', n); else e?.style.removeProperty('view-transition-name'); });
  const before = tabParts(); name(before, true);
  let after: [HTMLElement | undefined, string][] = [];
  run('aba', async () => {
    go();
    for (let i = 0; i < 60 && location.pathname !== to; i++) await pause(8);
    await pause(50);
    name(before, false); after = tabParts(); name(after, true);
  }).finished.catch(() => {}).then(() => { name(before, false); name(after, false); });
}

/** Troca de tela: a de agora se desfaz, a outra surge, e o logo viaja de um lugar ao outro. */
export function pageShift(go: () => void, to: string) {
  if (!can()) { go(); return; }
  const before = logo();
  if (before) before.style.setProperty('view-transition-name', 'nexo-logo');
  let after: HTMLElement | undefined;
  const t = run('pagina', async () => {
    go();
    for (let i = 0; i < 60 && location.pathname !== to; i++) await pause(8);
    await pause(40);
    before?.style.removeProperty('view-transition-name');
    after = logo();
    after?.style.setProperty('view-transition-name', 'nexo-logo');
  });
  t.finished.catch(() => {}).then(() => { before?.style.removeProperty('view-transition-name'); after?.style.removeProperty('view-transition-name'); });
}

/** Troca de tema: as cores novas se abrem em círculo a partir do botão. */
export function themeShift(apply: () => void) {
  if (!can()) { apply(); return; }
  const { x, y } = at ?? { x: innerWidth - 40, y: 40 };
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  run('tema', () => flushSync(apply)).ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 720, easing: 'cubic-bezier(.65,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
}
