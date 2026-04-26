import React from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'motion/react';

export function HUD() {
  const { alerts, timeOffsetHours } = useStore();

  return (
    <footer className="h-[100px] shrink-0 border-t border-[#22d3ee]/30 bg-[#020617]/90 backdrop-blur-md z-40 relative px-6 py-4 flex md:grid md:grid-cols-12 gap-6 overflow-hidden pointer-events-auto">
      <div className="col-span-3 border-r border-[#22d3ee]/10 pr-6 overflow-y-auto scrollbar-hide">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-[10px] font-bold text-[#f43f5e] uppercase tracking-widest">Global Alerts</h4>
          <div className="w-2 h-2 rounded-full bg-[#f43f5e] animate-ping shadow-[0_0_8px_#f43f5e]"></div>
        </div>
        <div className="space-y-2">
          <AnimatePresence>
            {alerts.slice(0, 3).map((alert, i) => (
              <motion.div key={alert.id || i} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex justify-between items-end border-b border-[#f43f5e]/20 pb-1" style={{borderColor: alert.color || '#f43f5e'}}>
                <p className="text-[10px] font-medium text-slate-200 truncate pr-2" title={alert.location}>{alert.title}: {alert.location}</p>
                <p className="text-[10px] font-mono whitespace-nowrap" style={{color: alert.color || '#f43f5e'}}>
                  {alert.mag ? `MAG ${alert.mag?.toFixed(1)}` : (alert.type || 'ALERT')}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
          {alerts.length === 0 && <p className="text-[10px] font-mono opacity-50 text-[#22d3ee]">NO ACTIVE ALERTS</p>}
        </div>
      </div>

      <div className="col-span-6 px-4 flex flex-col justify-center">
        <div className="flex justify-between text-[10px] mb-2 font-mono opacity-60 text-[#22d3ee]">
          <span>T-24H</span>
          <span>TIME OFFSET: {timeOffsetHours}H</span>
          <span>T+24H</span>
        </div>
        <div className="relative h-6 flex items-center">
          <div className="absolute inset-0 border border-[#22d3ee]/20"></div>
          <div className="h-[1px] w-full bg-[#22d3ee]/30 absolute"></div>
          <div className="absolute w-4 h-full bg-[#22d3ee] shadow-[0_0_15px_#22d3ee] transition-all" style={{ left: `clamp(0%, calc(50% + ${(timeOffsetHours / 24) * 50}% - 8px), calc(100% - 16px))`}}></div>
        </div>
        <div className="mt-2 flex justify-center">
          <span className="text-[11px] font-mono tracking-widest text-[#22d3ee]/70">ORBITAL_TIME_MACHINE OMNI-SYNC</span>
        </div>
      </div>

      <div className="col-span-3 flex flex-col justify-between items-end hidden md:flex">
        <div className="flex gap-4">
          <div className="text-right">
            <p className="text-[9px] opacity-50 uppercase text-[#22d3ee] tracking-widest">Link Status</p>
            <p className="text-lg font-bold font-mono text-[#22d3ee]">ACTIVE</p>
          </div>
        </div>
        <button className="px-4 py-1.5 border border-[#22d3ee] text-[#22d3ee] bg-transparent text-[10px] font-bold tracking-widest hover:bg-[#22d3ee] hover:text-[#020617] transition-all uppercase cursor-pointer pointer-events-auto">
          System Ready
        </button>
      </div>
    </footer>
  );
}

export function TelemetryFeed() {
  const { telemetryLogs } = useStore();
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  return (
    <div className={`absolute top-6 right-6 w-72 bg-[#020617]/90 border border-[#22d3ee]/20 backdrop-blur-xl z-30 pointer-events-auto shadow-[0_0_30px_rgba(34,211,238,0.05)] transition-all duration-300 ${isCollapsed ? 'h-10' : 'h-64'}`}>
      <div className="p-2 border-b border-[#22d3ee]/20 flex justify-between items-center bg-[#22d3ee]/5 cursor-pointer" onClick={() => setIsCollapsed(!isCollapsed)}>
        <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-[#22d3ee] uppercase tracking-widest">Telemetry Feed</span>
            {isCollapsed && <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee] animate-pulse"></span>}
        </div>
        <div className="flex items-center gap-3">
            <span className="text-[10px] text-[#22d3ee]/50 uppercase tracking-widest hidden md:inline">Live_Stream</span>
            <button 
                className="text-[#22d3ee]/60 hover:text-[#22d3ee] transition-colors"
            >
                {isCollapsed ? (
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
                ) : (
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" /></svg>
                )}
            </button>
        </div>
      </div>
      
      {!isCollapsed && (
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-3 font-mono text-[9px] leading-tight space-y-1 h-48 overflow-y-auto opacity-80 scrollbar-hide flex flex-col-reverse"
        >
            <AnimatePresence>
            {telemetryLogs.map((log, i) => (
                <motion.div
                key={`log-${log}-${i}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className={i === 0 ? "text-[#22d3ee]" : "text-[#22d3ee]/60"}
                >
                <span className="text-[#22d3ee]/40 mr-2">
                    [{new Date().toISOString().substring(11, 19)}]
                </span>
                {log}
                </motion.div>
            ))}
            </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
