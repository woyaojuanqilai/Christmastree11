
export enum TreeMorphState {
  SCATTERED = 'SCATTERED',
  TREE_SHAPE = 'TREE_SHAPE'
}

export interface DualPositionData {
  scatterPosition: [number, number, number];
  treePosition: [number, number, number];
  weight: number; // For varying physics/interpolation speed
}

export enum OrnamentType {
  HEAVY = 'HEAVY', // Gift boxes
  LIGHT = 'LIGHT', // Metallic balls
  ULTRA_LIGHT = 'ULTRA_LIGHT' // Stars/Lights
}
