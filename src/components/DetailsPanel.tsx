import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'motion/react';
import { X, Info, MapPin, Activity, Radio, Ship, Cpu, ChevronDown, ChevronUp } from 'lucide-react';

export function DetailsPanel() {
  const { selectedEntity, setSelectedEntity } = useStore();
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(true);

  if (!selectedEntity) return null;

  const getIcon = () => {
    switch (selectedEntity.type.toLowerCase()) {
      case 'aviation': return <Radio className="w-4 h-4 text-[#22d3ee]" />;
      case 'seismic': return <Activity className="w-4 h-4 text-[#f43f5e]" />;
      case 'maritime': return <Ship className="w-4 h-4 text-[#10b981]" />;
      case 'orbital': 
        if (selectedEntity.details.isStarlink) return <Radio className="w-4 h-4 text-[#f8fafc]" />;
        return <Cpu className="w-4 h-4 text-[#22d3ee]" />;
      case 'infrastructure': return <MapPin className="w-4 h-4 text-[#60a5fa]" />;
      default: return <Info className="w-4 h-4 text-[#22d3ee]" />;
    }
  };

  const getAccentColor = () => {
    if (selectedEntity.details.isDecayed) return 'border-[#ef4444] text-[#ef4444]';
    if (selectedEntity.details.isStarlink) return 'border-[#f8fafc] text-[#f8fafc]';
    
    switch (selectedEntity.type.toLowerCase()) {
      case 'aviation': return 'border-[#22d3ee] text-[#22d3ee]';
      case 'seismic': return 'border-[#f43f5e] text-[#f43f5e]';
      case 'maritime': return 'border-[#10b981] text-[#10b981]';
      case 'orbital': return 'border-[#22d3ee] text-[#22d3ee]';
      case 'infrastructure': return 'border-[#60a5fa] text-[#60a5fa]';
      default: return 'border-[#22d3ee] text-[#22d3ee]';
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 400, opacity: 0 }}
        className="fixed right-4 top-24 w-72 bg-[#020617]/90 backdrop-blur-xl border border-[#22d3ee]/20 shadow-[0_0_30px_rgba(34,211,238,0.15)] z-40 flex flex-col font-mono"
      >
        {/* Header */}
        <div className={`border-l-4 p-4 bg-[#020617] flex justify-between items-start ${getAccentColor()}`}>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              {getIcon()}
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                Contact: {selectedEntity.type}
              </span>
            </div>
            <h2 className="text-sm font-bold uppercase tracking-tight truncate max-w-[180px]">
              {selectedEntity.name}
            </h2>
          </div>
          <button 
            onClick={() => setSelectedEntity(null)}
            className="p-1 hover:bg-white/10 transition-colors text-white/50 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 overflow-y-auto max-h-[60vh] scrollbar-hide">
          {/* Status News */}
          {selectedEntity.details.status && (
            <div className={`p-2 border border-dashed text-[10px] uppercase leading-relaxed ${getAccentColor()} bg-current/5 flex justify-between items-center`}>
              <div><span className="font-bold">STATUS //</span> {selectedEntity.details.status}</div>
              {selectedEntity.details.isStarlink && <div className="px-1.5 py-0.5 bg-white text-black font-black text-[8px]">STARLINK</div>}
              {selectedEntity.details.isOneWeb && <div className="px-1.5 py-0.5 bg-[#c084fc] text-white font-black text-[8px]">ONEWEB</div>}
              {selectedEntity.details.isGNSS && <div className="px-1.5 py-0.5 bg-[#facc15] text-black font-black text-[8px]">NAV-SAT</div>}
            </div>
          )}

          {/* Mission Path (O-D) */}
          {(selectedEntity.details.originId || selectedEntity.details.destinationId) && (
            <div className="space-y-3 pt-2">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#22d3ee]/60 pb-1 border-b border-[#22d3ee]/10">Mission Parameters</div>
              <div className="flex flex-col gap-2">
                <div className="p-2 bg-[#020617] border border-[#22d3ee]/20 flex flex-col gap-1">
                  <div className="text-[8px] text-[#22d3ee]/40 uppercase">Start Point</div>
                  <div className="text-[10px] text-[#22d3ee] font-bold flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    {String(selectedEntity.details.originId).replace('ap-', '').replace('pt-', '').toUpperCase()} 
                    <span className="text-[8px] opacity-40 font-normal ml-2">{String(selectedEntity.details.origin || 'GATEWAY PIN')}</span>
                  </div>
                </div>
                <div className="flex justify-center -my-2 relative z-10">
                   <div className="h-4 w-px bg-gradient-to-b from-cyan-400 to-yellow-400" />
                </div>
                <div className="p-2 bg-[#020617] border border-[#22d3ee]/20 flex flex-col gap-1">
                  <div className="text-[8px] text-[#22d3ee]/40 uppercase">Destination</div>
                  <div className="text-[10px] text-yellow-400 font-bold flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                    {String(selectedEntity.details.destinationId).replace('ap-', '').replace('pt-', '').toUpperCase()}
                    <span className="text-[8px] opacity-40 font-normal ml-2">{String(selectedEntity.details.destination || 'TARGET TERMINAL')}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Details Grid */}
          <div className="space-y-2">
            <button 
              onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
              className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-[#22d3ee]/60 hover:text-[#22d3ee] transition-colors pb-1 border-b border-[#22d3ee]/10"
            >
              <span>{selectedEntity.type === 'Maritime' ? 'Vessel Specs & Data' : 'Telemetry Data'}</span>
              {isDetailsExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            <motion.div 
              initial={false}
              animate={{ height: isDetailsExpanded ? 'auto' : 0, opacity: isDetailsExpanded ? 1 : 0 }}
              className="overflow-hidden"
            >
              <div className="space-y-3 pt-2">
                {/* Custom layout for Maritime to show "specs" separately if desired, but for now we iterate */}
                {Object.entries(selectedEntity.details).map(([key, value]) => {
                  if (['type', 'status', 'alertLevel', 'link', 'research', 'name', 'originId', 'destinationId', 'origin', 'destination'].includes(key)) return null;
                  
                  // Special formatting for specific keys
                  const label = key.replace(/([A-Z])/g, ' $1').toUpperCase();
                  
                  // Skip keys that are already handled or redundant
                  if (['subType', 'catalogId', 'owner', 'launchDate', 'decayDate'].includes(key) && selectedEntity.type === 'Orbital') return null;

                  return (
                    <div key={key} className="flex justify-between items-baseline border-b border-[#22d3ee]/5 pb-1">
                      <span className="text-[9px] font-bold text-[#22d3ee]/40">{label}</span>
                      <span className="text-[10px] text-[#22d3ee] truncate max-w-[140px] text-right font-mono">{String(value)}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* Satellite Specific Catalog Section */}
          {selectedEntity.type === 'Orbital' && (
            <div className="space-y-3 pt-2 border-t border-[#22d3ee]/20">
               <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#22d3ee]/60 pb-1 border-b border-[#22d3ee]/10">Catalog Data</div>
               <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                 {[
                   { label: 'NORAD ID', val: selectedEntity.details.catalogId },
                   { label: 'Owner', val: selectedEntity.details.owner },
                   { label: 'Launched', val: selectedEntity.details.launchDate },
                   { label: 'Decayed', val: selectedEntity.details.decayDate },
                   { label: 'Class', val: selectedEntity.details.subType }
                 ].map(item => (
                   <div key={item.label} className="flex flex-col">
                     <span className="text-[8px] text-[#22d3ee]/40 uppercase">{item.label}</span>
                     <span className="text-[10px] text-[#22d3ee] font-bold truncate">{String(item.val || 'N/A')}</span>
                   </div>
                 ))}
               </div>
            </div>
          )}

          {/* Position Info */}
          <div className="pt-2 border-t border-[#22d3ee]/10">
            <div className="flex items-center gap-2 mb-2 text-[#22d3ee]/50">
              <MapPin className="w-3 h-3" />
              <span className="text-[9px] uppercase tracking-widest font-bold">Spatial Coordinates</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#020617] p-2 border border-[#22d3ee]/10">
                <div className="text-[8px] text-[#22d3ee]/40 uppercase mb-1">Latitude</div>
                <div className="text-[10px] text-[#22d3ee] font-mono tracking-tighter">{selectedEntity.position.lat.toFixed(6)}°</div>
              </div>
              <div className="bg-[#020617] p-2 border border-[#22d3ee]/10">
                <div className="text-[8px] text-[#22d3ee]/40 uppercase mb-1">Longitude</div>
                <div className="text-[10px] text-[#22d3ee] font-mono tracking-tighter">{selectedEntity.position.lng.toFixed(6)}°</div>
              </div>
            </div>
          </div>

          {/* Action Links */}
          {(selectedEntity.details.link || selectedEntity.details.research) && (
            <div className="pt-2 flex flex-col gap-2">
               <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#22d3ee]/60">External Research</span>
               <div className="flex gap-2">
                 {selectedEntity.details.link && (
                   <a 
                     href={selectedEntity.details.link as string} 
                     target="_blank" 
                     rel="noreferrer"
                     className="flex-1 py-1.5 bg-[#22d3ee]/10 border border-[#22d3ee]/30 text-[#22d3ee] text-[9px] font-bold uppercase text-center hover:bg-[#22d3ee]/20 transition-colors"
                   >
                     Live Tracking
                   </a>
                 )}
                 {selectedEntity.details.research && (
                   <a 
                     href={selectedEntity.details.research as string} 
                     target="_blank" 
                     rel="noreferrer"
                     className="flex-1 py-1.5 bg-[#22d3ee]/10 border border-[#22d3ee]/30 text-[#22d3ee] text-[9px] font-bold uppercase text-center hover:bg-[#22d3ee]/20 transition-colors"
                   >
                     Wiki/Official
                   </a>
                 )}
               </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-2 bg-[#020617] border-t border-[#22d3ee]/10 flex justify-center">
            <div className="text-[8px] text-[#22d3ee]/40 animate-pulse uppercase tracking-[0.3em] flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-[#22d3ee]" />
                DATALINK: {
                  selectedEntity.type === 'Seismic' ? 'USGS-GOLD' : 
                  (selectedEntity.type === 'Aviation' ? 'OPENSKY-NET' : 
                  (selectedEntity.type === 'Maritime' ? 'AIS-HIFIRE' : 
                  (selectedEntity.type === 'Volcanic' ? 'GVP-GLOBAL' : 
                  (selectedEntity.type === 'Infrastructure' ? 'CORE-INFRA' : 'NORAD-TLE'))))
                }
            </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
