
import React, { useState } from 'react';
import Experience from './components/Experience';
import { TreeMorphState } from './types';

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeMorphState>(TreeMorphState.SCATTERED);

  const toggleState = () => {
    setTreeState(prev => 
      prev === TreeMorphState.SCATTERED ? TreeMorphState.TREE_SHAPE : TreeMorphState.SCATTERED
    );
  };

  return (
    <div className="relative w-full h-screen bg-[#01110a] text-[#d4af37]">
      {/* 3D Scene */}
      <Experience treeState={treeState} />

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between pt-8 px-8 pb-4 md:pt-16 md:px-16 md:pb-8">
        {/* Header */}
        <header className="flex justify-between items-start">
          <div className="space-y-2">
            <h2 className="text-xs uppercase tracking-[0.4em] font-light opacity-60">Signature Collection</h2>
            <h1 className="text-3xl md:text-5xl font-bold tracking-[0.1em] uppercase">Happy Christmas</h1>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-sm font-medium">EST. 2025</p>
            <p className="text-xs opacity-50 uppercase tracking-widest">Holiday Edition</p>
          </div>
        </header>

        {/* Footer Area with Action Button positioned lower */}
        <div className="flex flex-col items-end space-y-6">
          {/* Action Button: Reduced padding from px-10 to px-5 to shrink width by half */}
          <div className="flex justify-end w-full px-2">
            <button 
              onClick={toggleState}
              className="pointer-events-auto group relative overflow-hidden px-5 py-4 border border-[#d4af37] hover:bg-[#d4af37] transition-all duration-700 ease-in-out bg-[#01110a]/40 backdrop-blur-md"
            >
              <span className="relative z-10 text-[10px] font-bold uppercase tracking-[0.4em] group-hover:text-[#01110a] transition-colors duration-500">
                {treeState === TreeMorphState.SCATTERED ? 'Manifest Tree' : 'HIDE TREE'}
              </span>
              <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover:translate-x-0 transition-transform duration-1000"></div>
            </button>
          </div>

          <footer className="w-full flex flex-col md:flex-row justify-between items-end md:items-center space-y-4 md:space-y-0 border-t border-[#d4af37]/10 pt-6">
            <div className="text-[9px] uppercase tracking-[0.3em] opacity-30">
              &copy; 2025 Arix Global Interactive Labs. All Rights Reserved.
            </div>
            <div className="flex space-x-10 text-[9px] uppercase tracking-[0.3em] font-semibold">
              <a href="#" className="pointer-events-auto hover:opacity-100 opacity-60 transition-opacity">Philosophy</a>
              <a href="#" className="pointer-events-auto hover:opacity-100 opacity-60 transition-opacity">Craftmanship</a>
              <a href="#" className="pointer-events-auto hover:opacity-100 opacity-60 transition-opacity">Legacy</a>
            </div>
          </footer>
        </div>
      </div>

      {/* Decorative Golden Corners */}
      <div className="absolute top-0 right-0 w-32 h-32 border-t border-r border-[#d4af37]/20 pointer-events-none m-4"></div>
      <div className="absolute bottom-0 left-0 w-32 h-32 border-b border-l border-[#d4af37]/20 pointer-events-none m-4"></div>
    </div>
  );
};

export default App;
