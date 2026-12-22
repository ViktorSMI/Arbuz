import {orderedRoadBack} from './ordered-road-faces.js';
import {createVillageTimberShell} from './village-timber-shell.js';
import {villageSlateRoof} from './village-slate-roofs.js';
import {westVillageStand} from './west-village-stand.js';
import {installDistrictStaticBounds} from './district-static-bounds.js';
import {installRoadRibbonClip} from './road-ribbon-clip.js';
import {installLodgeCrownSubsets} from './lodge-crown-subsets.js';
import {createMarketCanopyFrame,fitsMarketCanopyFrame} from './market-canopy-frame.js';
import {installMeridianMasonryWeathering} from './meridian-masonry-weathering.js';
import {installNorthForkMineralFace,installNorthForkBedrock} from './north-fork-mineral-face.js';
import {createNorthTarnRoadCanopy,fitsNorthTarnRoadCanopy} from './north-tarn-road-canopy.js';
import {installDyersCourtPaving} from './dyers-court-paving.js';
import {createWestTerrace,westTerraceCover} from './west-terrace.js';
import {createWindGusts} from './wind-gusts.js';
import {installGroundSurface} from './ground-surface.js';
import {createWaystationCache} from './waystation-cache.js';
import {createForkBreach} from './fork-breach.js';
import {createTarnSignal} from './tarn-signal.js';
import {createWindSaddleSurveyRemnant} from './wind-saddle-survey-remnant.js';
import {WIND_SADDLE_TRAIL,WIND_SADDLE_LOOKOUT,gradeWindSaddle,windSaddleCover,createWindSaddle} from './wind-saddle.js';
import {createMeridianWaystation} from './meridian-waystation.js';
import {MERIDIAN_WAYSTATION_TRAIL,meridianWaystationCover} from './meridian-waystation-layout.js';
import {createMeridianFeatherMeadow} from './meridian-feather-meadow.js';
import {MERIDIAN_BASIN_LOOKOUT,MERIDIAN_BASIN_TRAIL,basinPathCover,gradeMeridianBasin,basinTrailDistance,createMeridianOverlook} from './meridian-basin.js';
import {createValleyLink} from './valley-link.js';
import {VALLEY_LINK,valleyLinkDistance,valleyLinkCover,gradeValleyLink} from './valley-link-layout.js';
import {createTarnGrove,fitsTarnGrove} from './tarn-pines.js';
import {createTarnLanding} from './tarn-landing.js';
import {gradeTarnLanding,tarnLandingCover} from './tarn-landing-layout.js';
import {createCharcoalKiln} from './charcoal-kiln.js';
import {charcoalCover,gradeCharcoalSpur,KILN_RETURN_TRAIL,kilnReturnCover,gradeKilnReturn} from './charcoal-kiln-layout.js';
import {installVillageGround} from './village-ground-material.js';
import {createVillageYards} from './village-yards.js';
import {gradeShortcut,yardCover} from './village-yard-layout.js';
import {createDryStoneBoundary} from './dry-stone-boundary.js';
import {createFarmsteadEntry} from './farmstead-entry.js';
import {createJoinerLodge} from './joiner-lodge.js';
import {createNorthHorizon} from './north-horizon.js';
import {createMeridianScreeShade} from './meridian-scree-color.js';
import {createRidgeMicrotexture,installRidgeSurface} from './ridge-ground-material.js';
import {createRidgeScree} from './ridge-scree.js';
import {createRidgeLookout,RIDGE_LOOKOUT} from './ridge-lookout.js';
import {createFarFork,WINDFALL,WATCH_POST} from './far-fork.js';
import {watchPostCover} from './watch-post-ruin.js';
import {createForkPortage,forkPortageCover} from './fork-portage.js';
import {createCairnCut,NORTH_CAIRN} from './cairn-cut.js';
import {createCairnDrainageRemnant} from './cairn-drainage-remnant.js';
import {createSlateQuarry,slateQuarryCover} from './slate-quarry.js';
import {createPineBoughs} from './pine-boughs.js';
import {kilnBankStone,kilnSlateMap} from './kiln-bank-stone.js';
import {createTerrainTiles} from './district-terrain-tiles.js';
import {createRoadIndex} from './road-index.js';
import {createForestSeep,forestSeepCover} from './forest-seep.js';
import {createEasternRoadCut} from './eastern-road-cut.js';
import {createEastPassShelf} from './east-pass-shelf.js';
import {createEastPassRevetment} from './east-pass-revetment.js';
import {createCreek} from './wooded-saddle.js';
import {createFordPines,fitsFordPines} from './ford-pines.js';
import {createVillageCanopy,fitsVillageCanopy} from './village-canopy.js';
import {createFordGauge,fordGaugeCover} from './ford-gauge.js';
import {createVillageMarket,MARKET_WELL} from './village-market.js';
import {createSlateTarn,tarnGround,SLATE_TARN} from './slate-tarn.js';
import {createTarnRoadCart} from './tarn-road-cart.js';
import {createTarnSlateShoulder,tarnSlateShoulderCover} from './tarn-slate-shoulder.js';
/* North district: the first bounded stretch, not the eventual 50-km map.
   One deterministic height field supplies the rendered ground, road strips,
   prop bases and player/camera height via the exported world terrainHeight. */
