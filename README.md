# Nexo — app (Expo / React Native)

Um código para iPhone, Android e navegador. Este é o `nexo-front`; a API fica no `nexo-api`. O app faz só isto:

1. **Radar**: a pessoa diz que empresas procura e o que oferece; a lista mostra quem combina e por quê.
2. **Íris**: a IA fixa do Nexo. Estuda a empresa, pesquisa o que for pedido, escreve a abordagem e cria ou adapta documentos.
3. **Agenda**: as reuniões, que também vão para o calendário do celular.

## Rodar no celular (Expo Go)

```bash
npm install
npx expo start        # leia o QR code com o Expo Go (iOS: câmera; Android: app Expo Go)
```

Sem configurar nada, roda em **demonstração** (dados fictícios; contas guardadas só no aparelho). Para ligar à API da IA:

```bash
EXPO_PUBLIC_API_URL=https://sua-api npx expo start
```

O celular precisa alcançar essa URL (use o endereço da rede, não `localhost`). O contrato de `/api/auth/*` e de todas as rotas está no `nexo-back` (`GET /openapi.json` ou `src/main/resources/openapi.json`).

Outros comandos: `npm run typecheck`, `npm run export:web` (versão web para testar no navegador).

## Estrutura

```
src/app/(auth)/            inicio (página de vendas), login, cadastro, recuperar
src/app/(app)/(tabs)/      radar, iris, agenda, conta
src/app/(app)/radar/[id]   empresa: estudar com a Íris, mensagem, andamento
src/app/(app)/iris/[id]    documento: texto, trocas feitas, Word e PDF
src/lib/                   api, radar, iris, agenda, calendar(.native), sync, pick, plans, theme
```

## Abertura

`Intro.tsx`: o ponto dourado desenha a onda, o balão se forma, o nome aparece e o logo voa até o topo da página. Toca sempre na página de apresentação; nas outras telas, uma vez por visita. Um toque pula, e quem pede menos movimento não vê. `public/index.html` pinta o fundo da mesma cor enquanto o app carrega.

## Radar e primeiro contato

A mensagem pronta abre no **WhatsApp da própria pessoa** (`wa.me`), que toca em enviar. O app registra o contato em `/contacted`, que conta no limite do plano; "Não enviei" desfaz.

## Íris

`/iris` conversa sobre uma empresa (`?empresa=`) ou em geral. A resposta chega por consulta a cada 2 s enquanto ela trabalha. Documentos entram em Word (.docx) ou texto, até 2 MB. Na cópia de um contrato a API troca só os trechos pedidos, e a formatação do Word fica igual.

## Agenda no celular

- **App instalado** (`calendar.native.ts`, `expo-calendar`): cria, muda e apaga os eventos no calendário do aparelho. **Não funciona no Expo Go**: precisa de um build (`npx expo run:android`, `npx expo run:ios` ou EAS).
- **Navegador**: um site não pode escrever no calendário. A tela oferece a assinatura (link `.ics` da conta) e o botão "Pôr no celular" em cada reunião.

## Página de vendas, planos e cadastro rápido

- **Página de vendas** (`src/app/(auth)/inicio.tsx`): na web, quem abre `/` sem conta vê `/inicio`; links internos e o app no celular levam ao login. O texto descreve o que o Nexo faz hoje.
- **Planos** (`src/lib/plans.ts`): vêm de `GET /api/plans`; a cópia local aparece enquanto a API responde.
- **Cadastro rápido** (`QuickSignup.tsx`): nome, e-mail, senha e 18+. CPF/CNPJ continua como opção. Com `SIGNUP_OPEN=false` no servidor, a página e o cadastro avisam que está fechado.
- **Login** com CPF, CNPJ ou e-mail. `src/lib/field.ts` guarda o texto do preenchimento automático que o navegador não avisa ao React.

## Recuperar senha, tema escuro e confirmação da foto

- **Esqueceu a senha?** (link no login): documento → código de 6 números por e-mail → nova senha. Na demonstração não há e-mail real: o código aparece na própria tela, com aviso. Com `EXPO_PUBLIC_API_URL`, usa `/api/auth/forgot`, `/forgot/verify` e `/reset` (implementado no `nexo-back`). O cadastro agora pede o **e-mail**.
- **Modo escuro:** `Sistema` (padrão), `Claro` ou `Escuro` no cartão **Aparência** da Conta; também há um botão lua/sol no menu lateral, na barra do celular e no login. As cores vivem em `src/lib/theme.ts` (duas paletas); a escolha fica guardada no aparelho.
- **Foto e avatar:** ao escolher, aparece uma **prévia** com **Confirmar** e **Cancelar**; só depois de confirmar a foto vale (topo e menu).

## Conta, foto e senha

Aba **Conta**: foto de perfil (enviar da galeria, recortada em quadrado e reduzida a 320 px) ou um dos **12 avatares coloridos** (`src/lib/avatars.json`, desenhos originais em SVG); dados da conta com **CPF/CNPJ oculto e um olho para mostrar**; e **Trocar senha** (senha atual, nova e confirmação, com as mesmas regras do cadastro). A foto aparece no topo do celular e no menu lateral do computador. Na demonstração a troca de senha é conferida no aparelho; com API, usa `PUT /api/auth/password` (contrato no `openapi.json` do `nexo-back`). Dependências: `expo-image-picker`, `expo-image-manipulator`, `@react-native-async-storage/async-storage`.

## Telas grandes (computador e tablet)

Acima de 900 px (`src/lib/layout.ts`) entra o menu lateral; abaixo, a barra de abas. Atalhos: `Ctrl+K` busca, `g` e depois `r/i/a/c` abre Radar, Íris, Agenda ou Conta, `t` troca o tema.

## O que foi verificado

`npm run typecheck` sem erros, `npm test`, pacotes de web, Android e iOS montados, e o fluxo completo no navegador (cadastro, busca, Íris com uma IA simulada, contrato em Word, WhatsApp, agenda). **Falta conferir:** a IA de verdade e o calendário em aparelhos reais.
