import React, { useState } from 'react';
import { useStore, AlertCondition, EntityType } from '../store/useStore';
import { Search, SlidersHorizontal, Plus, Trash2, Bell, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { 
    layers, toggleLayer, geekMode, toggleGeekMode, 
    filters, setFilter,
    alertConditions, addAlertCondition, removeAlertCondition, toggleAlertCondition,
    searchQuery, setSearchQuery
  } = useStore();

  const [localSearch, setLocalSearch] = useState('');
  
  // Alert Form State
  const [showNewAlert, setShowNewAlert] = useState(false);
  const [newAlertType, setNewAlertType] = useState<EntityType>('aviation');
  const [newAlertName, setNewAlertName] = useState('');
  const [newAlertVal1, setNewAlertVal1] = useState('');
  const [newAlertVal2, setNewAlertVal2] = useState('');

  const renderToggle = (key: keyof typeof layers, label: string) => {
    const isActive = layers[key];
    return (
      <div onClick={() => toggleLayer(key)} className="flex items-center justify-between group cursor-pointer">
        <span className={`text-[11px] font-mono tracking-widest uppercase ${isActive ? 'text-[#22d3ee]' : 'text-[#22d3ee]/50'}`}>{label}</span>
        <div className={`w-8 h-4 border relative transition-colors ${isActive ? 'bg-[#22d3ee]/20 border-[#22d3ee]/40' : 'bg-[#020617] border-[#22d3ee]/20'}`}>
          {isActive && <div className="absolute right-0.5 top-0.5 w-2.5 h-2.5 bg-[#22d3ee] shadow-[0_0_5px_#22d3ee]"></div>}
        </div>
      </div>
    );
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(localSearch);
    setLocalSearch(''); 
  };

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlertName) return;

    const condition: AlertCondition = {
      id: Math.random().toString(36).substr(2, 9),
      type: newAlertType,
      name: newAlertName,
      enabled: true,
    };

    if (newAlertType === 'seismic') {
      condition.minMagnitude = parseFloat(newAlertVal1) || 4.0;
      condition.regionQuery = newAlertVal2;
    } else if (newAlertType === 'aviation') {
      condition.minSpeed = parseFloat(newAlertVal1) || undefined;
      condition.minAltitude = parseFloat(newAlertVal2) || undefined;
    } else if (newAlertType === 'maritime') {
      condition.regionQuery = newAlertVal1;
      condition.shipType = newAlertVal2;
    } else if (newAlertType === 'orbital') {
      condition.proximityDistance = parseFloat(newAlertVal1) || 100;
      condition.regionQuery = newAlertVal2; // could be id or coords
    }

    addAlertCondition(condition);
    setShowNewAlert(false);
    setNewAlertName('');
    setNewAlertVal1('');
    setNewAlertVal2('');
  };

  return (
    <div className="relative z-30 h-full flex pointer-events-none">
      <motion.aside 
        initial={false}
        animate={{ width: isCollapsed ? 0 : 320, opacity: isCollapsed ? 0 : 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="shrink-0 border-r border-[#22d3ee]/20 bg-[#020617]/90 backdrop-blur-md flex flex-col gap-6 overflow-hidden scrollbar-hide pointer-events-auto h-full"
      >
        <div className="p-4 flex flex-col gap-6 min-w-[320px] h-full overflow-y-auto scrollbar-hide">
          <section>
            <form onSubmit={handleSearch} className="relative mb-6">
              <input 
                type="text" 
                placeholder="Search Coordinate..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                className="w-full bg-[#020617]/50 border border-[#22d3ee]/20 rounded-none px-8 py-2 font-mono text-[10px] text-[#22d3ee] focus:outline-none focus:border-[#22d3ee] placeholder:text-[#22d3ee]/30 uppercase tracking-widest transition-colors"
              />
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 opacity-50 text-[#22d3ee]" />
            </form>

            <h3 className="text-[10px] font-bold text-[#22d3ee]/50 uppercase tracking-[0.2em] mb-4">Layer Visibility</h3>
            <div className="space-y-4">
              {renderToggle('showFlights', 'Aviation (ADS-B)')}
              {renderToggle('showSatellites', 'Orbital (TLE)')}
              {renderToggle('showEarthquakes', 'Seismic (USGS)')}
              {renderToggle('showMaritime', 'Maritime (AIS)')}
              {renderToggle('showVolcanoes', 'Volcanic (GVP)')}
              {renderToggle('showInfrastructure', 'Infrastructure')}
            </div>
          </section>

          <section className="flex flex-col gap-4 pt-4 border-t border-[#22d3ee]/20 mt-2">
            <h3 className="text-[10px] font-bold text-[#22d3ee]/50 uppercase tracking-[0.2em]">Signal Filters</h3>
            
            {/* Aviation Filters */}
            {layers.showFlights && (
              <div className="space-y-3 p-2 bg-[#22d3ee]/5 border border-[#22d3ee]/10">
                <h4 className="text-[9px] uppercase tracking-widest text-[#22d3ee]/70">Aviation Data</h4>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono text-[9px] text-[#22d3ee]/70 flex items-center gap-1 uppercase tracking-wider">
                      Min Alt: {filters.aviation.minAltitude}m
                    </label>
                  </div>
                  <input 
                    type="range" min="0" max="15000" step="500" 
                    value={filters.aviation.minAltitude} onChange={(e) => setFilter('aviation', 'minAltitude', parseInt(e.target.value))}
                    className="w-full h-1 bg-[#020617] border border-[#22d3ee]/20 rounded-none appearance-none cursor-pointer accent-[#22d3ee]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono text-[9px] text-[#22d3ee]/70 flex items-center gap-1 uppercase tracking-wider">
                      Min Speed: {filters.aviation.minSpeed}km/h
                    </label>
                  </div>
                  <input 
                    type="range" min="0" max="1000" step="50" 
                    value={filters.aviation.minSpeed} onChange={(e) => setFilter('aviation', 'minSpeed', parseInt(e.target.value))}
                    className="w-full h-1 bg-[#020617] border border-[#22d3ee]/20 rounded-none appearance-none cursor-pointer accent-[#22d3ee]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono text-[9px] text-[#22d3ee]/70 flex items-center gap-1 uppercase tracking-wider">
                      Direction: {filters.aviation.direction === null ? 'All' : `${filters.aviation.direction}°`}
                    </label>
                  </div>
                  <input 
                    type="range" min="0" max="360" step="15" 
                    value={filters.aviation.direction === null ? 0 : filters.aviation.direction} 
                    onChange={(e) => setFilter('aviation', 'direction', parseInt(e.target.value) === 0 && filters.aviation.direction === null ? null : parseInt(e.target.value))}
                    onDoubleClick={() => setFilter('aviation', 'direction', null)}
                    className="w-full h-1 bg-[#020617] border border-[#22d3ee]/20 rounded-none appearance-none cursor-pointer accent-[#22d3ee]"
                    title="Double click to clear"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[9px] text-[#22d3ee]/70 uppercase tracking-wider">
                    Show On Ground
                  </label>
                  <div 
                    onClick={() => setFilter('aviation', 'showOnGround', !filters.aviation.showOnGround)}
                    className={`w-8 h-4 border cursor-pointer relative transition-colors ${filters.aviation.showOnGround ? 'bg-[#22d3ee]/20 border-[#22d3ee]/40' : 'bg-[#020617] border-[#22d3ee]/20'}`}
                  >
                    {filters.aviation.showOnGround && <div className="absolute right-0.5 top-0.5 w-2.5 h-2.5 bg-[#22d3ee] shadow-[0_0_5px_#22d3ee]"></div>}
                  </div>
                </div>
              </div>
            )}

            {/* Seismic Filters */}
            {layers.showEarthquakes && (
              <div className="space-y-3 p-2 bg-[#f43f5e]/5 border border-[#f43f5e]/10">
                <h4 className="text-[9px] uppercase tracking-widest text-[#f43f5e]/70">Seismic Data</h4>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono text-[9px] text-[#f43f5e]/70 flex items-center gap-1 uppercase tracking-wider">
                      Min Mag: {filters.seismic.minMag.toFixed(1)}
                    </label>
                  </div>
                  <input 
                    type="range" min="0" max="8" step="0.5" 
                    value={filters.seismic.minMag} onChange={(e) => setFilter('seismic', 'minMag', parseFloat(e.target.value))}
                    className="w-full h-1 bg-[#020617] border border-[#f43f5e]/20 rounded-none appearance-none cursor-pointer accent-[#f43f5e]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono text-[9px] text-[#f43f5e]/70 flex items-center gap-1 uppercase tracking-wider">
                      Max Depth: {filters.seismic.maxDepth}km
                    </label>
                  </div>
                  <input 
                    type="range" min="0" max="1000" step="10" 
                    value={filters.seismic.maxDepth} onChange={(e) => setFilter('seismic', 'maxDepth', parseInt(e.target.value))}
                    className="w-full h-1 bg-[#020617] border border-[#f43f5e]/20 rounded-none appearance-none cursor-pointer accent-[#f43f5e]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[9px] text-[#f43f5e]/70 flex items-center gap-1 uppercase tracking-wider mb-1">
                    Region Search
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. Alaska, Japan"
                    value={filters.seismic.regionQuery}
                    onChange={e => setFilter('seismic', 'regionQuery', e.target.value)}
                    className="w-full bg-[#020617] border border-[#f43f5e]/20 text-[10px] text-[#f43f5e] p-1 font-mono uppercase focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Maritime Filters */}
            {layers.showMaritime && (
              <div className="space-y-3 p-2 bg-[#10b981]/5 border border-[#10b981]/10">
                <h4 className="text-[9px] uppercase tracking-widest text-[#10b981]/70">Maritime Data</h4>
                <div>
                  <label className="font-mono text-[9px] text-[#10b981]/70 flex items-center gap-1 uppercase tracking-wider mb-1">
                    Ship Type
                  </label>
                  <select 
                    value={filters.maritime.shipType} 
                    onChange={e => setFilter('maritime', 'shipType', e.target.value)}
                    className="w-full bg-[#020617] border border-[#10b981]/20 text-[10px] text-[#10b981] p-1 font-mono uppercase focus:outline-none mb-2"
                  >
                    <option value="All">All Types</option>
                    <option value="Cargo">Cargo</option>
                    <option value="Tanker">Tanker</option>
                    <option value="Fishing">Fishing</option>
                    <option value="Passenger">Passenger</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[9px] text-[#10b981]/70 flex items-center gap-1 uppercase tracking-wider mb-1">
                    Destination
                  </label>
                  <input 
                    type="text"
                    placeholder="Any"
                    value={filters.maritime.destination}
                    onChange={e => setFilter('maritime', 'destination', e.target.value)}
                    className="w-full bg-[#020617] border border-[#10b981]/20 text-[10px] text-[#10b981] p-1 font-mono uppercase focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Volcanic Filters */}
            {layers.showVolcanoes && (
              <div className="space-y-3 p-2 bg-orange-500/5 border border-orange-500/10">
                <h4 className="text-[9px] uppercase tracking-widest text-orange-400/70">Volcanic Data</h4>
                <div>
                  <label className="font-mono text-[9px] text-orange-400/70 flex items-center gap-1 uppercase tracking-wider mb-1">
                    Activity Status
                  </label>
                  <select 
                    value={filters.volcanic.minStatus} 
                    onChange={e => setFilter('volcanic', 'minStatus', e.target.value)}
                    className="w-full bg-[#020617] border border-orange-500/20 text-[10px] text-orange-400 p-1 font-mono uppercase focus:outline-none"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Erupting">Erupting Only</option>
                    <option value="Active">Active Only</option>
                  </select>
                </div>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3 pt-4 border-t border-[#22d3ee]/20 mt-2 flex-shrink-0">
            <div className="flex justify-between items-center">
              <h3 className="text-[10px] font-bold text-[#22d3ee]/50 uppercase tracking-[0.2em] flex items-center gap-1">
                <Bell className="w-3 h-3" /> Alert Config
              </h3>
              <button onClick={() => setShowNewAlert(!showNewAlert)} className="text-[#22d3ee] p-1 hover:bg-[#22d3ee]/10 border border-transparent hover:border-[#22d3ee]/20">
                <Plus className="w-3 h-3" />
              </button>
            </div>

            {showNewAlert && (
              <form onSubmit={handleAddAlert} className="space-y-2 p-2 border border-[#22d3ee]/30 bg-[#22d3ee]/5">
                <input 
                  required
                  placeholder="Alert Name" value={newAlertName} onChange={e => setNewAlertName(e.target.value)}
                  className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono placeholder-[#22d3ee]/30"
                />
                <select 
                  value={newAlertType} onChange={e => setNewAlertType(e.target.value as EntityType)}
                  className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono"
                >
                  <option value="seismic">Seismic Event</option>
                  <option value="maritime">Maritime Zone</option>
                  <option value="orbital">Orbital Proximity</option>
                </select>

                {newAlertType === 'seismic' && (
                  <>
                    <input placeholder="Min Magnitude (e.g. 5)" type="number" step="0.1" value={newAlertVal1} onChange={e=>setNewAlertVal1(e.target.value)} className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono placeholder-[#22d3ee]/30" />
                    <input placeholder="Region (e.g. Japan)" value={newAlertVal2} onChange={e=>setNewAlertVal2(e.target.value)} className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono placeholder-[#22d3ee]/30" />
                  </>
                )}
                
                {newAlertType === 'maritime' && (
                  <>
                    <input placeholder="Ship Type (e.g. Tanker)" value={newAlertVal2} onChange={e=>setNewAlertVal2(e.target.value)} className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono placeholder-[#22d3ee]/30" />
                    <input placeholder="Zone string (mock)" value={newAlertVal1} onChange={e=>setNewAlertVal1(e.target.value)} className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono placeholder-[#22d3ee]/30" />
                  </>
                )}

                {newAlertType === 'orbital' && (
                  <>
                    <input placeholder="Proximity (km)" type="number" value={newAlertVal1} onChange={e=>setNewAlertVal1(e.target.value)} className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono placeholder-[#22d3ee]/30" />
                    <input placeholder="Target Location/Satelite" value={newAlertVal2} onChange={e=>setNewAlertVal2(e.target.value)} className="w-full bg-[#020617] border border-[#22d3ee]/20 px-2 py-1 text-[10px] text-[#22d3ee] font-mono placeholder-[#22d3ee]/30" />
                  </>
                )}

                <button type="submit" className="w-full py-1 bg-[#22d3ee]/20 hover:bg-[#22d3ee]/30 border border-[#22d3ee]/50 text-[10px] font-mono uppercase text-[#22d3ee]">Add</button>
              </form>
            )}

            <div className="space-y-1 max-h-32 overflow-y-auto scrollbar-hide">
              {alertConditions.map(cond => (
                <div key={cond.id} className="flex items-center justify-between p-1 pl-2 border-l-2 border-[#22d3ee] bg-[#020617] text-[9px] font-mono group mt-1">
                  <span className={`uppercase truncate ${cond.enabled ? 'text-[#22d3ee]' : 'text-[#22d3ee]/40'}`}>{cond.name}</span>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => toggleAlertCondition(cond.id)} className="text-[#22d3ee] hover:text-white">{cond.enabled ? 'DIS' : 'EN'}</button>
                    <button onClick={() => removeAlertCondition(cond.id)} className="text-red-400 hover:text-red-300 px-1"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
              {alertConditions.length === 0 && <div className="text-[9px] text-[#22d3ee] opacity-40 font-mono text-center py-2">NO ACTIVE RULES</div>}
            </div>
          </section>

          <section className="mt-auto pt-6">
            <div className="p-3 border border-[#22d3ee]/20 bg-[#22d3ee]/5">
              <h4 className="text-[10px] font-bold text-[#22d3ee] mb-2 uppercase tracking-widest">Geek Mode</h4>
              <div className="flex gap-2">
                <button 
                  onClick={toggleGeekMode} 
                  className={`flex-1 py-1 font-mono tracking-widest uppercase text-[10px] transition-colors border ${geekMode ? 'border-[#22d3ee] bg-[#22d3ee] text-[#020617]' : 'border-[#22d3ee]/30 text-[#22d3ee] hover:bg-[#22d3ee]/10'}`}
                >
                  ON
                </button>
                <button 
                  onClick={toggleGeekMode} 
                  className={`flex-1 py-1 font-mono tracking-widest uppercase text-[10px] transition-colors border ${!geekMode ? 'border-[#22d3ee] bg-[#22d3ee] text-[#020617]' : 'border-[#22d3ee]/30 text-[#22d3ee] hover:bg-[#22d3ee]/10'}`}
                >
                  OFF
                </button>
              </div>
            </div>
          </section>
        </div>
      </motion.aside>

      {/* Collapse Toggle Button */}
      <div className="flex items-center pointer-events-auto h-full px-1">
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="bg-[#020617]/90 border border-[#22d3ee]/20 w-6 h-12 flex items-center justify-center text-[#22d3ee] hover:bg-[#22d3ee]/10 transition-colors shadow-[4px_0_10px_rgba(34,211,238,0.1)] backdrop-blur-md rounded-r-md"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
