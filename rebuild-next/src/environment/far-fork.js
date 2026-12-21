import {createWindfallTree} from './windfall-tree.js';
import {createWatchPostRuin} from './watch-post-ruin.js';
// Distinct walk-up landmarks for the two short tracks at the north split.
export const WINDFALL=Object.freeze({x:-22.8,z:279.6});
export const WATCH_POST=Object.freeze({x:28.8,z:280.7});

export function createFarFork(T,group,{height,grain}){
  createWindfallTree(T,group,{x:WINDFALL.x-.46,z:WINDFALL.z+.18,height,grain});
  createWatchPostRuin(T,group,{height,grain});
}
