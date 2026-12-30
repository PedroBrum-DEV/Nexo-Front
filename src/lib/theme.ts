// Tokens do painel "cofre noturno": fundo azul-noite (a marca, não preto), superfícies em camadas, azul para ação,
// dourado só para dinheiro e destaque, verde só para "pago". Títulos e números na mesma família, com mais peso e letras mais próximas.
// Claro e escuro: `color` é um objeto vivo; applyScheme() troca os valores e as telas se redesenham (ver ThemeContext).
import { Dimensions } from 'react-native';
export const brand = { name: 'Nexo' };

// Celular (tela estreita): escala de texto e alvos de toque mais compactos, para caber mais sem apertar.
export const COMPACT = Dimensions.get('window').width < 600;

const light = {
  bg: '#FFFFFF', // superfícies: cartões, campos
  subtle: '#EFF3F6', // fundo de campos e áreas de apoio
  fill: '#E6ECF0', // trilho das abas e faixas de apoio
  line: '#DCE7EF',
  ink: '#0A2A40',
  muted: '#4F6B80', // 5,6:1 sobre branco
  primary: '#0B5C8E', // texto branco sobre ele: 7,2:1
  primaryPressed: '#083F63',
  soft: '#E3F0F8',
  deep: '#0A4A73', // texto sobre soft
  gold: '#B8860B', // dinheiro e destaque (3,3:1 sobre branco: só para texto grande e preenchimento)
  goldSoft: '#FBEFCB',
  goldDeep: '#6B4A06',
  success: '#1E7B4F',
  successSoft: '#DDF3E6',
  danger: '#B3261E',
  dangerSoft: '#FBE4E2',
  white: '#FFFFFF', // branco literal (ex.: fundo do QR code)
  page: '#F4F6F7', // fundo do painel (os cartões ficam sobre ele)
  navy: '#0A2A40', // menu lateral, barra do celular, painel de marca
  navySoft: 'rgba(255,255,255,0.09)',
  onNavy: '#FFFFFF',
  onNavyMuted: '#A9C1D2',
  onPrimary: '#FFFFFF', // texto sobre preenchimentos de ação
  onGold: '#1F1602', // texto sobre o dourado
  placeholder: '#5F7889',
  borderHover: '#9CC0D6',
  ghost: 'rgba(255,255,255,0.5)',
  barSoft: '#6FA3C3',
  toast: '#0A2A40',
};

const dark: typeof light = {
  bg: '#0D1729', // superfícies: cartões, campos
  subtle: '#14203A', // áreas de apoio dentro do cartão
  fill: '#0A1222', // trilho das abas e faixas de apoio
  line: '#1E2C48',
  ink: '#EAF0FA',
  muted: '#8E9BB6', // 6,3:1 sobre a superfície
  primary: '#5EA8F0', // ação; texto escuro sobre ele: 8,1:1
  primaryPressed: '#86BFF5',
  soft: '#122C4B',
  deep: '#A9D1F7',
  gold: '#E8B84C', // dinheiro e destaque
  goldSoft: '#2B2210',
  goldDeep: '#F3CF7D',
  success: '#43CF92',
  successSoft: '#0E3024',
  danger: '#F2918A',
  dangerSoft: '#3A1C20',
  white: '#FFFFFF',
  page: '#070D1A', // fundo do painel: azul-noite da marca
  navy: '#050A15', // menu lateral e barras
  navySoft: 'rgba(232,184,76,0.10)',
  onNavy: '#F4F7FC',
  onNavyMuted: '#7D8AA5',
  onPrimary: '#04142A',
  onGold: '#1A1203',
  placeholder: '#6F7D99',
  borderHover: '#33507E',
  ghost: 'rgba(255,255,255,0.03)',
  barSoft: '#2E5B8C',
  toast: '#1A2945',
};

export type Palette = typeof light;
export type ColorName = keyof Palette;
export type Scheme = 'light' | 'dark';
export const palettes: Record<Scheme, Palette> = { light, dark };

export const color: Palette = { ...light };
let current: Scheme = 'light';
export const getScheme = () => current;
export function applyScheme(s: Scheme) { current = s; Object.assign(color, palettes[s]); }

// Estilos que dependem da paleta: reconstruídos sozinhos quando o esquema muda.
export function themed<T extends object>(make: () => T): T {
  let cache: T | null = null, at: Scheme | '' = '';
  return new Proxy({} as T, { get(_, k) { if (!cache || at !== current) { cache = make(); at = current; } return (cache as Record<string | symbol, unknown>)[k]; } });
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 } as const;
export const TOUCH = COMPACT ? 44 : 48; // alvo mínimo (44 pt iOS, 48 dp Android)
export const TABBAR = 66; // barra flutuante do celular

// Fonte: Instrument Sans em tudo. Carregadas no _layout raiz.
export const font = {
  regular: 'InstrumentSans_400Regular', medium: 'InstrumentSans_500Medium', semibold: 'InstrumentSans_600SemiBold', bold: 'InstrumentSans_700Bold',
} as const;

// Escala fixa, razão ~1,25; a fonte define o peso (sem fontWeight, que no celular trocaria a família).
export const type = COMPACT ? {
  caption: { fontSize: 11.5, lineHeight: 15, fontFamily: font.medium, letterSpacing: 0.1 },
  small: { fontSize: 13, lineHeight: 18, fontFamily: font.regular },
  body: { fontSize: 15, lineHeight: 22, fontFamily: font.regular },
  label: { fontSize: 13.5, lineHeight: 18, fontFamily: font.semibold },
  title: { fontSize: 16.5, lineHeight: 22, fontFamily: font.semibold, letterSpacing: -0.2 },
  display: { fontSize: 27, lineHeight: 31, fontFamily: font.medium, letterSpacing: -1.1 },
  money: { fontSize: 20, lineHeight: 25, fontFamily: font.semibold, letterSpacing: -0.6 },
  hero: { fontSize: 36, lineHeight: 42, fontFamily: font.semibold, letterSpacing: -1.1 },
} as const : {
  caption: { fontSize: 12, lineHeight: 16, fontFamily: font.medium, letterSpacing: 0.1 },
  small: { fontSize: 14, lineHeight: 20, fontFamily: font.regular },
  body: { fontSize: 16, lineHeight: 24, fontFamily: font.regular },
  label: { fontSize: 14, lineHeight: 20, fontFamily: font.semibold },
  title: { fontSize: 19, lineHeight: 26, fontFamily: font.semibold, letterSpacing: -0.2 },
  display: { fontSize: 42, lineHeight: 46, fontFamily: font.medium, letterSpacing: -1.8 },
  money: { fontSize: 27, lineHeight: 32, fontFamily: font.semibold, letterSpacing: -0.8 },
  hero: { fontSize: 58, lineHeight: 63, fontFamily: font.semibold, letterSpacing: -1.7 },
} as const;
export type TypeName = keyof typeof type;
