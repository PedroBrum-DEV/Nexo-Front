import type { ImageSourcePropType } from 'react-native';

// O texto descreve o que o Nexo faz hoje: se o produto mudar, mude aqui também.
export const FEATURES = [
  { key: 'radar', name: 'Radar', title: 'Encontra as empresas que você descreve', text: 'Diga a cidade e que tipo de empresa procura. O Radar confere cada uma e mostra o motivo de combinar.' },
  { key: 'iris', name: 'Íris', title: 'Estuda a empresa e escreve a abordagem', text: 'A inteligência artificial do Nexo pesquisa a empresa, diz de onde veio cada dado e escreve a primeira mensagem.' },
  { key: 'documentos', name: 'Documentos', title: 'Faz um contrato igual para outra empresa', text: 'Mande o seu contrato em Word. A Íris troca só os dados, mantém a formatação e lista cada troca.' },
  { key: 'agenda', name: 'Agenda', title: 'Põe a reunião no seu calendário', text: 'Marque na agenda ou peça para a Íris. A reunião vai para o seu calendário, com lembrete.' },
] as const;
export type FeatureKey = (typeof FEATURES)[number]['key'];

// Pedidos de exemplo da abertura e as empresas (fictícias) que acendem na cidade.
export const ASKS: { ask: string; found: [string, string][] }[] = [
  { ask: 'Academias com Instagram parado', found: [['Academia Corpo Leve', 'Sem postar há 94 dias'], ['Studio Move', 'Sem postar há 71 dias'], ['Fit Batel', 'Sem postar há 63 dias']] },
  { ask: 'Especialistas para um podcast', found: [['Lima Advocacia', 'Escreve sobre família'], ['Passo Leve', 'Dá dicas de saúde no site'], ['Estúdio Postura', 'Publica aulas em vídeo']] },
  { ask: 'Clínicas sem site', found: [['Sorriso Sul', 'Só tem Instagram'], ['Vida Fisio', 'Não tem site'], ['Odonto Praça', 'Site fora do ar']] },
];

export type Niche = { key: string; name: string; why: string; ask: string; offer: string; bg: string; img: ImageSourcePropType };
export const NICHES: Niche[] = [
  { key: 'academia', name: 'Academias', why: 'Com Instagram parado', ask: 'Academias com Instagram parado', offer: 'Gestão de Instagram', bg: '#F7C7B4', img: require('../../img/academia.webp') },
  { key: 'clinica', name: 'Clínicas', why: 'Sem site ou com site ruim', ask: 'Clínicas sem site ou com site ruim', offer: 'Criação de site', bg: '#BFE3DB', img: require('../../img/clinica.webp') },
  { key: 'restaurante', name: 'Restaurantes', why: 'Só com rede social', ask: 'Restaurantes que só têm rede social, sem site', offer: 'Criação de site com cardápio', bg: '#F6D58F', img: require('../../img/restaurante.webp') },
  { key: 'salao', name: 'Salões de beleza', why: 'Bem avaliados e sem site', ask: 'Salões de beleza bem avaliados e sem site', offer: 'Criação de site', bg: '#D9CBEA', img: require('../../img/salao.webp') },
  { key: 'pet', name: 'Pet shops', why: 'Com site antigo', ask: 'Pet shops com site antigo', offer: 'Reforma de site', bg: '#BCDDF2', img: require('../../img/pet.webp') },
  { key: 'oficina', name: 'Oficinas', why: 'Sem site próprio', ask: 'Oficinas mecânicas sem site', offer: 'Criação de site', bg: '#C9D5DE', img: require('../../img/oficina.webp') },
];

export const FAQ: [string, string][] = [
  ['Preciso informar CPF ou CNPJ?', 'Não para começar. O documento só é pedido na hora de contratar.'],
  ['A IA fala com as empresas por mim?', 'Não. A Íris estuda e escreve. Quem envia é você, pelo seu WhatsApp, e a resposta chega para você.'],
  ['Que tipo de empresa posso pedir?', 'Empresas com endereço no mapa. O Nexo confere o site, o ramo, as avaliações (quando existem) e o que a empresa diz sobre si. Dados como faturamento não são públicos, e o Nexo avisa quando não dá para conferir.'],
  ['Que documentos a Íris lê?', 'Word (.docx) e texto (.txt), até 2 MB. O documento pronto é baixado em Word; os criados do zero também saem em PDF. Antes de assinar um contrato, vale pedir a revisão de um advogado.'],
  ['O plano Free acaba?', 'Não. Ele é grátis, sem cartão e sem prazo. Você sobe de plano só quando precisar de mais limite.'],
  ['O que acontece se eu passar do limite?', 'O app avisa e mostra quando o limite volta: os contatos, à meia-noite; as mensagens à Íris e as buscas, no dia 1º. Suas empresas, seus documentos e sua agenda continuam abertos.'],
  ['Posso cancelar quando quiser?', 'Pode, na tela Plano e uso. O plano vale até o fim do período pago e depois a conta passa para o Free, com tudo o que você salvou.'],
  ['Toda empresa vira cliente?', 'Não dá para prometer isso. O Nexo mostra quem combina e ajuda você a começar a conversa.'],
];
