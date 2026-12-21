// A sheltered stand leads off the western fork into the village opening.
// Select existing roots exactly: reuse their trunk and full needle-card
// topology, not a clone of the whole forest or a new canopy variant.
const STAND=[
  // original X/Z, new X/Z, height, lateral spread, axial spread, clocking
  [-10.149,63.946,-10.50,64.00,1.29,1.05,.88,.27],
  [-13.258,66.706,-14.52,66.44,1.14,.93,1.04,-.23],
  [-16.400,69.000,-17.28,68.55,1.24,1.02,.91,-.31],
  [-17.678,65.095,-17.78,64.60,.82,1.08,.91,.69],
  [-18.073,66.788,-19.60,66.90,.91,1.08,.98,-.42],
  [-3.200,72.000,-4.48,73.00,1.14,1.07,.94,.38],
  [-11.393,81.207,-10.84,81.80,1.38,1.00,1.00,.10],
  [-12.101,81.475,-8.55,84.60,.84,1.00,1.00,-.42],
  [-25.218,74.363,-22.25,73.42,.86,1.00,1.00,.31],
];
export function westVillageStand(x,z){
  if(x< -25.3||x> -3.1||z<63.9||z>81.6)return null;
  return STAND.find(([u,v])=>Math.abs(x-u)<.0016&&Math.abs(z-v)<.0016)??null;
}
