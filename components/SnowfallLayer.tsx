
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const Points = 'points' as any;
const BufferGeometry = 'bufferGeometry' as any;
const BufferAttribute = 'bufferAttribute' as any;
const ShaderMaterial = 'shaderMaterial' as any;

const snowfallVertexShader = `
  uniform float uTime;
  attribute float aSize;
  attribute float aSpeed;
  attribute float aPhase;
  attribute vec3 aOffset;

  varying float vOpacity;

  void main() {
    vec3 pos = position;
    
    // Constant downward movement + loop
    float fallRange = 40.0;
    float verticalPos = mod(aOffset.y - uTime * aSpeed, fallRange) - (fallRange * 0.5);
    
    pos.y = verticalPos;
    
    // Horizontal sway
    pos.x += sin(uTime * 0.5 + aPhase) * 1.2;
    pos.z += cos(uTime * 0.3 + aPhase) * 1.2;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    // Distance based fading to prevent sharp clipping at camera
    float distanceFade = smoothstep(1.0, 5.0, -mvPosition.z);
    
    // High visibility opacity
    vOpacity = (0.6 + sin(uTime + aPhase) * 0.2) * distanceFade;

    gl_PointSize = aSize * (400.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const snowfallFragmentShader = `
  varying float vOpacity;
  
  void main() {
    float dist = distance(gl_PointCoord, vec2(0.5));
    if (dist > 0.5) discard;
    
    // Slightly sharper edge than atmosphere for more "obvious" look
    float mask = smoothstep(0.5, 0.2, dist);
    
    // Pure bright white
    vec3 color = vec3(1.0, 1.0, 1.0);
    
    gl_FragColor = vec4(color, mask * vOpacity);
  }
`;

const SnowfallLayer: React.FC = () => {
  const count = 2500;
  const pointsRef = useRef<THREE.Points>(null!);

  const { positions, sizes, speeds, phases, offsets } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const spd = new Float32Array(count);
    const phs = new Float32Array(count);
    const off = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      // Distribution box
      pos[i * 3 + 0] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40;

      sz[i] = Math.random() * 0.2 + 0.1; // Larger particles
      spd[i] = Math.random() * 2.0 + 1.5; // Faster fall
      phs[i] = Math.random() * Math.PI * 2;
      
      off[i * 3 + 0] = pos[i * 3 + 0];
      off[i * 3 + 1] = pos[i * 3 + 1];
      off[i * 3 + 2] = pos[i * 3 + 2];
    }

    return {
      positions: new THREE.Float32BufferAttribute(pos, 3),
      sizes: new THREE.Float32BufferAttribute(sz, 1),
      speeds: new THREE.Float32BufferAttribute(spd, 1),
      phases: new THREE.Float32BufferAttribute(phs, 1),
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
        <BufferAttribute attach="attributes-aSpeed" {...speeds} />
        <BufferAttribute attach="attributes-aPhase" {...phases} />
        <BufferAttribute attach="attributes-aOffset" {...offsets} />
      </BufferGeometry>
      <ShaderMaterial
        vertexShader={snowfallVertexShader}
        fragmentShader={snowfallFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </Points>
  );
};

export default SnowfallLayer;
