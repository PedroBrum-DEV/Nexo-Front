// Ligação com a API da IA. Sem EXPO_PUBLIC_API_URL o app roda em DEMONSTRAÇÃO (dados fictícios).
export const BASE: string = process.env.EXPO_PUBLIC_API_URL || '';
export const live = Boolean(BASE);

import { setOffline } from './net';
import type { PlanInfo } from './plans';
import type { Prospect, RadarOverview } from './radar';
import type { IrisChat, IrisChatRow, IrisDoc, IrisDocFull } from './iris';
import type { AgendaData, GoogleStatus, Meeting } from './agenda';

let sessionToken = '';
let onUnauthorized: () => void = () => {};
export const setSessionToken = (t?: string | null) => { sessionToken = t || ''; };
export const setOnUnauthorized = (fn: () => void) => { onUnauthorized = fn; };

const TIMEOUT_MS = 20_000;
/** O servidor recusou porque o limite do plano acabou: a tela oferece o upgrade. */
export const planLimit = (e: unknown) => (e as { code?: string })?.code === 'plan_limit';

async function call<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    res = await fetch(BASE + path, {
      method,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    setOffline(true);
    throw new Error(ctrl.signal.aborted ? 'O servidor demorou demais para responder. Tente de novo.' : 'Não consegui falar com o servidor. Confira a conexão e tente de novo.');
  } finally { clearTimeout(timer); }
  setOffline(false); // chegou resposta (mesmo de erro): o servidor está acessível
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && sessionToken) onUnauthorized(); // sessão expirada: volta ao login
  if (!res.ok) throw Object.assign(new Error(data.error || `Erro ${res.status}`), { status: res.status, code: data.code as string | undefined });
  return data as T;
}

/** Baixa um arquivo da API com o token (documento em Word). */
export async function download(path: string): Promise<ArrayBuffer> {
  const res = await fetch(BASE + path, { headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {} });
  if (res.status === 401 && sessionToken) onUnauthorized();
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error((d as { error?: string }).error || `Erro ${res.status}`); }
  return res.arrayBuffer();
}

/** Confere se o servidor responde (usado pelo botão "Tentar de novo" do aviso de sem conexão). */
export async function ping(): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try { const r = await fetch(BASE + '/health', { signal: ctrl.signal }); setOffline(false); return r.ok; }
  catch { setOffline(true); return false; }
  finally { clearTimeout(timer); }
}

export const remote = {
  register: (b: unknown) => call('POST', '/api/auth/register', b),
  login: (b: unknown) => call('POST', '/api/auth/login', b),
  changePassword: (b: unknown) => call('PUT', '/api/auth/password', b),
  sessions: () => call('GET', '/api/auth/sessions'),
  revokeSession: (id: string) => call('DELETE', `/api/auth/sessions/${id}`),
  revokeOthers: () => call('POST', '/api/auth/sessions/revoke-others'),
  revokeAll: () => call('POST', '/api/auth/sessions/revoke-all'),
  deleteAccount: (b: unknown) => call('DELETE', '/api/auth/account', b),
  exportData: () => call('GET', '/api/account/export'),
  forgot: (b: unknown) => call('POST', '/api/auth/forgot', b),
  verifyReset: (b: unknown) => call('POST', '/api/auth/forgot/verify', b),
  reset: (b: unknown) => call('POST', '/api/auth/reset', b),
  refresh: () => call<{ token: string; user: unknown }>('POST', '/api/auth/refresh'),
  logout: () => call('POST', '/api/auth/logout'),
  me: () => call<any>('GET', '/api/me'),
  setAvatar: (b: unknown) => call<{ avatar: unknown }>('PUT', '/api/auth/avatar', b),
  clearAvatar: () => call('DELETE', '/api/auth/avatar'),
  plan: () => call<any>('GET', '/api/plan'),
  // plano e upgrade: checkout abre a cobrança (ou o pedido à equipe); change reduz ou cancela; sync confere se o pagamento caiu
  planCheckout: (b: { plan: string; billing: string; document?: string }) => call<any>('POST', '/api/plan/checkout', b),
  planGiveUp: () => call<any>('DELETE', '/api/plan/checkout'),
  planChange: (plan: string) => call<any>('POST', '/api/plan', { plan }),
  planSync: () => call<any>('POST', '/api/plan/sync'),
  plans: () => call<PlanInfo[]>('GET', '/api/plans'),
  signup: () => call<{ open: boolean }>('GET', '/api/signup'),
  radar: () => call<RadarOverview>('GET', '/api/radar'),
  radarSearch: (b: unknown) => call('POST', '/api/radar/search', b),
  prospect: (id: string) => call<Prospect>('GET', `/api/radar/prospects/${id}`),
  prospectUpdate: (id: string, b: unknown) => call<Prospect>('PUT', `/api/radar/prospects/${id}`, b),
  prospectOptOut: (id: string) => call<Prospect>('POST', `/api/radar/prospects/${id}/optout`),
  // "Abri o WhatsApp": conta como primeiro contato do dia; DELETE desfaz se a mensagem não foi enviada
  prospectContacted: (id: string, message: string) => call<Prospect>('POST', `/api/radar/prospects/${id}/contacted`, { message }),
  prospectNotContacted: (id: string) => call<Prospect>('DELETE', `/api/radar/prospects/${id}/contacted`),
  iris: (company?: string | null) => call<IrisChat>('GET', `/api/iris/chat${company ? `?empresa=${encodeURIComponent(company)}` : ''}`),
  irisSay: (message: string, companyId?: string | null, docs: string[] = []) => call<IrisChat>('POST', '/api/iris/chat', { message, ...(companyId ? { companyId } : {}), docs }),
  irisClear: (company?: string | null) => call('DELETE', `/api/iris/chat${company ? `?empresa=${encodeURIComponent(company)}` : ''}`),
  irisChats: () => call<IrisChatRow[]>('GET', '/api/iris/chats'),
  irisDocs: () => call<IrisDoc[]>('GET', '/api/iris/docs'),
  irisDoc: (id: string) => call<IrisDocFull>('GET', `/api/iris/docs/${id}`),
  irisUpload: (b: { name: string; base64: string; companyId?: string }) => call<IrisDoc>('POST', '/api/iris/docs', b),
  irisDocRemove: (id: string) => call('DELETE', `/api/iris/docs/${id}`),
  // servidor ainda sem o calendário novo: usa a lista antiga, sem o Google
  agenda: (from: string, to: string) => call<AgendaData>('GET', `/api/agenda?from=${from}&to=${to}`).catch(async (e: { status?: number }) => {
    if (e.status !== 404) throw e;
    return { meetings: await call<Meeting[]>('GET', `/api/meetings?from=${from}&to=${to}`), events: [], google: { available: false, connected: false, broken: false } } as AgendaData;
  }),
  googleConnect: () => call<{ url: string }>('POST', '/api/google/connect', {}),
  googleFinish: (code: string, state: string) => call<GoogleStatus>('POST', '/api/google/finish', { code, state }),
  googleOff: () => call('DELETE', '/api/google'),
  meetings: (from: string) => call<Meeting[]>('GET', `/api/meetings?from=${from}`),
  meetingCreate: (b: unknown) => call<Meeting>('POST', '/api/meetings', b),
  meetingUpdate: (id: string, b: unknown) => call<Meeting>('PUT', `/api/meetings/${id}`, b),
  meetingRemove: (id: string) => call('DELETE', `/api/meetings/${id}`),
  icsLink: () => call<{ url: string }>('GET', '/api/calendar/ics-link'),
};
