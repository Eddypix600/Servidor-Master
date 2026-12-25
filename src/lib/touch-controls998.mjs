const MODAL_OVERLAYS = new Set([
  'umbrella', 'wardrobe', 'sports', 'travel', 'stocks', 'bank', 'shop', 'contracts',
  'casino', 'phone', 'business', 'arcade', 'riddle', 'trip', 'dealer', 'plot', 'lots',
]);

/**
 * Política de controlos do mundo separada da visibilidade genérica de painéis.
 * `interior` é uma cena jogável com controlos próprios, não um modal.
 */
export function touchControlPolicy(context = {}) {
  const modalOverlay = context.overlay != null && context.overlay !== 'interior' && MODAL_OVERLAYS.has(context.overlay);
  const blocksWorld = Boolean(
    modalOverlay || context.mini || context.mapExpanded || context.sleeping || context.homeDesigner ||
    context.bag || context.openHomes || context.invite || context.mansionGate || context.manage ||
    context.goodsView || context.prestige || context.mupi || context.meetup || context.confirmExit || context.taxiActive
  );
  const sceneOwnsControls = Boolean(context.venue || context.interiorScene);
  const sceneModal = Boolean(context.venueMenu);
  return {
    blockWorldInput: blocksWorld,
    clearInputs: blocksWorld || sceneOwnsControls || sceneModal,
    hideJoystick: blocksWorld || Boolean(context.chatOpen) || sceneOwnsControls || sceneModal,
    hideActions: blocksWorld || sceneOwnsControls || sceneModal,
  };
}
