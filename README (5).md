# Testes ponta a ponta (manuais, contra o back-end Java)

Pré-requisitos: `npm i -D playwright axe-core`, back-end em `localhost:3077` com `WA_SIM_OPEN_SECONDS=2`,
build web `EXPO_PUBLIC_API_URL=http://localhost:3077 npx expo export --platform web --output-dir /tmp/mobile-live`
servido como SPA em `localhost:8099`.

- `acessibilidade.cjs`: axe-core (WCAG 2.1 A/AA) em login, Radar, Íris, Agenda e Conta, em tema claro e escuro.

Não rodam no CI (dependem de servidores e navegador).
