import { useEffect, useRef } from "react";

/**
 * Botão "voltar" do Android (e do navegador) tratado como uma pilha de camadas.
 * - Cada ecrã/painel aberto regista uma camada com useBackLayer(ativo, fecharFn).
 * - Ao carregar em voltar, só a camada de cima é fechada (nunca fecha o jogo de repente).
 * - Uma entrada "guarda" no histórico garante que o voltar não sai do site.
 * - Se a camada devolver "release", a guarda não é reposta e o próximo voltar sai de verdade
 *   (usado no menu inicial: "Carregue novamente para sair").
 */
export type BackResult = void | "release";
type Layer = { fn: () => BackResult };

const layers: Layer[] = [];
const GUARD = "cc-back-guard";
let guarded = false;
let installed = false;
let rearmTimer = 0;

function pushGuard() {
  try {
    history.pushState({ [GUARD]: true }, "", location.href);
    guarded = true;
  } catch { /* histórico indisponível: o voltar comporta-se como o normal do navegador */ }
}

function arm() {
  if (guarded) return;
  window.clearTimeout(rearmTimer);
  // Depois de um reload a entrada atual pode já ser a guarda.
  if ((history.state as Record<string, unknown> | null)?.[GUARD]) { guarded = true; return; }
  pushGuard();
}

function onPop() {
  guarded = false;
  const top = layers[layers.length - 1];
  const result = top ? top.fn() : undefined;
  if (result === "release") {
    // Janela curta para o utilizador carregar de novo e sair; depois a guarda volta.
    window.clearTimeout(rearmTimer);
    rearmTimer = window.setTimeout(arm, 2200);
    return;
  }
  pushGuard();
}

export function initBack() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("popstate", onPop);
  // O histórico só é manipulado depois de uma interação real do utilizador (regra do Chrome).
  window.addEventListener("pointerup", arm, { capture: true });
  window.addEventListener("keydown", arm, { capture: true });
}

export function useBackLayer(active: boolean, fn: () => BackResult) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    const layer: Layer = { fn: () => ref.current() };
    layers.push(layer);
    return () => {
      const i = layers.indexOf(layer);
      if (i >= 0) layers.splice(i, 1);
    };
  }, [active]);
}
