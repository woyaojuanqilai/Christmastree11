
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OrnamentType, DualPositionData } from '../types';
import { SETTINGS, COLORS } from '../constants';
import { generateRandomInSphere, generateOnTreeSurface } from '../utils/mathUtils';

// Fix: Aliasing R3F intrinsic elements to bypass JSX.IntrinsicElements errors
const InstancedMesh = 'instancedMesh' as any;
const Group = 'group' as any;

interface OrnamentGroupProps {
  type: OrnamentType;
  count: number;
  progress: number;
}

const OrnamentGroup: React.FC<OrnamentGroupProps> = ({ type, count, progress }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  
  const data = useMemo(() => {
    const items: DualPositionData[] = [];
    for (let i = 0; i < count; i++) {
      const scatter = generateRandomInSphere(SETTINGS.SCATTER_RADIUS);
      // Heavy boxes sit more inside/bottom, light ornaments on surface
      const tree = type === OrnamentType.HEAVY 
        ? generateOnTreeSurface(SETTINGS.TREE_HEIGHT * 0.8, SETTINGS.TREE_RADIUS * 0.7) 
        : generateOnTreeSurface(SETTINGS.TREE_HEIGHT, SETTINGS.TREE_RADIUS);
      
      // Different weights affect recovery speed
      let weight = Math.random();
      if (type === OrnamentType.HEAVY) weight *= 0.5; // Heavier = slower/more inertia
      if (type === OrnamentType.ULTRA_LIGHT) weight *= 1.5; // Faster snappy movement

      items.push({ scatterPosition: scatter, treePosition: tree, weight });
    }
    return items;
  }, [count, type]);

  const geometry = useMemo(() => {
    switch (type) {
      case OrnamentType.HEAVY: return new THREE.BoxGeometry(0.5, 0.5, 0.5);
      case OrnamentType.LIGHT: return new THREE.SphereGeometry(0.2, 16, 16);
      case OrnamentType.ULTRA_LIGHT: return new THREE.IcosahedronGeometry(0.1, 0);
      default: return new THREE.SphereGeometry(0.1);
    }
  }, [type]);

  const material = useMemo(() => {
    const config = {
      color: type === OrnamentType.HEAVY ? COLORS.EMERALD_DARK : COLORS.GOLD,
      metalness: 0.9,
      roughness: 0.1,
    };
    if (type === OrnamentType.ULTRA_LIGHT) {
      return new THREE.MeshStandardMaterial({ 
        color: COLORS.GOLD_BRIGHT, 
        emissive: COLORS.GOLD, 
        emissiveIntensity: 2 
      });
    }
    return new THREE.MeshStandardMaterial(config);
  }, [type]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const currentProgress = useRef(0);

  useFrame((state) => {
    currentProgress.current = THREE.MathUtils.lerp(currentProgress.current, progress, 0.03);
    const time = state.clock.elapsedTime;

    data.forEach((item, i) => {
      // Morphing logic
      const t = Math.min(1, Math.max(0, (currentProgress.current - (1 - item.weight) * 0.2) / 0.8));
      const easedT = THREE.MathUtils.smoothstep(t, 0, 1);
      
      const pos = new THREE.Vector3().fromArray(item.scatterPosition).lerp(
        new THREE.Vector3().fromArray(item.treePosition), 
        easedT
      );

      // Subtle floating noise
      const noise = Math.sin(time + i) * (1 - easedT) * 0.5;
      pos.y += noise;
      pos.x += Math.cos(time * 0.5 + i) * (1 - easedT) * 0.2;

      dummy.position.copy(pos);
      
      // Orientation
      if (type === OrnamentType.HEAVY) {
        dummy.rotation.set(time * 0.2 + i, time * 0.3, 0);
      } else {
        dummy.rotation.set(0, time + i, 0);
      }
      
      const scale = 0.5 + easedT * 0.5;
      dummy.scale.setScalar(scale);
      
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    // Fix: Using aliased InstancedMesh component
    <InstancedMesh ref={meshRef} args={[geometry, material, count]} castShadow receiveShadow />
  );
};

const OrnamentsLayer: React.FC<{ progress: number }> = ({ progress }) => {
  return (
    // Fix: Using aliased Group component
    <Group>
      <OrnamentGroup type={OrnamentType.HEAVY} count={SETTINGS.ORNAMENT_COUNTS.HEAVY} progress={progress} />
      <OrnamentGroup type={OrnamentType.LIGHT} count={SETTINGS.ORNAMENT_COUNTS.LIGHT} progress={progress} />
      <OrnamentGroup type={OrnamentType.ULTRA_LIGHT} count={SETTINGS.ORNAMENT_COUNTS.ULTRA_LIGHT} progress={progress} />
    </Group>
  );
};

export default OrnamentsLayer;
