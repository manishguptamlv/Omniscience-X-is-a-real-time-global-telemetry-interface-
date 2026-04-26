/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sidebar } from './components/Sidebar';
import { HUD, TelemetryFeed } from './components/HUD';
import { CesiumMap } from './components/Map/CesiumMap';
import { DetailsPanel } from './components/DetailsPanel';

export default function App() {
  return (
    <div className="w-screen h-screen bg-[#020617] text-[#22d3ee] font-sans selection:bg-[#22d3ee] selection:text-[#020617] relative overflow-hidden flex flex-col">
      {/* Global Theme Overlays */}
      <div className="absolute inset-0 opacity-10 pointer-events-none z-50" style={{ backgroundImage: 'radial-gradient(#22d3ee 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="absolute inset-0 pointer-events-none z-[60] mix-blend-overlay opacity-50" style={{ background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.03), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.03))', backgroundSize: '100% 2px, 3px 100%' }} />

      <header className="h-16 shrink-0 border-b border-[#22d3ee]/30 bg-[#020617]/80 backdrop-blur-md flex items-center justify-between px-6 z-40 relative">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 border-2 border-[#22d3ee] flex items-center justify-center rotate-45 pointer-events-auto">
            <span className="-rotate-45 font-bold text-xl text-[#22d3ee]">Ω</span>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-widest uppercase text-[#22d3ee]">Omniscience-X</h1>
            <p className="text-[10px] uppercase tracking-tighter opacity-70 text-[#22d3ee]">Global Telemetry Interface v4.0.2</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] opacity-50 text-[#22d3ee] uppercase tracking-widest">System Status</p>
            <p className="text-xs font-mono text-[#22d3ee]">NOMINAL / 60 FPS</p>
          </div>
          <div className="w-3 h-3 rounded-full bg-[#22d3ee] animate-pulse shadow-[0_0_8px_#22d3ee]"></div>
        </div>
      </header>

      <main className="flex flex-1 relative overflow-hidden">
        <Sidebar />
        <div className="flex-1 relative bg-[#01040a]">
          <CesiumMap />
          <TelemetryFeed />
          <DetailsPanel />
        </div>
      </main>

      <HUD />
    </div>
  );
}
