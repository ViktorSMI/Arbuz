// Resolve the shared dodge/dash key at release for taps; a held key never
// queues a roll on release. Clock values are input timestamps in milliseconds.
export function createDodgeKey(holdMs=230){
  let since=null,queued=false;
  return {
    down(now){if(since===null)since=now;},
    up(now){if(since!==null&&now-since<holdMs)queued=true;since=null;},
    read(now){const out={tap:queued,dash:since!==null&&now-since>=holdMs};queued=false;return out;},
    clear(){since=null;queued=false;}
  };
}