// Same 19×17 sample cells and nine reusable detail meshes; add four rows.
const NORTH_TERRAIN_ROWS=24,NORTH_TERRAIN_DEPTH=408;
export const DISTRICT_BOUNDS=Object.freeze({minX:-54,maxX:54,minZ:35.85,maxZ:420});
export const DISTRICT_LANDMARKS=Object.freeze({
  junction:Object.freeze({x:0,z:60}),village:Object.freeze({x:-24,z:86}),market:MARKET_WELL,pass:Object.freeze({x:25,z:90}),overlook:Object.freeze({x:30.6,z:120.8}),
  creek:Object.freeze({x:17,z:152.8}),saddle:Object.freeze({x:9,z:169.1}),
  slateArch:Object.freeze({x:-10.10,z:210.40}),tarnOverlook:Object.freeze({x:-8,z:216.7}),northCairn:NORTH_CAIRN,farFork:Object.freeze({x:4.4,z:257.3}),windfall:WINDFALL,watchPost:WATCH_POST,ridgeLookout:RIDGE_LOOKOUT,basinLookout:MERIDIAN_BASIN_LOOKOUT,windSaddle:WIND_SADDLE_LOOKOUT
});
export const ORCHARD_SEAM_Z=54.78125;
export const DISTRICT_HOUSES=Object.freeze([
  [-28.7,84.7,4.3,4.6,2.6,0x70624f,.25],
  [-21.3,92.5,5.6,3.9,2.8,0x7b7162,-.27],
  [-36.5,92.1,5.9,4.8,2.9,0x625249,.12],
  [-36.9,100.1,4.5,4.1,2.3,0x6b6250,.62],
].map(spec=>Object.freeze(spec)));
export const LODGE_FOOTING_SCALE=Object.freeze([1.05,1.03]);
const STEP_X=98/115;
const OLD_PASS=[[0,60],[3.8,65.3],[10,73],[16.5,79.4],[25,90],[31.4,99.2],[42,115]];
export const PASS_EXTENSION=Object.freeze([[42.7,117],[42.25,119.3],[40.6,121],[37.8,122],[34.1,121.8],[30.6,120.8]].map(p=>Object.freeze(p)));
export const SADDLE_EXTENSION=Object.freeze([[27.1,122.1],[24,126],[23,132.2],[21.4,138.8],[18.8,145.6],[17,152.8],[15.1,158.4],[11.7,165.2],[9,169.1]].map(p=>Object.freeze(p)));
export const TARN_EXTENSION=Object.freeze([[6,175],[3.6,181.5],[.3,188.8],[-4.2,195.1],[-8.2,201.6],[-10,207.6],[-10.2,212.5],[-8,216.7]].map(p=>Object.freeze(p)));
export const CAIRN_EXTENSION=Object.freeze([[-5.6,223],[-3.3,231],[1.8,237],[5.3,244.2],[5.6,251.5],[4.4,257.3]].map(p=>Object.freeze(p)));
export const WINDFALL_TRACK=Object.freeze([CAIRN_EXTENSION.at(-1),...[[0,263],[-6,269],[-13,275],[-18,280]].map(p=>Object.freeze(p))]);
export const WATCH_POST_TRACK=Object.freeze([CAIRN_EXTENSION.at(-1),...[[8.5,264.4],[13.5,270],[19,275.5],[23.6,280.8]].map(p=>Object.freeze(p))]);
export const RIDGE_LOOP=Object.freeze([WINDFALL_TRACK.at(-1),...[[ -16,288],[-11,295],[-3,300],[6,302],[14,298],[20,292]].map(p=>Object.freeze(p)),WATCH_POST_TRACK.at(-1)]);
const OLD_HIGHLAND=[...OLD_PASS,...PASS_EXTENSION];
export const VILLAGE_PATH=Object.freeze([[0,60],[-4.2,65.2],[-10,70],[-16.8,76.5],[-24,86],[-29.8,93.5],[-32,107]].map(p=>Object.freeze(p)));
export const MARKET_APPROACH=Object.freeze([[-34.4,111.8],[-35.6,116.3],[-34.8,121.1],[-31.4,123.3],[-27.4,121.4]].map(p=>Object.freeze(p)));
export const MARKET_RETURN=Object.freeze([MARKET_APPROACH.at(-1),...([[-24.1,116.4],[-23.7,111],[-22.05,103.5],[-16.4,98.6],[-15.8,91.4],[-17.8,86.4],[-21,84]].map(p=>Object.freeze(p))),VILLAGE_PATH[4]]);
const ROUTES=[
  [[0,35],[-.12,42],[.15,49],[0,60]],
  [...VILLAGE_PATH,...MARKET_APPROACH],
  [...OLD_HIGHLAND,...SADDLE_EXTENSION,...TARN_EXTENSION,...CAIRN_EXTENSION],
  MARKET_RETURN,WINDFALL_TRACK,WATCH_POST_TRACK,RIDGE_LOOP
];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const n=clamp((x-a)/(b-a));return n*n*(3-2*n);};
const roadSettings={
  radius:8,
  isExtension:(i,j)=>(i===2&&j>=OLD_HIGHLAND.length)||i>=4,
  isLegacy:(i,j)=>i===0||(i===1&&j<VILLAGE_PATH.length)||(i===2&&j<OLD_PASS.length)
};
const roads=createRoadIndex(ROUTES,roadSettings);
const priorForkRoads=createRoadIndex(ROUTES.slice(0,-1),roadSettings);
// Preserve the old tarn's analytic banks and its deterministic foliage pass.
const beforeCairnRoads=createRoadIndex(ROUTES.slice(0,4).map((route,i)=>i===2?route.slice(0,-CAIRN_EXTENSION.length):route),roadSettings);
const roadNear=roads.near;
// Only the exported compatibility query promises true distance off road.
const roadDistance=(x,z)=>roadNear(x,z).d;
export const districtRoadDistance=(x,z)=>roads.exact(x,z).d;
export const orchardFeederCenter=z=>-.13*Math.sin((z-35)*.55);
const basin=(x,z)=>Math.sin(x*.107+z*.09)*.75+Math.cos(x*.21-z*.16)*.40+Math.sin(z*.156)*.53;
const highSlope=(x,z)=>smooth(1,42,x)*smooth(63,111,z)*20.5;
const originalProfile=(x,z)=>.035*(z-43)+.55*Math.sin(z*.11)*smooth(42,53,z)+highSlope(x,z)*.62;
const crestHeight=originalProfile(42,115);
const profile=(x,z)=>z<=115||x<0?originalProfile(x,z)
  :crestHeight+.12*smooth(115,117.2,z)-.122*(42-x)-.94*smooth(117,122,z);
const lookoutZ=PASS_EXTENSION.at(-1)[1],lookoutY=profile(...PASS_EXTENSION.at(-1));
function slopeRamp(a,b,z){
  const t=clamp((z-a)/(b-a));
  return Math.max(0,z-b)+(b-a)*t*t*t*(1-.5*t);
}
const saddleGrade=z=>lookoutY-.199*(z-lookoutZ-slopeRamp(149.9,151.45,z)+slopeRamp(154.15,155.8,z))-.30*smooth(124,141,z);
const saddleEnd=SADDLE_EXTENSION.at(-1)[1];
const saddleEndY=saddleGrade(saddleEnd);
const northGrade=z=>z<=saddleEnd?saddleGrade(z)
  :saddleEndY-.199*(slopeRamp(saddleEnd,saddleEnd+3.0,z)-slopeRamp(saddleEnd+3.0,saddleEnd+5.0,z))+.90*smooth(173.5,197,z)+.32*smooth(203,216,z);
const tarnEnd=TARN_EXTENSION.at(-1)[1],tarnEndY=northGrade(tarnEnd);
const cairnGrade=z=>z<=tarnEnd?northGrade(z):
  tarnEndY+.018*(z-tarnEnd)-.67*smooth(217,233,z)+1.18*smooth(234,258,z);
const splitZ=CAIRN_EXTENSION.at(-1)[1];
const forkGrade=(x,z)=>cairnGrade(z)+smooth(splitZ,283,z)*(-1.46+3.66*smooth(-9,19,x));
const ridgeGrade=(x,z)=>forkGrade(x,z)+.195*slopeRamp(280.8,284.6,z);
const streamBase=saddleGrade(152.8)-.98;
const streamHeight=(x)=>streamBase+.014*(x-17);
const streamCourse=(x)=>152.8+.10*(x-17)+.54*Math.sin((x-17)*.21);
const basinFall=(x,z)=>14.2*smooth(112,134,z)*smooth(7,33,x)*(1-smooth(43,58,x));

const marketGrade=profile(MARKET_WELL.x,MARKET_WELL.z);

