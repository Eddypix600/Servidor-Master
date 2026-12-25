export type TouchControlContext = {
  overlay?: string | null;
  mini?: boolean;
  mapExpanded?: boolean;
  sleeping?: boolean;
  homeDesigner?: boolean;
  bag?: boolean;
  openHomes?: boolean;
  invite?: boolean;
  mansionGate?: boolean;
  manage?: boolean;
  goodsView?: boolean;
  prestige?: boolean;
  mupi?: boolean;
  meetup?: boolean;
  confirmExit?: boolean;
  taxiActive?: boolean;
  venue?: boolean;
  interiorScene?: boolean;
  venueMenu?: boolean;
  chatOpen?: boolean;
  nearby?: boolean;
};
export function touchControlPolicy(context?: TouchControlContext): {
  blockWorldInput: boolean;
  clearInputs: boolean;
  hideJoystick: boolean;
  hideActions: boolean;
};
