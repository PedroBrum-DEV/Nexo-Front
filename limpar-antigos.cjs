// Apaga as telas e os arquivos que saíram do app. O envio pelo site do GitHub não remove arquivos: sem isto, as telas antigas
// voltam a virar rotas e o Radar abre em branco. Roda sozinho antes de publicar (preexport:web) e de iniciar (prestart).
const fs = require('fs'), path = require('path');
const OLD = [
  "e2e/criar-agente.cjs",
  "src/app/(app)/(tabs)/agentes.tsx",
  "src/app/(app)/(tabs)/radar-atalho.tsx",
  "src/app/(app)/(tabs)/registros.tsx",
  "src/app/(app)/(tabs)/relatorios.tsx",
  "src/app/(app)/(tabs)/vendas.tsx",
  "src/app/(app)/agente/[id]/conversa/[cid].tsx",
  "src/app/(app)/agente/[id]/index.tsx",
  "src/app/(app)/agente/novo.tsx",
  "src/app/(app)/avisos.tsx",
  "src/app/(app)/detalhes.tsx",
  "src/app/(app)/radar/index.tsx",
  "src/components/AgentConfig.tsx",
  "src/components/AgentConversas.tsx",
  "src/components/AgentSalesConfig.tsx",
  "src/components/Bell.tsx",
  "src/components/Connect.tsx",
  "src/components/Onboarding.tsx",
  "src/components/OwnerPanel.tsx",
  "src/components/RadarPractice.tsx",
  "src/components/RadarSettings.tsx",
  "src/components/SalesSetup.tsx",
  "src/components/VersionHistory.tsx",
  "src/components/charts.tsx",
  "src/lib/areas.json",
  "src/lib/data.ts",
  "src/lib/diff.ts",
  "src/lib/notifs.tsx",
  "src/lib/reports.ts",
  "src/lib/stats.ts",
  "src/lib/templates.ts"
];
const root = path.join(__dirname, '..');
let n = 0;
for (const f of OLD) { const p = path.join(root, f); if (fs.existsSync(p)) { fs.rmSync(p); n++; } }
if (n) console.log(`[limpeza] ${n} arquivos antigos removidos.`);