export function northDistrictHeight(x,z){
  const tarnBank=(1-smooth(-13.8,-10.6,x))*smooth(198,201,z)*(1-smooth(226,229,z));
  const near=roadNear(x,z),cut=1-smooth(1.4,8.0,near.d);
  const w=smooth(51,80,z);
  const side=smooth(40,67,Math.abs(x));
  const hills=highSlope(x,z)+4.3*side*w*(.65+.35*Math.cos(z*.13-x*.2));
  const fall=basinFall(x,z);
  let ground=.035*(z-43)+basin(x,z)+hills-fall;
  // New side valley fades in beyond the lookout, while the route itself
  // meets the old endpoint at precisely its previous height.
  const inland=smooth(123.6,148,z)*smooth(-20,4,x)*(1-smooth(32,52,x));
  // Most samples are outside these local blends. Preserve the active
  // expressions and their order, but do not evaluate distant profiles.
  if(inland!==0){
    const valley=5.4+1.15*Math.sin(x*.13+z*.15)+.64*Math.cos(z*.26-x*.19)+.019*(z-146);
    ground+=(valley-ground)*inland;
  }
  const tarnReach=smooth(171,190,z)*smooth(-37,-11,x)*(1-smooth(20,45,x));
  if(tarnReach!==0){
    const tarnField=4.4+1.5*Math.sin(x*.122+z*.104)+.55*Math.cos(z*.307-x*.149)+.014*(z-177);
    ground+=(tarnField-ground)*tarnReach;
  }
  ground=tarnGround(x,z,ground);
  const shoulder=smooth(239,247,z)*(1-smooth(23,48,Math.abs(x-3)));
  if(shoulder!==0){
    const slate=5.1+.69*Math.cos(x*.34+z*.27)+.71*Math.sin(z*.20-x*.16)
      +.74*smooth(239,250,z)+1.72*smooth(7,15,Math.abs(x-4));
    ground+=(slate-ground)*shoulder;
  }
  const crest=smooth(285,294,z)*(1-smooth(26,49,Math.abs(x-3)));
  if(crest!==0){
    const limestone=9.6+.19*Math.min(23,Math.max(0,z-289))+.84*Math.sin(x*.184+z*.24)
      +.53*Math.cos(x*.34-z*.31);
    ground+=(limestone-ground)*crest;
  }
  if(Math.abs(z-MARKET_WELL.z)<6.15){
    const marketDist=Math.hypot(x-MARKET_WELL.x,z-MARKET_WELL.z);
    const square=1-smooth(3.70,6.15,marketDist);
    ground+=(marketGrade-ground)*square*.84;
  }
  // The center is bounded by .54 m around its straight grade. Outside
  // this conservative band the old smoothstep produces exactly zero.
  const streamAxis=152.8+.10*(x-17);
  if(Math.abs(z-streamAxis)<4.15){
    const stream=1-smooth(1.05,3.6,Math.abs(z-streamCourse(x)));
    const bankReach=smooth(-6,0,x)*(1-smooth(33,41,x))*stream;
    ground+=(streamHeight(x)-.36-ground)*bankReach;
  }
  // The analytic travel surface follows the deck, not the channel below it.
  let centerY=near.extension?ridgeGrade(near.x,near.z):profile(near.x,near.z);
  // The turn at the old boundary has no step between two projected stations.
  if(near.extension&&z>216){centerY+=(ridgeGrade(x,z)-centerY)*smooth(216,218,z);}
  // At the compact square bends, two equally near segments can project
  // to different stations. Use the continuous west grade there, not the
  // competing station, so turns have no step across the full lane.
  if(!near.extension&&near.x<0&&x<-13&&z>106){
    centerY+=(originalProfile(x,z)-centerY)*smooth(106,109,z);
  }
  const charcoal=gradeCharcoalSpur(x,z,gradeShortcut(x,z,ground*(1-cut)+centerY*cut,near.d),near.d);
  const newSurface=gradeKilnReturn(x,z,charcoal,near.d);
  if(tarnBank<=0){
    const h=gradeMeridianBasin(x,z,gradeTarnLanding(x,z,gradeValleyLink(x,z,newSurface,near.d),near.d));
    return z<=367?h:gradeWindSaddle(x,z,h);
  }
  const old=beforeCairnRoads.near(x,z),oldCut=1-smooth(1.4,8.0,old.d);
  const oldY=old.extension?northGrade(old.z):profile(old.x,old.z);
  const oldSurface=ground*(1-oldCut)+oldY*oldCut;
  return gradeTarnLanding(x,z,tarnBank>=1?oldSurface:newSurface+(oldSurface-newSurface)*tarnBank,near.d);
}
export function createNorthDistrict({THREE:T,scene,height,grain,groundSurface}){
  const root=new T.Group();root.name='First north district';scene.add(root);
  const statics=new T.Group();root.add(statics);
  const wide=171,deep=NORTH_TERRAIN_DEPTH,left=-49-28*STEP_X,top=ORCHARD_SEAM_Z,dz=.94;
  const sector=new T.Group();sector.name='Second sector: wooded saddle';root.add(sector);
  const creek=createCreek(T,sector,{height,streamHeight,streamCourse,grade:saddleGrade,grain});
  if(groundSurface)installGroundSurface(creek.fordSurface,groundSurface,'setts');
  createFordGauge(T,sector,{height,grain});
  const valleyLink=new T.Group();valleyLink.name='North district: interior valley link';sector.add(valleyLink);
  createValleyLink(T,valleyLink,{height,grain,roadDistance});
  const kiln=new T.Group();kiln.name='Wooded saddle: abandoned charcoal kiln';sector.add(kiln);
  createCharcoalKiln(T,kiln,{height,grain,roadDistance});
  const tarn=new T.Group();tarn.name='Third sector: slate tarn and aqueduct';root.add(tarn);
  const tarnWater=createSlateTarn(T,tarn,{height,grain});
  createTarnRoadCart(T,tarn,{height,grain});
  createTarnSlateShoulder(T,tarn,{height,grain,distance:roadDistance});
  const landing=new T.Group();landing.name='Slate tarn: north-bank landing';tarn.add(landing);
  const landingSurface=createTarnLanding(T,landing,{height,grain});
  if(groundSurface)installGroundSurface(landingSurface,groundSurface,'setts');
  const tarnSignal=createTarnSignal(T,tarn,{height,grain});
  const cairn=new T.Group();cairn.name='Fourth sector: north slate cut';root.add(cairn);
  createCairnCut(T,cairn,{height,grain});
  installNorthForkBedrock(cairn);
  createCairnDrainageRemnant(T,cairn,{height,grain});
  createSlateQuarry(T,cairn,{height,grain});
  const farFork=new T.Group();farFork.name='Fifth sector: windfall and watch post';root.add(farFork);
  createFarFork(T,farFork,{height,grain});
  createForkPortage(T,farFork,{height,grain});
  const forkBreach=createForkBreach(T,farFork,{height,grain});
  const ridgeLookout=new T.Group();ridgeLookout.name='Sixth sector: high meridian road';root.add(ridgeLookout);
  createRidgeLookout(T,ridgeLookout,{height,grain});
  createRidgeScree(T,ridgeLookout,{height,grain,distance:roadDistance,route:RIDGE_LOOP,clearance:basinTrailDistance});
  const basinSector=new T.Group();basinSector.name='Seventh sector: north meridian basin';root.add(basinSector);
  createMeridianOverlook(T,basinSector,{height,grain});
  const featherMeadow=createMeridianFeatherMeadow(T,basinSector,{height});
  const waystation=new T.Group();waystation.name='Meridian basin: roofless waystation court';basinSector.add(waystation);
  createMeridianWaystation(T,waystation,{height,grain});
  installMeridianMasonryWeathering(waystation);
  const waystationCache=createWaystationCache(T,basinSector,{height,grain});
  const windSaddle=new T.Group();windSaddle.name='Eighth sector: wind saddle pass';root.add(windSaddle);
  createWindSaddle(T,windSaddle,{height,grain});
  createWindSaddleSurveyRemnant(T,windSaddle,{height,grain});
  const windGusts=createWindGusts(T,windSaddle,{height,grain});
  const market=new T.Group();market.name='Village: Well Market Square';root.add(market);
  createVillageMarket(T,market,{height,grain,distance:roadDistance});
  const yards=new T.Group();yards.name='Village: connected working yards';root.add(yards);
  createVillageYards(T,yards,{height,grain,roadDistance});
  const westTerrace=createWestTerrace(T,root,{height,grain});
  const seepNode=new T.Group();root.add(seepNode);
  const forestSeep=createForestSeep(T,seepNode,{height,grain});
  const seepLeaf=new T.Color(0x7c7356),seepWet=new T.Color(0x3c514a);
  const stationSilt=new T.Color(0x93836f),saddleDust=new T.Color(0xa19580);
  const meridianGravel=new T.Color(0x9b917a),basinGrass=new T.Color(0x777b65),basinStone=new T.Color(0x8b948c);
  const valleyRoad=new T.Color(0x967f66),valleyFlint=new T.Color(0x79786a);
  const scrapeFlint=new T.Color(0x737e75),scrapeLoam=new T.Color(0x746e57);
  const bankGravel=new T.Color(0x8c816d), bankDamp=new T.Color(0x676d60);
  const kilnEarth=new T.Color(0x8b7a63),kilnSilt=new T.Color(0x60574b),kilnReturnTint=new T.Color(0x978973);
  const watchDust=new T.Color(0x959380),watchFlint=new T.Color(0x747a6a);
  const quarryDust=new T.Color(0x8f8b7e),portageDust=new T.Color(0x8a806f),portageSlate=new T.Color(0x656e65);
  const yardTint=new T.Color(0x8f836b),yardWarm=new T.Color(0x77674e);
  const c=new T.Color(),soil=new T.Color(0x334336),ridge=new T.Color(0x49575a),pebble=new T.Color(0x666455),sand=new T.Color(0x84735b);
  const upland=new T.Color(0x999683),trackstone=new T.Color(0x9e9482),scree=new T.Color(0xb0ab96),turf=new T.Color(0x837b58);
  const ridgeMicro=createRidgeMicrotexture(T);
  const shadeMeridianScree=createMeridianScreeShade(T);
  function shadeTerrain(x,z,y,color){
    const d=roadDistance(x,z),w=1-smooth(1.40,2.82,d),e=smooth(1.8,13.3,y);
    const cut=.40+.25*Math.sin(x*.954+z*.632)+.21*Math.sin(z*1.69-x*.82);
    color.copy(soil).lerp(ridge,e*.84).lerp(pebble,cut*.28).lerp(sand,w*.86);
    color.multiplyScalar(.81+.22*cut+(1-smooth(1.1,3.8,d))*.05);
    color.lerp(quarryDust,slateQuarryCover(x,z)*smooth(.85,1.65,d)*(.46+.22*cut));
    const seep=forestSeepCover(x,z);
    if(seep>0){
      const variation=.49+.22*Math.sin(x*2.8-z*1.94);
      color.lerp(seepLeaf,seep*variation).lerp(seepWet,seep*(1-variation)*.64);
    }
    const tread=fordGaugeCover(x,z)*smooth(.95,2.0,d);
    if(tread>0)color.lerp(bankGravel,tread*(.49+.23*cut)).lerp(bankDamp,tread*.16);
    const lived=Math.max(yardCover(x,z),westTerraceCover(x,z));
    if(lived>0){
      const dust=.50+.26*Math.sin(x*1.88+z*2.41)+.22*Math.cos(z*2.79-x*2.52);
      color.lerp(yardTint,lived*(.57+.30*dust)).lerp(yardWarm,lived*(1-dust)*.28);
    }
    const workingTrace=charcoalCover(x,z);
    if(workingTrace>0){
      const soilUse=.51+.27*Math.sin(x*1.31+z*2.17)+.21*Math.cos(x*2.47-z*1.46);
      color.lerp(kilnEarth,workingTrace*(.55+.32*soilUse)).lerp(kilnSilt,workingTrace*(1-soilUse)*.26);
    }
    const returnLane=kilnReturnCover(x,z);
    if(returnLane>0)color.lerp(kilnReturnTint,returnLane*(.68+.18*cut));
    const scrape=tarnSlateShoulderCover(x,z,d);
    if(scrape>0){
      const cleavage=smooth(.28,.84,.51+.26*Math.sin(x*.97-z*.62)+.21*Math.cos(z*.53+x*1.28));
      color.lerp(scrapeLoam,scrape*(.24-.16*cleavage)).lerp(scrapeFlint,scrape*(.36+.34*cleavage));
    }
    const hauled=tarnLandingCover(x,z)*smooth(2.18,2.56,y);
    if(hauled>0){
      const density=.56+.23*Math.sin(x*2.17+z*1.3)+.19*Math.cos(z*3.19-x*3.02);
      color.lerp(bankGravel,hauled*(.64+.29*density)).lerp(bankDamp,(1-density)*hauled*.24);
    }
    const traveled=valleyLinkCover(x,z);
    if(traveled>0){
      const grainMix=.50+.24*Math.sin(x*1.75+z*2.10)+.22*Math.cos(x*3.10-z*2.43);
      color.lerp(valleyRoad,traveled*(.75+.22*grainMix)).lerp(valleyFlint,traveled*(1-grainMix)*.32);
    }
    const meadow=smooth(127,145,z)*(1-w*.90);
    color.lerp(soil,meadow*.47);
    const portage=forkPortageCover(x,z)*smooth(.95,1.86,d);
    if(portage>0)color.lerp(portageDust,portage*(.57+.25*cut)).lerp(portageSlate,portage*(1-cut)*.21);
    const court=watchPostCover(x,z)*smooth(.95,1.81,d);
    if(court>0)color.lerp(watchDust,court*(.53+.26*cut)).lerp(watchFlint,court*(1-cut)*.21);
    const airy=smooth(282,298,z);
    color.lerp(upland,airy*(.73-.21*w));
    color.lerp(trackstone,airy*w*.48);
    // Broken seams follow the crest slope, not a uniform checker of
    // rocks. Keep the established ribbon tint at the walking centre.
    const rim=smooth(281,288,z)*smooth(1.20,2.45,d)*(1-smooth(17,29,d));
    const strata=.49+.23*Math.sin(x*.62+z*.77+1.8*Math.sin(z*.19))+.18*Math.sin(x*2.11-z*1.13);
    color.lerp(scree,rim*smooth(.52,.86,strata)*.40);
    color.lerp(turf,rim*(1-smooth(.21,.49,strata))*.28);
    if(z>301){
      const apron=basinPathCover(x,z);
      const grass=smooth(309.0,329,z)*(1-apron)*(.60+.19*Math.cos(x*.19-z*.12)+.10*Math.sin(z*.25+x*.21));
      color.lerp(basinGrass,grass*.77).lerp(basinStone,grass*.19).lerp(meridianGravel,apron*(.65+.24*cut));
      const yard=meridianWaystationCover(x,z);
      if(yard>0)color.lerp(stationSilt,yard*(.61+.26*cut));
      const through=windSaddleCover(x,z);
      if(through>0)color.lerp(saddleDust,through*(.61+.24*cut));
      shadeMeridianScree(x,z,y,color);
    }
  }
  const terrainMaterial=installVillageGround(installRidgeSurface(new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.91}),ridgeMicro),ridgeMicro);
  if(groundSurface)installGroundSurface(terrainMaterial,groundSurface,'terrain');
  installDyersCourtPaving(terrainMaterial,westTerrace);
  installNorthForkMineralFace(terrainMaterial);
  const terrain=createTerrainTiles(T,statics,{
    left,top,dx:STEP_X,dz,xSegments:wide,zSegments:deep,rows:NORTH_TERRAIN_ROWS,height,material:terrainMaterial,shade:shadeTerrain
  });
  const northHorizon=createNorthHorizon(T,{height,shade:shadeTerrain,material:terrainMaterial,left,dx:STEP_X,xSegments:wide,seamZ:top+deep*dz});
  root.add(northHorizon);
  const staticBounds=[northHorizon];
  // Road ribbons follow the exact same height function and fade into the
  // coarse terrain color. At the junction faded edges can overlap harmlessly.
  const rp=[],rc=[],ruv=[],ri=[];
  for(let arm=0;arm<=ROUTES.length+4;arm++){
    const valley=arm===ROUTES.length,meridian=arm===ROUTES.length+1,station=arm===ROUTES.length+2,wind=arm===ROUTES.length+3,kilnLoop=arm===ROUTES.length+4;
    const route=kilnLoop?KILN_RETURN_TRAIL:wind?WIND_SADDLE_TRAIL:station?MERIDIAN_WAYSTATION_TRAIL:meridian?MERIDIAN_BASIN_TRAIL:valley?VALLEY_LINK:ROUTES[arm],samples=[];
    for(let j=0;j+1<route.length;j++){
      const a=route[j],b=route[j+1],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.69);
      for(let i=0;i<n;i++){const t=i/n;samples.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    }
    samples.push(route.at(-1));
    const n=samples.length,base=rp.length/3;
    for(let i=0;i<n;i++){
      const [x,z]=samples[i],a=samples[Math.max(0,i-1)],b=samples[Math.min(n-1,i+1)];
      const d=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/d,nz=-(b[0]-a[0])/d;
      const width=kilnLoop?1.43:wind?1.72:station?1.38:meridian?1.86:valley?1.71:arm===0?2.6:arm===3?1.94:arm===6?2.38:arm>=4?2.16:2.37;
      // The substrate already carries the continuous road color. Fade both
      // ends of the layered ribbons along the two playable connections.
      const featherStart=arm===6||valley||meridian||station||wind||kilnLoop?smooth(0,1.85,Math.hypot(x-route[0][0],z-route[0][1])):1;
      const end=route.at(-1);
      const featherEnd=arm>=4?smooth(0,1.85,Math.hypot(x-end[0],z-end[1])):1;
      for(let k=0;k<7;k++){
        const lateral=(k-3)/3,edge=1-smooth(.51,1,Math.abs(lateral));
        const qx=x+nx*lateral*(width+.14*Math.sin(z*.58+arm*2)),qz=z+nz*lateral*width;
        c.setHex(kilnLoop?0x96876e:wind?0x9e927a:station?0xa2947d:meridian?0xa0957f:valley?0x9a886f:arm===6?0xa09682:arm===5?0x8a816e:arm===4?0x767762:arm===2?0x82766a:0x8a765f).lerp(pebble,Math.abs(lateral)*.16);
        c.multiplyScalar(.84+.075*Math.sin(qx*.81+qz*1.66)+.07*Math.cos(qx*2.7-qz*1.1));
        rp.push(qx,height(qx,qz)+.008,qz);rc.push(c.r,c.g,c.b,edge*.79*featherStart*featherEnd);ruv.push(qx*.91,qz*.91);
        if(i<n-1&&k<6){const a=base+i*7+k,b=a+7;ri.push(a,b,a+1,a+1,b,b+1);}
      }
    }
  }
  const roadG=new T.BufferGeometry();roadG.setAttribute('position',new T.Float32BufferAttribute(rp,3));roadG.setAttribute('color',new T.Float32BufferAttribute(rc,4));roadG.setAttribute('uv',new T.Float32BufferAttribute(ruv,2));roadG.setIndex(ri);roadG.computeVertexNormals();
  const roadMaterial=installVillageGround(installRidgeSurface(new T.MeshStandardMaterial({vertexColors:true,map:grain,transparent:true,depthWrite:false,side:T.FrontSide,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1}),ridgeMicro,true),ridgeMicro,true);
  if(groundSurface)installGroundSurface(roadMaterial,groundSurface,'road');
  // Make the back sheet first so Three's stable transparent sort keeps
  // its original back-then-front order at the shared depth and order.
  const roadBack=new T.Mesh(orderedRoadBack(T,roadG),roadMaterial),road=new T.Mesh(roadG,roadMaterial);
  roadBack.name='District: road ribbon back faces';road.name='District: road ribbons';
  for(const sheet of [roadBack,road]){
    sheet.receiveShadow=true;sheet.renderOrder=1;statics.add(sheet);installRoadRibbonClip(T,sheet);
  }
  const box=new T.BoxGeometry(1,1,1),stem=new T.CylinderGeometry(.60,1,1,7),boulder=new T.IcosahedronGeometry(1,1);
  const sample=(seed)=>{let a=seed;return()=>((a=Math.imul(1664525,a)+1013904223|0)>>>0)/4294967296;};
  const plantRng=sample(0x462100);
  const q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),m=new T.Matrix4();
  const terrainMat=(props)=>new T.MeshStandardMaterial(props);
  const natural=terrainMat({color:0xffffff,map:grain,roughness:.94});
  const roofMat=terrainMat({color:0xffffff,map:grain,roughness:.85});
  const stone=terrainMat({color:0xffffff,map:grain,roughness:.94});
  const timberShell=createVillageTimberShell(T);
  const lodgeWalls=terrainMat({color:0xffffff,map:timberShell.map,roughness:natural.roughness});
  const lodgeFooting=terrainMat({color:0xffffff,map:timberShell.map,roughness:stone.roughness});
  const warmGlow=terrainMat({color:0xffb368,emissive:0xf99738,emissiveIntensity:.67,roughness:.69});
  const boughs=createPineBoughs(T);
  const creekCrowns=new T.Group();creekCrowns.name='Ford: open layered bank crowns';sector.add(creekCrowns);
  const creekPines=createFordPines(T,creekCrowns,boughs.material);
  const windbreak=new T.Group();windbreak.name='Meridian basin: sparse ridge pines';basinSector.add(windbreak);
  const basinPines=createTarnGrove(T,windbreak,{height,grain,needles:boughs.material});
  for(const [i,[x,z,H]] of [[8.45,316.8,5.2],[24.7,320.5,4.65],[26.15,328.7,5.33],
    [8.75,333.57,5.42],[7.45,335.23,4.52],[25.9,340.43,5.6],[20.9,348.2,4.6],
    [1.93,348.01,5.24],[.35,351.74,4.1],[16.74,355.8,4.3],[18.26,357.28,3.72]].entries()){
    if(basinTrailDistance(x,z)>4.4)basinPines.add(x,z,H,3301+i);
  }
  basinPines.finish();
  const pineGeometry=(()=>{
    const xyz=[],idx=[];
    const n=11,tip=2*n;
    for(let j=0;j<2;j++)for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2,v=1+.13*Math.sin(i*5.74)+.09*Math.cos(i*2.33);
      xyz.push(Math.sin(a)*v*(j?.56:1),j?.50:.06*Math.sin(i*2.7),Math.cos(a)*v*(j?.56:1));
    }
    xyz.push(.08,1.06,-.09);
    for(let i=0;i<n;i++){const u=(i+1)%n,k=i+n,v=u+n;idx.push(i,u,k,k,u,v,k,v,tip);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();return g;
  })();
  const roofG=villageSlateRoof(T);
  const kilnPines=new T.Group();kilnPines.name='Charcoal spur: retained pine crowns';sector.add(kilnPines);
  const zones={kilnPines,lodge:new T.Group(),ridge:new T.Group(),forest:new T.Group(),saddle:sector,tarn,cairn,farFork};
  createEasternRoadCut(T,zones.forest,{height,grain,distance:roadDistance});
  for(const z of Object.values(zones))if(z!==sector&&z!==tarn&&z!==cairn&&z!==farFork&&z!==kilnPines)root.add(z);
  const villageCrownGroup=new T.Group();villageCrownGroup.name='Village approach: feathered fir canopy';zones.lodge.add(villageCrownGroup);
  const villageCanopy=createVillageCanopy(T,villageCrownGroup,boughs.material);
  const northTarnGroup=new T.Group();northTarnGroup.name='North tarn road: feathered fir crowns';tarn.add(northTarnGroup);
  const northTarnCanopy=createNorthTarnRoadCanopy(T,northTarnGroup,boughs.material);
  const marketCrownGroup=new T.Group();marketCrownGroup.name='Market north: windswept fir frame';zones.lodge.add(marketCrownGroup);
  const marketCrown=createMarketCanopyFrame(T,marketCrownGroup,boughs.material);
  const batches=new Map();
  function add(zone,key,g,mat,x,y,z,sx,sy,sz,color=0xffffff,ry=0,rx=0,rz=0,rootDepth=0){
    let k=zone+':'+key,b=batches.get(k);if(!b){b={zone,key,g,mat,a:[]};batches.set(k,b);}
    q.setFromEuler(new T.Euler(rx,ry,rz));m.compose(p.set(x,y,z),q,s.set(sx,sy,sz));
    if(rootDepth>0){
      // Grow the base along the trunk's existing lean. Local y=+.5
      // stays fixed, so the crown and the upper attachment do not move.
      const e=m.elements,ratio=rootDepth/sy;
      for(let i=0;i<3;i++){e[12+i]-=e[4+i]*ratio*.5;e[4+i]*=1+ratio;}
    }
    b.a.push([m.clone(),new T.Color(color)]);
  }
  function frostPine(zone,x,z,H,index){
    // This walking link was graded after the original forest placement.
    // Keep the few stems in its wheel strip out of the playable view,
    // including on the reverse approach. Consume the same plant stream.
    if((zone==='lodge'||zone==='ridge'||zone==='saddle')&&
      x>-15&&x<14.2&&z>120.1&&z<144&&valleyLinkDistance(x,z)<2.50){
      for(let k=0;k<5;k++)plantRng();
      return;
    }
    const stand=zone==='forest'||zone==='lodge'?westVillageStand(x,z):null;
    // Preserve original batch/canopy membership at its generated site.
    const stockVillage=stand&&zone==='lodge'?fitsVillageCanopy(x,z,roadDistance(x,z)):null;
    if(stand){x=stand[2];z=stand[3];H*=stand[4];}
    const y=height(x,z),r=.12+H*.027,turn=plantRng()*6.28+(stand?.[7]??0);
    // The steep upper cut can expose the downhill part of a flat cap,
    // especially in the coarse tiles. Seat this existing stand deeper,
    // without any new root meshes, crown movement or collision.
    const rootDepth=zone==='ridge'&&z>83&&z<127&&districtRoadDistance(x,z)<10
      ?Math.min(.88,.13+2.65*r):0;
    add(zone,'Pine trunks',stem,natural,x,y+H*.43-(stand ? .032 : 0),z,r,H*.86,r,0x493d33,turn,.035*Math.sin(index),0,rootDepth);
    if(zone==='tarn'&&fitsNorthTarnRoadCanopy(x,z,0)){
      const d=districtRoadDistance(x,z);
      if(fitsNorthTarnRoadCanopy(x,z,d)){
        for(let i=0;i<4;i++)plantRng();
        northTarnCanopy.add(x,y,z,H,turn,index,d);
        return;
      }
    }
    if(zone==='lodge'&&z>=123.35&&z<=131.7&&fitsMarketCanopyFrame(x,z,districtRoadDistance(x,z))){
      for(let i=0;i<4;i++)plantRng();
      marketCrown.add(x,y,z,H,turn,index);
      return;
    }
    // Keep the kiln's existing boughs and every already-authored trunk.
    const kilnFrame=zone==='saddle'&&x>-.4&&x<10.5&&z>156.8&&z<168.7;
    if(zone==='lodge'&&(stockVillage??fitsVillageCanopy(x,z,roadDistance(x,z)))){
      for(let i=0;i<4;i++)plantRng();
      villageCanopy.add(x,y,z,H,turn,index);
      return;
    }
    if(zone==='saddle'&&!kilnFrame&&fitsFordPines(x,z)){
      for(let i=0;i<4;i++)plantRng();  // keep the stock seed stream exact
      creekPines.add(x,y,z,H,turn,index);
      return;
    }
    const nearer=kilnFrame||zone==='forest'||zone==='lodge'||zone==='ridge'||zone==='cairn'||zone==='farFork';
    for(let i=0;i<4;i++){
      const f=i/4,rad=H*(.298-.172*f)*(1+plantRng()*.16),py=y+H*(.30+.162*i);
      add(kilnFrame?'kilnPines':zone,'Pine branches',nearer?boughs.geometry:pineGeometry,nearer?boughs.material:natural,x+Math.sin(i+index)*.095*H,py,z+Math.sin(i*2.1+index)*.06*H,rad*(stand?.[5]??1),H*(.34-.083*f),rad*(stand?.[6]??1), [0x324b42,0x40594c,0x47614f,0x527058][i],turn+i*.81);
    }
  }
  const nearestSettlement=(x,z)=>Math.hypot(x+25,z-87);
  const opening=(x,z)=>(z>113&&(roadDistance(x,z)<4.7
    || (z<134&&x>24&&x<44&&Math.abs(x-36)<(z-113)*.62)))
    || (x<-13&&z>85&&z<132&&(roadDistance(x,z)<4.6||Math.hypot(x-MARKET_WELL.x,z-MARKET_WELL.z)<8.2));
  for(let i=0;i<550;i++){
    const x=(plantRng()-.5)*126,z=49+plantRng()*92;
    if(z<50||roadNear(x,z,true).d<3.6||nearestSettlement(x,z)<12||Math.hypot(x-25,z-90)<10)continue;
    const side=Math.floor(plantRng()*3),g=z<73?'forest':x>2?'ridge':'lodge',H=3.75+4.6*plantRng()+side*.28;
    if(!opening(x,z))frostPine(g,x,z,H,i);
    else for(let j=0;j<5;j++)plantRng(); // preserve the seed stream for all other trees
    if(i%7===0){
      const h=height(x,z),rad=.24+plantRng()*1.1;
      const angle=plantRng()*6.28;if(!opening(x,z))add(g,'Glacial erratics',boulder,stone,x,h+.28*rad,z,rad,.59*rad,rad,0x4e5d5e,angle,.1);
    }
  }
  for(const [x,z,H] of [[-.4,67,5.1],[-3.2,72,5.5],[4.7,61,4.4],[-6.5,58,5.6],[7.3,56,7.2],[16.5,71,6.0],[-16.4,69,6.2]])if(roadDistance(x,z)>3)frostPine('forest',x,z,H,x+z);
  const saddleRng=sample(0x836053);
  for(let i=0;i<135;i++){
    const x=-43+saddleRng()*91,z=134+saddleRng()*42,H=3.85+saddleRng()*5.04;
    if(roadDistance(x,z)<4.25||Math.abs(z-streamCourse(x))<4.0)continue;
    frostPine('saddle',x,z,H,i+75);
  }
  for(const [x,z,H] of [[11,146,6.15],[25,146,7.5],[23.8,157,6.30],[9.5,157.5,5.8],[4.8,163,6.7],[16.5,168,6.0],[-.25,168.8,8.2],[14.5,137,6.3],[29.5,142,7.2]]){
    if(roadDistance(x,z)>3.4)frostPine('saddle',x,z,H,x+z);
  }
  const creekStone=kilnBankStone(T),creekSlate=terrainMat({color:0xffffff,map:kilnSlateMap(T),roughness:.94});
  for(const [x,z,r] of [[12.1,148.5,.57],[23.5,153.9,.94],[24.7,156,1.04],[10.2,156.4,1.12],[5.0,161.5,1.38],[17.8,166.1,.83],[1.7,169,1.31]]){
    const y=height(x,z);
    add('saddle','Creek-bank glacial scars',creekStone,creekSlate,x,y+.22*r,z,r,.60*r,r*.97,0x63706c,x*.31,.22,-.19);
  }
  creekPines.finish();
  // Smaller woodland drifts near the basin. The meadows leading to the
  // arch and the water remain open so the hero and destination read at once.
  const tarnGrove=new T.Group();tarnGrove.name='Slate tarn: wind-shaped shoreline grove';tarn.add(tarnGrove);
  const grove=createTarnGrove(T,tarnGrove,{height,grain,needles:boughs.material});
  const tarnRng=sample(0x726400),pt=SLATE_TARN;
  for(let i=0;i<153;i++){
    const x=-49+tarnRng()*99,z=177+tarnRng()*63,h=3.9+tarnRng()*4.92;
    const bowl=Math.hypot((x-pt.x)/pt.rx,(z-pt.z)/pt.rz);
    if(beforeCairnRoads.near(x,z).d<4.9||bowl<1.24||Math.hypot(x+9.2,z-207)<10.4)continue;
    if(roadDistance(x,z)<4.9){for(let j=0;j<5;j++)plantRng();continue;}
    if(fitsTarnGrove(x,z)){
      grove.add(x,z,h,334+i);
      for(let j=0;j<5;j++)plantRng();
    }else frostPine('tarn',x,z,h,334+i);
  }
  grove.finish();
  northTarnCanopy.finish();
  const shoreRockName='Slate tarn: shore outcrops',shoreBed=new T.Matrix4();
  for(const [x,z,w,h,d] of [[-22,181,5,2.8,3.6],[16.5,185,3.3,3.1,3.4],[-25.9,195,4.2,1.9,4.1],[3,207,3.5,2.6,4.0],[-36.5,214,5.7,3.8,4.7],[-14.3,227,6.9,4.2,4.6],[7.7,219,4.2,2.7,3.1]]){
    const y=height(x,z);
    add('tarn',shoreRockName,boulder,stone,x,y+h*.19,z,w,h,d,0x68746e,z*.121,.29,-.26);
    add('tarn',shoreRockName,boulder,stone,x+w*.27,y+h*.05,z+d*.35,w*.77,h*.53,d*.67,0x4f5e5b,z*.15,.12,.13);
    // Lower the two tall silhouettes into broad, offset shelves. Each
    // fitted volume remains inside its old rock, in the same terrain batch.
    const pair=x===-36.5&&z===214?[[.84,.49,.86,-.21],[.83,.53,.79,-.17]]:
      x===-14.3&&z===227?[[.77,.36,.82,-.40],[.74,.44,.80,-.34]]:null;
    if(pair){
      const rocks=batches.get('tarn:'+shoreRockName).a;
      for(let i=0;i<2;i++){
        const [a,b,c,y]=pair[i];
        rocks[rocks.length-2+i][0].multiply(shoreBed.makeScale(a,b,c).setPosition(0,y,0));
      }
    }
  }
  for(const [x,z,H] of [[-12,229,5.3],[6.9,229,6.7],[-10,234,6.6],[-17,236,7.2],
    [12.3,231,6.7],[18.4,238,7.5],[-13.4,243,6.8],[-10.9,248,6.1],[-11.8,260,7.9],
    [17.4,247,6.1],[20.2,256,7.5],[21.8,263,6.9],[-10.4,269,7.1],[-17.3,271,8.2],[13.5,269,6.9]]){
    if(roadDistance(x,z)>5.4)frostPine('cairn',x,z,H,x+z+100);
  }
  for(const [x,z,H] of [[-11.7,262.1,7.3],[-14.1,266,9.25],[-19.8,270.7,8.1],[-23.4,272.3,8.5],
    [-24.4,267.8,7.8],[-27.8,273.6,9.4],[-28.7,283.2,8.6],[-10.9,282,6.7],[-12.3,286.1,7.1],[-22.4,286.5,7.0],
    [16.8,262.8,6.4],[24.2,267.1,6.5],[33.9,272.2,7.6],[36.5,279.6,6.4],[18.8,285.2,8.3]]){
    if(priorForkRoads.near(x,z).d>4.9)frostPine('farFork',x,z,H,x-z+100);
  }
  villageCanopy.finish();
  marketCrown.finish();
  function house(x,z,w,d,h,col,turn=0){
    const y=height(x,z), V=(u,v)=>[x+Math.cos(turn)*u+Math.sin(turn)*v,z-Math.sin(turn)*u+Math.cos(turn)*v];
    const [X,Z]=V(0,-d*.5-.024);
    add('lodge','Farmstead footings',timberShell.footing,lodgeFooting,x,y-.10,z,w*LODGE_FOOTING_SCALE[0],.58,d*LODGE_FOOTING_SCALE[1],0x585752,turn);
    add('lodge','Timber lodges',timberShell.walls,lodgeWalls,x,y+h*.5,z,w,h,d,col,turn);
    add('lodge','Steep slate roofs',roofG,roofMat,x,y+h-.02,z,w,h*.88,d,
      x<-35.0?0x48504d:x<-27?0x465764:0x3f4e59,turn);
    const [cx,cz]=V(w*.21,d*.18);
    add('lodge','Slate chimney stacks',box,stone,cx,y+h*1.24,cz,.54,1.45,.63,0x5a5650,turn);
    if(x===DISTRICT_HOUSES[0][0]&&z===DISTRICT_HOUSES[0][1]){
      createFarmsteadEntry(T,zones.lodge,{height,grain,spec:DISTRICT_HOUSES[0]});
      return;
    }
    if(x===DISTRICT_HOUSES[1][0]&&z===DISTRICT_HOUSES[1][1]){
      createJoinerLodge(T,zones.lodge,{height,grain,spec:DISTRICT_HOUSES[1]});
      return;
    }
    add('lodge','Timber braces',box,natural,X,y+h*.37,Z,w*.15,h*.75,.08,0x3c332e,turn);
    for(const k of [-1,1]){
      const [xx,zz]=V(k*w*.27,-d*.5-.043);
      add('lodge','Window hollows',box,natural,xx,y+h*.54,zz,w*.19,h*.27,.065,0x352e29,turn);
      add('lodge','Firelit windows',box,warmGlow,xx,y+h*.54,zz,w*.126,h*.195,.091,0xffffff,turn);
    }
    for(const k of [-1,1]){
      const [xx,zz]=V(k*w*.469,-d*.5-.063);
      add('lodge','Timber braces',box,natural,xx,y+h*.50,zz,.136,h,.14,0x3c342b,turn);
    }
  }
  for(const spec of DISTRICT_HOUSES)house(...spec);
  createDryStoneBoundary(T,zones.lodge,{height,roadDistance,grain});
  // The pass has a different silhouette from the farm: layered grey faults,
  // a standing waystone and a clearly visible gap between the rocky flanks.
  createEastPassShelf(T,zones.ridge,{height,grain});
  createEastPassRevetment(T,zones.ridge,{height,shade:shadeTerrain,material:terrainMaterial});
  for(const [x,z,w,h,l,face=-1] of [[44.7,103,5.9,10,5.5,1],[52.3,119,7.1,15,8.9,1],[54.3,109,8.4,17,9.4,1]]){
    const y=height(x,z);
    add('ridge','Layered pass crags',boulder,stone,x,y+h*.43,z,w,h*.62,l,0x536268,.35,.12,-.33);
    // East-facing splinters open away from the path, leaving room for
    // the trailing camera as it follows the curve to the upper road.
    const brokenFaceX=x+face*w*.53;
    add('ridge','Layered pass crags',boulder,stone,brokenFaceX,y+h*.17,z+l*.18,w*.63,h*.36,l*.72,0x47545a,-.63,-.31,.15);
  }
  for(const [x,z,h] of [[12.0,78.4,1.17],[18.3,86.15,1.30],[-2.5,62.0,1.03],[3.07,60.1,1.34]]){
    if(roadDistance(x,z)<2.25)continue;
    add(z<70?'forest':'ridge','Standing waystones',boulder,stone,x,height(x,z)+h*.46,z,.28,h*.65,.31,0x88918b,.41,.08,.19);
  }
  // Low, partly buried retaining stones pick out the outer lip of the overlook
  // and leave the walkable road clear, with an old survey stone at its western end.
  for(const [x,z] of [[41.8,123.55],[40.55,124.05],[38.88,124.18],[36.83,124.18],[35.30,124.16],[32.86,123.95],[31.63,123.58]]){
    if(roadDistance(x,z)<2.4)continue;
    const y=height(x,z),a=.04*Math.sin(x*2.7),w=.40+.11*Math.cos(x*.6);
    add('ridge','Weathered overlook coping',boulder,stone,x,y+.09,z,w,.23+a,.33,0x68726e,x*1.38,.22,a);
  }
  const sx=24.35,sz=121.35,sy=height(sx,sz);
  add('ridge','Old survey stone',boulder,stone,sx,sy+.39,sz,.52,.64,.39,0x78827a,.29,.16,-.15);
  add('ridge','Old survey stone',boulder,stone,sx+.24,sy+.12,sz-.16,.67,.25,.48,0x646d58,.50,.35,.13);
  // A broken western escarpment replaces the two rounded silhouettes.
  // The low apron is buried; every summit falls back into one continuous
  // slope, including when looked back at from below the pass.
  const westEscarpment=(()=>{
    const cross=[-1,-.72,-.44,-.19,.04,.20,.39,.62,.80,1];
    const rows=[[-1,-.15],[-.73,.15],[-.35,.48],[.02,1],[.31,.61],[.70,.23],[1,-.15]];
    const p=[],uv=[],idx=[];
    for(const [x,z,w,h,l,yaw,crest] of [
      [-71,153,27,18.5,9,1.52,[0,.21,.39,.73,.58,.95,.79,.47,.42,0]],
      [-78,255,36,23,13,-1.36,[0,.26,.46,.54,.66,.73,.94,.71,.30,0]],
    ]){
      const a=Math.cos(yaw),b=Math.sin(yaw),base=p.length/3;
      const foot=height(x,z)-.65;
      for(const [j,[v,f]] of rows.entries())for(let i=0;i<cross.length;i++){
        const u=cross[i]+.061*Math.sin(j*.74)*Math.sin(i*Math.PI/(cross.length-1));
        const X=x+a*w*u+b*l*v,Z=z-b*w*u+a*l*v;
        const rib=(f>0&&f<.99)?(.035*Math.sin(i*3.4+j*2.1))*(1-cross[i]**2):0;
        // Place the edges under the corresponding terrain, not a single
        // plane at the summit's base. This closes up the skirt's low ends.
        const bed=height(X,Z)-1.65;
        const y=f<0||i===0||i===cross.length-1?bed:bed+(foot+h*crest[i]-bed)*f+h*rib;
        p.push(X,y,Z);uv.push(u*4+y*.05,v*3+y*.1);
      }
      const n=cross.length;
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){
        const a=base+j*n+i,b=a+n;
        if((i+j)&1)idx.push(a,b,b+1,a,b+1,a+1);
        else idx.push(a,b,a+1,a+1,b,b+1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();return g;
  })();
  add('ridge','Western escarpment',westEscarpment,stone,0,0,0,1,1,1,0x526877);
  // Grounded open ridges, not rocks suspended beyond the coarse ground's end.
  // The profile is deliberately asymmetric; the skirts extend downward into
  // the basin so it never shows pale sky between a mountain and its footing.
  const farRidge=(()=>{
    const pos=[],ind=[],uv=[],nx=12,nz=6;
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const x=i/nx*2-1,z=j/nz*2-1;
      const crest=.48*Math.exp(-((x+.36)**2)*12)+.82*Math.exp(-((x-.09)**2)*17)+.53*Math.exp(-((x-.53)**2)*24);
      const fold=Math.max(0,1-Math.abs(z+.12*Math.sin(4.3*x))**1.18);
      const wing=clamp(1-Math.abs(x)**3)*clamp(1-Math.abs(z)**3);
      pos.push(x,crest*fold*wing+.065*Math.sin(i*2.15+j*1.89)*wing,z);uv.push(i/nx,j/nz);
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const a=j*(nx+1)+i,b=a+nx+1;
      if((i+j)%2)ind.push(a,b,b+1,a,b+1,a+1);else ind.push(a,b,a+1,a+1,b,b+1);
    }
    const rim=[];
    for(let i=0;i<=nx;i++)rim.push(i);
    for(let j=1;j<=nz;j++)rim.push(j*(nx+1)+nx);
    for(let i=nx-1;i>=0;i--)rim.push(nz*(nx+1)+i);
    for(let j=nz-1;j>0;j--)rim.push(j*(nx+1));
    const base=pos.length/3;
    for(const k of rim){pos.push(pos[k*3],-1.42,pos[k*3+2]);uv.push(uv[k*2],uv[k*2+1]);}
    for(let j=0;j<rim.length;j++){const k=(j+1)%rim.length;ind.push(rim[j],rim[k],base+j,rim[k],base+k,base+j);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;
  })();
  for(const [x,z,w,h,l,y,t,col] of [
    [65,185,12,21,13,11,.14,0x627984],[76,164,16,27,16,15,-.45,0x4f6473],[79,146,13,31,14,16,.18,0x4b626f]
  ]){
    add('ridge','Distant layered skyline',farRidge,stone,x,y,z,w,h,l,col,t);
  }
  for(const b of batches.values()){
    const mesh=new T.InstancedMesh(b.g,b.mat,b.a.length);mesh.name=b.key;mesh.receiveShadow=true;
    for(let i=0;i<b.a.length;i++){mesh.setMatrixAt(i,b.a[i][0]);mesh.setColorAt(i,b.a[i][1]);}
    zones[b.zone].add(mesh);
    if(b.zone==='lodge'&&b.key==='Pine branches')installLodgeCrownSubsets(T,scene,mesh);
    if((b.zone==='forest'||b.zone==='ridge'||b.zone==='saddle'||b.zone==='tarn')&&
      (b.key==='Pine branches'||b.key==='Pine trunks'))staticBounds.push(mesh);
  }
  installDistrictStaticBounds(T,scene,staticBounds);
  // This milestone is a *fixed* district. Rendering batches are toggled at
  // coarse regional thresholds; no streamed kilometer-level world exists yet.
  function update(player,t=0){
    terrain.update(player);
    if(!player)return;
    const {x,z}=player;
    root.visible=z>=31.3;
    zones.forest.visible=z<=112;
    seepNode.visible=z>=45&&z<=105&&x>=-12&&x<=39;
    if(seepNode.visible)forestSeep.update(t);
    zones.lodge.visible=z>41&&x<24;
    zones.ridge.visible=z>43&&x>-45;
    sector.visible=z>=103;
    if(sector.visible)creek.update(t);
    tarn.visible=z>=155;
    if(tarn.visible)tarnWater.update(t);
    cairn.visible=z>=190;
    farFork.visible=z>=231;
    ridgeLookout.visible=z>=255;
    basinSector.visible=z>=282;
    if(basinSector.visible)featherMeadow.update(t);
    westTerrace.visible=x<6&&z>=66&&z<=151;
    market.visible=x<8&&z>=72&&z<=164;
  }
  return {group:root,update,tarnSignal,forkBreach,waystationCache,windGusts,lodStats:terrain.stats,terrain,contactReceivers:[terrain.coarseMesh.material,road.material]};
}

