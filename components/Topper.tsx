
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, SETTINGS } from '../constants';

const Mesh = 'mesh' as any;
const Group = 'group' as any;
const PointLight = 'pointLight' as any;
const Points = 'points' as any;
const BufferGeometry = 'bufferGeometry' as any;
const BufferAttribute = 'bufferAttribute' as any;
const ShaderMaterial = 'shaderMaterial' as any;

const starParticleVertexShader = `
  uniform float uTime;
  uniform float uProgress;
  
  attribute vec3 aScatterPos;
  attribute vec3 aStarPos;
  attribute float aSize;
  attribute float aWeight;

  varying float vOpacity;

  void main() {
    // Synchronized gathering: Star starts forming late (between 0.4 and 1.0 progress)
    float startThreshold = 0.4;
    float t = clamp((uProgress - startThreshold) / (1.0 - startThreshold), 0.0, 1.0);
    
    // Per-particle delay for organic "assembling" look
    float particleT = clamp((t - aWeight * 0.3) / 0.7, 0.0, 1.0);
    particleT = smoothstep(0.0, 1.0, particleT);
    
    vec3 mixedPos = mix(aScatterPos, aStarPos, particleT);
    
    // Position at the top of the tree (peak is ~6.2)
    mixedPos.y += 6.2;

    vec4 mvPosition = modelViewMatrix * vec4(mixedPos, 1.0);
    gl_PointSize = aSize * (400.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
    
    // Fade in particles as they reach the target
    vOpacity = particleT * 0.8;
  }
`;

const starParticleFragmentShader = `
  varying float vOpacity;
  void main() {
    float dist = distance(gl_PointCoord, vec2(0.5));
    if (dist > 0.5) discard;
    
    vec3 color = vec3(0.98, 0.84, 0.11); // Brilliant Gold
    float mask = smoothstep(0.5, 0.1, dist);
    gl_FragColor = vec4(color, mask * vOpacity);
  }
`;

interface TopperProps {
  progress: number;
}

const Topper: React.FC<TopperProps> = ({ progress }) => {
  const groupRef = useRef<THREE.Group>(null!);
  const coreRef = useRef<THREE.Mesh>(null!);
  const filigreeRef = useRef<THREE.Mesh>(null!);
  const lightRef = useRef<THREE.PointLight>(null!);

  // Star Mesh Geometry (Solid)
  const starGeometry = useMemo(() => {
    const starShape = new THREE.Shape();
    const points = 5;
    const outerRadius = 0.4;
    const innerRadius = 0.16;
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const extrudeSettings = { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 };
    const geom = new THREE.ExtrudeGeometry(starShape, extrudeSettings);
    geom.center();
    return geom;
  }, []);

  // Star Particles Data
  const particleData = useMemo(() => {
    const count = 1200;
    const scatter = new Float32Array(count * 3);
    const star = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const weights = new Float32Array(count);

    // Helper to get random point in a star silhouette
    const getRandomStarPoint = () => {
      const points = 5;
      const outerRadius = 0.4;
      const innerRadius = 0.16;
      const angle = Math.random() * Math.PI * 2;
      const i = Math.floor((angle + Math.PI / 2) / (Math.PI / points));
      const r = Math.random() * (i % 2 === 0 ? outerRadius : innerRadius);
      return [
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        (Math.random() - 0.5) * 0.15 // Small depth
      ];
    };

    for (let i = 0; i < count; i++) {
      // Scatter from the same global radius
      const r = SETTINGS.SCATTER_RADIUS * Math.cbrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      scatter[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
      scatter[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      scatter[i * 3 + 2] = r * Math.cos(phi);

      const [sx, sy, sz] = getRandomStarPoint();
      star[i * 3 + 0] = sx;
      star[i * 3 + 1] = sy;
      star[i * 3 + 2] = sz;

      sizes[i] = 0.04 + Math.random() * 0.1;
      weights[i] = Math.random();
    }

    return {
      scatterPos: new THREE.Float32BufferAttribute(scatter, 3),
      starPos: new THREE.Float32BufferAttribute(star, 3),
      sizes: new THREE.Float32BufferAttribute(sizes, 1),
      weights: new THREE.Float32BufferAttribute(weights, 1)
    };
  }, []);

  const coreMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: COLORS.GOLD_BRIGHT,
    metalness: 1.0,
    roughness: 0.1,
    emissive: COLORS.GOLD,
    emissiveIntensity: 4.0,
    transparent: true,
    opacity: 0,
  }), []);

  const filigreeMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: COLORS.GOLD_BRIGHT,
    metalness: 1.0,
    roughness: 0.0,
    wireframe: true,
    transparent: true,
    opacity: 0,
  }), []);

  const particleUniforms = useMemo(() => ({
    uTime: { value: 0 },
    uProgress: { value: 0 }
  }), []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    // Smoother internal progress for the topper components
    const lerpProgress = THREE.MathUtils.lerp(particleUniforms.uProgress.value, progress, 0.05);
    particleUniforms.uProgress.value = lerpProgress;
    particleUniforms.uTime.value = time;

    // The solid mesh appears only when aggregation is almost done
    const meshOpacity = THREE.MathUtils.smoothstep(lerpProgress, 0.85, 1.0);

    if (groupRef.current) {
      groupRef.current.position.y = 6.2;
      groupRef.current.rotation.y = time * 0.8;
    }

    if (coreRef.current) {
      coreMaterial.opacity = meshOpacity;
      const pulse = 1.0 + Math.sin(time * 2.0) * 0.05;
      coreRef.current.scale.setScalar(pulse);
      coreMaterial.emissiveIntensity = (3.0 + Math.sin(time * 3.0) * 2.0) * meshOpacity;
    }

    if (filigreeRef.current) {
      filigreeMaterial.opacity = meshOpacity * 0.4;
      filigreeRef.current.rotation.z = Math.sin(time * 0.5) * 0.2;
      filigreeRef.current.scale.setScalar(1.2 + Math.sin(time * 1.5) * 0.08);
    }

    if (lightRef.current) {
      lightRef.current.intensity = (60 + Math.sin(time * 4.0) * 30) * meshOpacity;
    }
  });

  return (
    <Group>
      {/* Aggregating Star Particles */}
      <Points>
        <BufferGeometry>
          <BufferAttribute attach="attributes-position" count={1200} array={new Float32Array(1200 * 3)} itemSize={3} />
          <BufferAttribute attach="attributes-aScatterPos" {...particleData.scatterPos} />
          <BufferAttribute attach="attributes-aStarPos" {...particleData.starPos} />
          <BufferAttribute attach="attributes-aSize" {...particleData.sizes} />
          <BufferAttribute attach="attributes-aWeight" {...particleData.weights} />
        </BufferGeometry>
        <ShaderMaterial 
          vertexShader={starParticleVertexShader}
          fragmentShader={starParticleFragmentShader}
          uniforms={particleUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </Points>

      {/* Solid Star Group (Fades in) */}
      <Group ref={groupRef}>
        <PointLight 
          ref={lightRef} 
          color={COLORS.GOLD_BRIGHT} 
          distance={8} 
          decay={2} 
        />
        <Mesh ref={coreRef} geometry={starGeometry} material={coreMaterial} />
        <Mesh ref={filigreeRef} geometry={starGeometry} material={filigreeMaterial} />
      </Group>
    </Group>
  );
};

export default Topper;
