// Tipos da WyAds (9.8.1). O motor é JavaScript puro (wyads981.mjs) para correr igual no jogo e nos testes.

export type EstadoCampanha981 = "analise" | "fotos" | "no-ar" | "terminado" | "retirado" | "recusado";
export type TipoEcra981 = "led" | "poster";

export type Recibo981 = { hash: string; valor: number; dia: number };

export type Campanha981 = {
  id: string;
  ecra: string;
  cidade: string;
  tipo: TipoEcra981;
  zona: string;
  titulo: string;
  slogan: string;
  icone: string;
  cor: string;
  emoji: string;
  foto: string | null;
  fotoAprovada?: boolean;
  filtro: string | null;
  recorte?: number;
  pacote: string;
  dias: number;
  inicio: number;
  fim: number;
  preco: number;
  estado: EstadoCampanha981;
  dono: string;
  donoNome: string;
  negocio: string;
  impressoes: number;
  visitas: number;
  reparacoes: number;
  recibo: Recibo981 | null;
};

export type Denuncia981 = { por: string; motivo: string; dia: number };
export type Revisor981 = { desde: number; ate: number; ganho: number; aprovadas: number; recusadas: number; dono?: string };

export type Estado981 = {
  v: number;
  campanhas: Campanha981[];
  denuncias: Record<string, Denuncia981[]>;
  suspensoes: Record<string, { nivel: number; ateDia: number }>;
  revisor: Revisor981 | null;
  fila: string[];
  votos: { dia: number; nome: string | null };
  votosPorNome: Record<string, number>;
  recebido: number;
  gasto: number;
};

export type Negocio981 = { nome: string; lotId?: string; x?: number; z?: number };
export type Ctx981 = { dia?: number; dono?: string; donoNome?: string; negocio?: Negocio981 | null; saldo?: number; por?: string };
export { PACKAGES98, AD_PRICES98 } from "./ads98.mjs";

export type Cor981 = { id: string; nome: string; fundo: string; texto: string };
export type Filtro981 = { id: string; nome: string; cidade: string; sat: number; brilho: number; matiz: number };
export type Motivo981 = { id: string; nome: string };
export type EcraCatalogo981 = { id: string; tipo: TipoEcra981; zona: string; x: number; z: number; livre: boolean; campanhaId: string | null; preco: number; base: number };

export type Cartao981 = {
  kind: "jogador";
  icon: string;
  title: string;
  text: string;
  emoji: string;
  cor: string;
  fundo: string;
  texto: string;
  foto: string | null;
  filtro: string | null;
  recorte: number;
  dono: string;
  donoNome: string;
  negocio: string;
  campanhaId: string;
};

export type Estatisticas981 = { estado: EstadoCampanha981; frescura: number; diasRestantes: number; impressoes: number; visitas: number; ctr: number; aDesbotar: boolean };

export const WYADS981: string;
export const MIN_SALDO981: number;
export const DIAS981: number[];
export const DENUNCIAS_LIMITE981: number;
export const SUSPENSOES981: number[];
export const WYCHECK981: { preco: number; dias: number; taxa: number };
export const CORES981: Cor981[];
export const ICONES981: string[];
export const EMOJIS981: string[];
export const FILTROS981: Filtro981[];
export const MOTIVOS981: Motivo981[];
export const CANDIDATOS981: { nome: string; icone: string }[];

export function estadoVazio981(): Estado981;
export function limpar981(bruto: unknown): Estado981;
export function podeAnunciar981(o?: { money?: number; negocio?: Negocio981 | null }): { ok: boolean; motivo: string };
export function suspensao981(state: Estado981 | undefined, dono: string, dia: number): { activa: boolean; ateDia: number; nivel: number };
export function precoCampanha981(o?: { tipo?: TipoEcra981; cidade?: string; pacote?: string; dias?: number; procura?: number; qualidade?: number }): number;
export function validarTexto981(o?: { titulo?: string; slogan?: string }): { ok: boolean; problemas: string[] };
export function moderar981(c: Partial<Campanha981> | null | undefined): { ok: boolean; problemas: string[]; precisaRevisor: boolean };
export function ecraLivre981(campanhas: Campanha981[] | undefined, ecraId: string, dia?: number): boolean;
export function campanhaNoEcra981(campanhas: Campanha981[] | undefined, ecraId: string, dia?: number): Campanha981 | null;
export function estadoCampanha981(c: Campanha981 | null | undefined, dia: number): EstadoCampanha981;
export function campanhasNoAr981(state: Estado981 | undefined, cidade: string, dia: number): Campanha981[];
export function estatisticas981(c: Campanha981 | null | undefined, dia: number, tempo?: { rain?: number; snow?: number; wind?: number }): Estatisticas981;
export function hashRecibo981(partes: unknown): string;

export type Pedido981 = {
  ecra: string; cidade: string; tipo: TipoEcra981; zona?: string;
  titulo: string; slogan: string; icone: string; cor: string; emoji?: string;
  foto?: string | null; filtro?: string | null; recorte?: number; pacote?: string; dias?: number;
  procura?: number; qualidade?: number;
};
export function comprar981(state: Estado981 | undefined, pedido: Partial<Pedido981>, ctx?: Ctx981): { ok: boolean; erro?: string; problemas?: string[]; preco?: number; estado?: Estado981; campanha?: Campanha981; recibo?: Recibo981; emRevisao?: boolean };
export function registarImpressao981(state: Estado981 | undefined, campanhaId: string, n?: number): Estado981;
export function registarVisita981(state: Estado981 | undefined, campanhaId: string): Estado981;
export function denunciar981(state: Estado981 | undefined, campanhaId: string, motivo: string, ctx?: Ctx981): { ok: boolean; erro?: string; estado?: Estado981; total?: number; retirado?: boolean; suspensao?: { nivel: number; dias: number; ateDia: number } | null };
export function comprarLicenca981(state: Estado981 | undefined, o?: { saldo?: number; dia?: number; dono?: string }): { ok: boolean; erro?: string; estado?: Estado981; preco?: number; revisor?: Revisor981 };
export function licencaActiva981(state: Estado981 | undefined, dia: number): boolean;
export function fila981(state: Estado981 | undefined): Campanha981[];
export function revisar981(state: Estado981 | undefined, o?: { campanhaId: string; aprovado: boolean; dia?: number }): { ok: boolean; erro?: string; estado?: Estado981; taxa?: number; devolucao?: number; campanha?: Campanha981 };
export function reparar981(state: Estado981 | undefined, campanhaId: string, dia?: number): { ok: boolean; erro?: string; estado?: Estado981; campanha?: Campanha981 };
export function retirar981(state: Estado981 | undefined, campanhaId: string): Estado981;
export function votar981(state: Estado981 | undefined, nome: string, dia: number): { ok: boolean; erro?: string; estado?: Estado981 };
export function npcDoDia981(state: Estado981 | undefined): { name: string; icon: string; votes: number };
export function catalogo981(cidade: unknown, lotes: unknown[], state: Estado981 | undefined, ctx?: { dia?: number; pacote?: string; dias?: number; procura?: number }): EcraCatalogo981[];
export function cartao981(c: Campanha981 | null | undefined): Cartao981;
