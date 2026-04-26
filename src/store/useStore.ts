import { create } from 'zustand';

export type EntityType = 'seismic' | 'maritime' | 'orbital' | 'aviation' | 'volcanic';

export interface AlertCondition {
  id: string;
  type: EntityType;
  name: string;
  enabled: boolean;
  minMagnitude?: number;
  regionQuery?: string;
  regionCenter?: { lat: number; lng: number };
  regionRadius?: number;
  shipType?: string;
  proximityDistance?: number;
  minSpeed?: number;
  minAltitude?: number;
}

interface LayerState {
  showFlights: boolean;
  showEarthquakes: boolean;
  showSatellites: boolean;
  showMaritime: boolean;
  showVolcanoes: boolean;
  showInfrastructure: boolean;
}

interface Filters {
  aviation: {
    minAltitude: number;
    minSpeed: number;
    maxSpeed: number;
    direction: number | null; // 0-360, null implies all
    showOnGround: boolean;
  };
  maritime: {
    shipType: string;
    destination: string;
  };
  seismic: {
    minMag: number;
    maxDepth: number; // in km
    regionQuery: string;
  };
  volcanic: {
    minStatus: string;
  };
}

export interface SelectedEntity {
  type: string;
  id: string;
  name: string;
  details: Record<string, string | number | null>;
  position: { lat: number; lng: number; alt?: number };
}

interface AppState {
  layers: LayerState;
  filters: Filters;
  alertConditions: AlertCondition[];
  geekMode: boolean;
  telemetryLogs: string[];
  alerts: any[];
  timeOffsetHours: number;
  searchQuery: string;
  selectedEntity: SelectedEntity | null;
  
  setSearchQuery: (query: string) => void;
  setTimeOffset: (hours: number) => void;
  setFilter: <T extends keyof Filters>(category: T, key: keyof Filters[T], value: any) => void;
  addAlertCondition: (condition: AlertCondition) => void;
  removeAlertCondition: (id: string) => void;
  toggleAlertCondition: (id: string) => void;
  toggleLayer: (layer: keyof LayerState) => void;
  toggleGeekMode: () => void;
  addTelemetry: (log: string) => void;
  addAlert: (alert: any) => void;
  setSelectedEntity: (entity: SelectedEntity | null) => void;
}

export const useStore = create<AppState>((set) => ({
  layers: {
    showFlights: false,
    showEarthquakes: false,
    showSatellites: true,
    showMaritime: false,
    showVolcanoes: true,
    showInfrastructure: true,
  },
  filters: {
    aviation: {
      minAltitude: 0,
      minSpeed: 0,
      maxSpeed: 2000,
      direction: null,
      showOnGround: true,
    },
    maritime: {
      shipType: 'All',
      destination: '',
    },
    seismic: {
      minMag: 2.0,
      maxDepth: 1000,
      regionQuery: '',
    },
    volcanic: {
      minStatus: 'All',
    },
  },
  alertConditions: [],
  geekMode: false,
  telemetryLogs: [],
  alerts: [],
  timeOffsetHours: 0,
  searchQuery: '',
  selectedEntity: null,
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedEntity: (entity) => set({ selectedEntity: entity }),
  setTimeOffset: (hours) => set({ timeOffsetHours: hours }),
  setFilter: (category, key, value) => set((state) => ({
    filters: {
      ...state.filters,
      [category]: {
        ...state.filters[category],
        [key]: value
      }
    }
  })),
  addAlertCondition: (cond) => set((state) => ({ alertConditions: [...state.alertConditions, cond] })),
  removeAlertCondition: (id) => set((state) => ({ alertConditions: state.alertConditions.filter(c => c.id !== id) })),
  toggleAlertCondition: (id) => set((state) => ({ 
    alertConditions: state.alertConditions.map(c => c.id === id ? { ...c, enabled: !c.enabled } : c) 
  })),
  toggleLayer: (layer) =>
    set((state) => ({
      layers: { ...state.layers, [layer]: !state.layers[layer] },
    })),
  toggleGeekMode: () =>
    set((state) => ({
      geekMode: !state.geekMode,
    })),
  addTelemetry: (log) =>
    set((state) => ({
      telemetryLogs: [log, ...state.telemetryLogs].slice(0, 50),
    })),
  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts].slice(0, 20),
    })),
}));
