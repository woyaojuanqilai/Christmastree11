
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SETTINGS, COLORS } from '../constants';
import { generateRandomInSphere, generateInTreeCone } from '../utils/mathUtils';

// Fix: Aliasing R3F intrinsic elements to bypass JSX.IntrinsicElements errors
const Points = 'points' as any;
const BufferGeometry = 'bufferGeometry' as any;
const BufferAttribute = 'bufferAttribute' as any;
const ShaderMaterial = 'shaderMaterial' as any;

const foliageVertexShader = `
  uniform float uTime;
  uniform float uProgress;
  
  attribute vec3 aScatterPos;
  attribute vec3 aTreePos;
  attribute float aSize;
  attribute float aWeight;

  varying float vGlow;
  varying vec3 vPos;

  void main() {
    // Interpolate between positions based on global progress
    // We add some non-linear delay based on weight to make it organic
    float delay = aWeight * 0.3;
    float t = clamp((uProgress - delay) / (1.0 - delay), 0.0, 1.0);
    // Smoothstep for elegant ease-in-out
    t = smoothstep(0.0, 1.0, t);
    
    vec3 mixedPos = mix(aScatterPos, aTreePos, t);
    
    // Add breathing animation
    float breathing = sin(uTime * 0.8 + aWeight * 10.0) * 0.05;
    mixedPos += breathing * normalize(mixedPos);

    vec4 mvPosition = modelViewMatrix * vec4(mixedPos, 1.0);
    gl_PointSize = aSize * (300.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
    
    vPos = mixedPos;
    vGlow = (1.0 - t) * 0.5 + 0.5; // Brighter when forming
  }
`;

const foliageFragmentShader = `
  varying float vGlow;
  varying vec3 vPos;
  
  void main() {
    float dist = distance(gl_PointCoord, vec2(0.5));
    if (dist > 0.5) discard;
    
    // Emerald green core
    vec3 emerald = vec3(0.02, 0.3, 0.23); 
    // Golden edge glow
    vec3 gold = vec3(0.83, 0.68, 0.21);
    
    // Luxury lighting: darker at the bottom, glowing at the tips
    float heightFactor = clamp((vPos.y + 6.0) / 12.0, 0.0, 1.0);
    vec3 color = mix(emerald, emerald * 1.5, heightFactor);
    
    // Sparkle effect
    float glow = (1.0 - dist * 2.0) * vGlow;
    color = mix(color, gold, pow(glow, 10.0));

    gl_FragColor = vec4(color, glow);
  }
`;

interface FoliageLayerProps {
  progress: number;
}

const FoliageLayer: React.FC<FoliageLayerProps> = ({ progress }) => {
  const pointsRef = useRef<THREE.Points>(null!);
  
  const { positions, scatterPos, treePos, sizes, weights } = useMemo(() => {
    const count = SETTINGS.FOLIAGE_COUNT;
    const scatter = new Float32Array(count * 3);
    const tree = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const weights = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const sPos = generateRandomInSphere(SETTINGS.SCATTER_RADIUS);
      const tPos = generateInTreeCone(SETTINGS.TREE_HEIGHT, SETTINGS.TREE_RADIUS);
      
      scatter.set(sPos, i * 3);
      tree.set(tPos, i * 3);
      
      sizes[i] = 0.05 + Math.random() * 0.15;
      weights[i] = Math.random();
    }

    return { 
      scatterPos: new THREE.Float32BufferAttribute(scatter, 3), 
      treePos: new THREE.Float32BufferAttribute(tree, 3),
      sizes: new THREE.Float32BufferAttribute(sizes, 1),
      weights: new THREE.Float32BufferAttribute(weights, 1),
      positions: new Float32Array(count * 3)
    };
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uProgress: { value: 0 }
  }), []);

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    // Smoothen the progress input
    uniforms.uProgress.value = THREE.MathUtils.lerp(uniforms.uProgress.value, progress, 0.05);
  });

  return (
    // Fix: Using aliased component to resolve 'points' intrinsic error
    <Points ref={pointsRef}>
      <BufferGeometry>
        <BufferAttribute attach="attributes-position" count={SETTINGS.FOLIAGE_COUNT} array={positions} itemSize={3} />
        <BufferAttribute attach="attributes-aScatterPos" {...scatterPos} />
        <BufferAttribute attach="attributes-aTreePos" {...treePos} />
        <BufferAttribute attach="attributes-aSize" {...sizes} />
        <BufferAttribute attach="attributes-aWeight" {...weights} />
      </BufferGeometry>
      <ShaderMaterial 
        vertexShader={foliageVertexShader}
        fragmentShader={foliageFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </Points>
  );
};

export default FoliageLayer;
