export const guardBlockCost=state=>state.waystationCacheClaimed?18:25;

// Mark presentation only when a frontal guard could not pay for a block.
export function exhaustGuard(s){
  s.player.stamina=0;
  s.player.guardBrokenAt=s.t;
}
