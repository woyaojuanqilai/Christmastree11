
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const Points = 'points' as any;
const BufferGeometry = 'bufferGeometry' as any;
const BufferAttribute = 'bufferAttribute' as any;
const ShaderMaterial = 'shaderMaterial' as any;

const atmosphereVertexShader = `
  uniform float uTime;
  attribute float aSize;
  attribute vec3 aOffset;

  varying float vOpacity;

  void main() {
    // Subtle drifting movement in world space
    vec3 pos = position;
    pos.x += sin(uTime * 0.15 + aOffset.x) * 1.5;
    pos.y -= mod(uTime * 0.3 + aOffset.y, 40.0) - 20.0; // Slow, vertical drift
    pos.z += cos(uTime * 0.1 + aOffset.z) * 1.5;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    // Near-plane fading: prevent particles from popping in/out right in front of the lens
    float distanceFade = smoothstep(2.0, 8.0, -mvPosition.z);
    
    // Subtle twinkle effect
    float twinkle = sin(uTime * 0.8 + aOffset.y * 5.0) * 0.5 + 0.5;
    
    // Extremely restrained opacity for a "discrete" feel
    vOpacity = twinkle * 0.25 * distanceFade; 

    gl_PointSize = aSize * (200.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const atmosphereFragmentShader = `
  varying float vOpacity;
  
  void main() {
    float dist = distance(gl_PointCoord, vec2(0.5));
    if (dist > 0.5) discard;
    
    // Soft bokeh-like circles with a very smooth edge
    float mask = pow(1.0 - (dist * 2.0), 2.0);
    
    // Warm, luxury-brand white (creamy gold)
    vec3 color = vec3(1.0, 0.98, 0.92);
    
    gl_FragColor = vec4(color, mask * vOpacity);
  }
`;

const AtmosphereLayer: React.FC = () => {
  // Reduced count for a more "discrete" and premium atmosphere
  const count = 800;
  const pointsRef = useRef<THREE.Points>(null!);

  const { positions, sizes, offsets } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const off = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      // Distributed in a large box around the scene
      pos[i * 3 + 0] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 50;

      // Varied but small sizes
      sz[i] = Math.random() * 0.12 + 0.04;
      
      off[i * 3 + 0] = Math.random() * Math.PI * 2;
      off[i * 3 + 1] = Math.random() * Math.PI * 2;
      off[i * 3 + 2] = Math.random() * Math.PI * 2;
    }

    return {
      positions: new THREE.Float32BufferAttribute(pos, 3),
      sizes: new THREE.Float32BufferAttribute(sz, 1),
      offsets: new THREE.Float32BufferAttribute(off, 3)
    };
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 }
  }), []);

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <Points ref={pointsRef}>
      <BufferGeometry>
        <BufferAttribute attach="attributes-position" {...positions} />
        <BufferAttribute attach="attributes-aSize" {...sizes} />
        <BufferAttribute attach="attributes-aOffset" {...offsets} />
      </BufferGeometry>
      <ShaderMaterial
        vertexShader={atmosphereVertexShader}
        fragmentShader={atmosphereFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </Points>
  );
};

export default AtmosphereLayer;
