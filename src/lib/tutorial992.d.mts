export type Categoria992 = "base" | "dinheiro" | "vida" | "social" | "telefone" | "cidade" | "negocios" | "extras";

export type Quando992 =
  | { tipo: "inicio" }
  | { tipo: "telefone" }
  | { tipo: "app"; app?: string; apps?: string[] }
  | { tipo: "interior" }
  | { tipo: "interior-palavra"; palavras: string[] }
  | { tipo: "perto" }
  | { tipo: "seletor"; seletor: string }
  | { tipo: "estado"; regra: "sem-casa" | "fome" | "energia" | "dinheiro-baixo" | "dinheiro-alto" | "primeiro-dia" };

export type Tutorial992 = {
  id: string;
  titulo: string;
  categoria: Categoria992;
  relevancia: 1 | 2 | 3 | 4 | 5;
  onde: string;
  porque: string;
  passos: string[];
  alvo?: string;
  quando: Quando992;
};

export type Trilha992 = { id: string; nome: string; emoji: string; resumo: string; porque: string; ordens: string[] };

export type EstadoTutorial992 = {
  v: 1;
  versao: string;
  trilha: string | null;
  vistos: string[];
  passos: Record<string, number>;
  desligado: boolean;
  criadoEm: number;
  atualizadoEm: number;
};

export type ItemLista992 = Tutorial992 & { visto: boolean; passo: number; ordem: number };
export type ItemFila992 = ItemLista992 & { pesoTrilha: number; urgencia: number };

export const VERSAO_TUTORIAL992: string;
export const CATEGORIAS992: { id: Categoria992; nome: string; emoji: string; nota: string }[];
export const TRILHAS992: Trilha992[];
export const TUTORIAIS992: Tutorial992[];

export function novoEstado992(trilha?: string | null, agora?: number): EstadoTutorial992;
export function lerEstado992(bruto: unknown, agora?: number): EstadoTutorial992;
export function comecar992(estado: unknown, trilha: string | null, agora?: number): EstadoTutorial992;
export function tutorial992(id: string): Tutorial992 | null;
export function marcarVisto992(estado: unknown, id: string, agora?: number): EstadoTutorial992;
export function guardarPasso992(estado: unknown, id: string, passo: number, agora?: number): EstadoTutorial992;
export function esquecer992(estado: unknown, id: string, agora?: number): EstadoTutorial992;
export function reiniciar992(estado: unknown, agora?: number): EstadoTutorial992;
export function desligar992(estado: unknown, valor?: boolean, agora?: number): EstadoTutorial992;
export function progresso992(estado: unknown): { vistos: number; total: number; percentagem: number; relevantes: number; relevantesVistos: number };
export function lista992(estado: unknown): ItemLista992[];
export function fila992(estado: unknown, ativos?: string[], opcoes?: { limite?: number; incluirDesligado?: boolean }): ItemFila992[];
export function indice992(estado: unknown): { grupos: { id: Categoria992; nome: string; emoji: string; nota: string; itens: ItemLista992[] }[]; progresso: ReturnType<typeof progresso992>; trilha: string | null };
export function passoDe992(id: string, n?: number): string;
export function cobertura992(): { total: number; porCategoria: Record<string, number>; porGatilho: Record<string, number>; apps: string[]; passos: number; relevantes: number; trilhas: number };
