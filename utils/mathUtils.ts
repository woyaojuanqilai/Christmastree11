
import { SETTINGS } from '../constants';

export const generateRandomInSphere = (radius: number): [number, number, number] => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = radius * Math.cbrt(Math.random());
  
  return [
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi)
  ];
};

export const generateInTreeCone = (height: number, radius: number): [number, number, number] => {
  // Conical volume sampling
  const h = Math.random(); // vertical ratio
  const rAtH = h * radius;
  const angle = Math.random() * 2 * Math.PI;
  const dist = Math.sqrt(Math.random()) * rAtH;
  
  return [
    dist * Math.cos(angle),
    (1 - h) * height - height / 2, // Center tree around Y=0 or offset
    dist * Math.sin(angle)
  ];
};

export const generateOnTreeSurface = (height: number, radius: number): [number, number, number] => {
  const h = Math.random();
  const rAtH = h * radius;
  const angle = Math.random() * 2 * Math.PI;
  
  return [
    rAtH * Math.cos(angle),
    (1 - h) * height - height / 2,
    rAtH * Math.sin(angle)
  ];
};
