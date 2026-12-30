import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// Mapa de uma cidade inventada, em linhas: ruas, duas avenidas, um rio e um parque. É o fundo da abertura.
const W = 1440, H = 900;
const rnd = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
const lines = (from: number, to: number, step: number) => { const out: number[] = []; for (let v = from; v < to; v += step * (0.6 + rnd() * 0.9)) out.push(Math.round(v)); return out; };
const VERT = lines(-300, W + 300, 62), HORI = lines(-500, H + 500, 54);
const STREETS = [...VERT.map((x) => `M${x} -500V${H + 500}`), ...HORI.map((y) => `M-300 ${y}H${W + 300}`)].join('');
const BLOCKS = Array.from({ length: 46 }, () => { const i = Math.floor(rnd() * (VERT.length - 1)), j = Math.floor(rnd() * (HORI.length - 1)); return `M${VERT[i]! + 5} ${HORI[j]! + 5}H${VERT[i + 1]! - 5}V${HORI[j + 1]! - 5}H${VERT[i]! + 5}Z`; }).join('');
const DOTS = Array.from({ length: 60 }, () => [VERT[Math.floor(rnd() * VERT.length)]!, HORI[Math.floor(rnd() * HORI.length)]!, 2 + rnd() * 2] as const);

export default memo(function CityMap({ bg, clear }: { bg: string; clear?: boolean }) { // clear: sem o centro escurecido, que servia para o texto da abertura
  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <Defs><RadialGradient id="fade" cx="50%" cy="42%" rx="52%" ry="54%"><Stop offset="0" stopColor={bg} stopOpacity={0.96} /><Stop offset="0.55" stopColor={bg} stopOpacity={0.78} /><Stop offset="1" stopColor={bg} stopOpacity={0} /></RadialGradient></Defs>
        <G transform={`rotate(-14 ${W / 2} ${H / 2})`}>
          <Path d={BLOCKS} fill="#5EA8F0" fillOpacity={0.07} />
          <Path d={STREETS} stroke="#7FB4DA" strokeOpacity={0.17} strokeWidth={1.2} fill="none" />
          <Path d={`M-300 ${HORI[12]}H${W + 300}M${VERT[17]} -500V${H + 500}`} stroke="#7FB4DA" strokeOpacity={0.34} strokeWidth={5} fill="none" />
          <Path d="M-300 760C120 640 320 860 640 780S1180 560 1760 720" stroke="#2F86BF" strokeOpacity={0.3} strokeWidth={34} fill="none" />
          <Path d="M1080 90h190v150h-150z" fill="#43CF92" fillOpacity={0.1} />
          {DOTS.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#A9C1D2" fillOpacity={0.5} />)}
        </G>
        {clear ? null : <Rect width={W} height={H} fill="url(#fade)" />}
      </Svg>
    </View>
  );
});
