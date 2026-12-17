import {windSaddleGust,windSaddleExposure,windLeeWeight} from './environment/wind-gusts.js';

// Match the animated gust clock and pass envelope. Behind the marked
// outcrop the knight can plant his feet in the remaining weak wake.
export const saddleWind=(t,x,z)=>windSaddleGust(t)*windSaddleExposure(x,z)*(1-.39*windLeeWeight(x,z));
