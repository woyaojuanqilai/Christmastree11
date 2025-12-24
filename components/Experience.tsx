
import React, { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Float, ContactShadows } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import FoliageLayer from './FoliageLayer';
import OrnamentsLayer from './OrnamentsLayer';
import AtmosphereLayer from './AtmosphereLayer';
import SnowfallLayer from './SnowfallLayer';
import Topper from './Topper';
import { TreeMorphState } from '../types';

// Fix: Aliasing R3F intrinsic elements to bypass JSX.IntrinsicElements errors
const Color = 'color' as any;
const Group = 'group' as any;
const SpotLight = 'spotLight' as any;
const PointLight = 'pointLight' as any;

interface ExperienceProps {
  treeState: TreeMorphState;
}

const Experience: React.FC<ExperienceProps> = ({ treeState }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(treeState === TreeMorphState.TREE_SHAPE ? 1 : 0);
  }, [treeState]);

  return (
    <Canvas shadows gl={{ antialias: false, stencil: false }}>
      {/* Fix: Using aliased Color component */}
      <Color attach="background" args={['#01110a']} />
      
      <PerspectiveCamera makeDefault position={[0, 2, 18]} fov={35} />
      <OrbitControls 
        enablePan={false} 
        minDistance={10} 
        maxDistance={30} 
        autoRotate={treeState === TreeMorphState.TREE_SHAPE}
        autoRotateSpeed={0.5}
      />

      <Suspense fallback={null}>
        <Environment preset="lobby" blur={0.8} />
        
        {/* Cinematic Lighting - Fix: Using aliased light components */}
        <SpotLight 
          position={[10, 20, 10]} 
          angle={0.15} 
          penumbra={1} 
          intensity={500} 
          castShadow 
          color="#f9d71c" 
        />
        <SpotLight 
          position={[-10, 10, -10]} 
          angle={0.2} 
          penumbra={1} 
          intensity={200} 
          color="#064e3b" 
        />
        <PointLight position={[0, 6, 0]} intensity={100} color="#d4af37" />

        {/* Environmental Layers */}
        <AtmosphereLayer />
        <SnowfallLayer />

        <Group position={[0, -4, 0]}>
          <FoliageLayer progress={progress} />
          <OrnamentsLayer progress={progress} />
          <Topper progress={progress} />
          
          <ContactShadows 
            opacity={0.4} 
            scale={20} 
            blur={2.4} 
            far={10} 
            resolution={256} 
            color="#000000" 
          />
        </Group>

        {/* Post Processing */}
        <EffectComposer disableNormalPass>
          <Bloom 
            luminanceThreshold={0.8} 
            intensity={1.2} 
            mipmapBlur 
            radius={0.3} 
          />
          <Noise opacity={0.05} />
          <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
};

export default Experience;
