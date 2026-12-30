// Apaga, ao publicar, as telas antigas que saíram do app.
const fs = require('fs');
const path = require('path');
const app = 'src/app/(app)/';
const OLD = [
  ...['agentes', 'radar-atalho', 'registros', 'relatorios', 'vendas'].map((f) => `${app}(tabs)/${f}.tsx`),
  ...['agente', 'avisos.tsx', 'detalhes.tsx', 'radar/index.tsx'].map((f) => app + f),
  ...['AgentConfig', 'AgentConversas', 'AgentSalesConfig', 'Bell', 'Connect', 'Onboarding', 'OwnerPanel', 'RadarPractice', 'RadarSettings', 'SalesSetup', 'Sidebar', 'VersionHistory', 'charts'].map((f) => `src/components/${f}.tsx`),
  ...['areas.json', 'data.ts', 'diff.ts', 'notifs.tsx', 'reports.ts', 'stats.ts', 'templates.ts'].map((f) => `src/lib/${f}`),
];
for (const f of OLD) fs.rmSync(path.join(__dirname, '..', f), { recursive: true, force: true });
console.log('[limpeza] telas antigas removidas.');
