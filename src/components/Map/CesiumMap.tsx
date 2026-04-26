import React, { useEffect, useRef } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { useStore } from '../../store/useStore';
import * as satellite from 'satellite.js';

// Icon Constants
const planeIconSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>');
const shipIconSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>');

// Infrastructure Icons
const airportIconSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2z"/><path d="M7 19v2"/><path d="M17 19v2"/><circle cx="12" cy="12" r="3"/></svg>');
const portIconSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M5 12h14"/><path d="M5 12l2 2"/><path d="M19 12l-2 2"/><circle cx="12" cy="12" r="3"/></svg>');
const spaceportIconSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.71-2.13.01-3.01a2.18 2.18 0 0 0-3.01.01Z"/><path d="m12 10 4 4"/><path d="m16 6 4 4"/><path d="m8 6 8 8-2 2H6l-2-2s1.51-2.29 4-6Zm0 0-2-2L2.05 8.1a2 2 0 0 0 0 2.83L4 12.87"/><path d="M22 2s-5.5 1-10 10.5M22 2l-7 3M22 2l-3 7"/></svg>');

// Satellite Icon Variants
const satStandardSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#00f3ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="2" rx="1"/><rect x="9" y="5" width="6" height="14" rx="1"/><path d="M12 2v3"/><path d="M12 19v3"/></svg>');
const satStationSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#00f3ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9h4v6H2z"/><path d="M18 9h4v6h-4z"/><path d="M6 12h12"/><circle cx="12" cy="12" r="2"/><path d="M12 8v8"/></svg>');
const satSmallSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00f3ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="8" height="8" rx="1"/><path d="M12 4v4"/><path d="M12 16v4"/><path d="M4 12h4"/><path d="M16 12h4"/></svg>');

export function CesiumMap() {
  const viewerRef = useRef<HTMLDivElement>(null);
  const viewerInstance = useRef<Cesium.Viewer | null>(null);
  const tilesetRequested = useRef(false);
  const { 
    layers, geekMode, addTelemetry, addAlert,
    timeOffsetHours, filters, alertConditions, searchQuery,
    setSelectedEntity, selectedEntity
  } = useStore();

  const entitiesRef = useRef({
    flights: new Cesium.CustomDataSource('flights'),
    earthquakes: new Cesium.CustomDataSource('earthquakes'),
    satellites: new Cesium.CustomDataSource('satellites'),
    maritime: new Cesium.CustomDataSource('maritime'),
    routes: new Cesium.CustomDataSource('routes'),
    volcanoes: new Cesium.CustomDataSource('volcanoes'),
    infrastructure: new Cesium.CustomDataSource('infrastructure'),
    routeVisuals: new Cesium.CustomDataSource('routeVisuals'),
  });

  const flightDataRaw = useRef<any[]>([]);
  const eqDataRaw = useRef<any[]>([]);
  const satDataRaw = useRef<string[]>([]);
  const satMetadata = useRef<Record<string, any>>({});
  const maritimeDataRaw = useRef<any[]>([]);

  // Initialize Cesium Viewer
  useEffect(() => {
    if (!viewerRef.current) return;

    const viewer = new Cesium.Viewer(viewerRef.current, {
      animation: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      vrButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      navigationHelpButton: false,
      navigationInstructionsInitiallyVisible: false,
      scene3DOnly: true,
      
    });

    viewer.clock.shouldAnimate = true;

    viewer.scene.globe.enableLighting = false; // Disable global lighting for a more "virtual" dark look
    viewer.scene.globe.baseColor = Cesium.Color.BLACK;
    viewer.scene.skyAtmosphere.show = true;
    viewer.scene.skyAtmosphere.hueShift = -0.8;
    viewer.scene.skyAtmosphere.saturationShift = -0.8;
    viewer.scene.skyAtmosphere.brightnessShift = -0.8;

    // Enable post-processing for glow
    viewer.scene.postProcessStages.bloom.enabled = true;
    viewer.scene.postProcessStages.bloom.uniforms.contrast = 120;
    viewer.scene.postProcessStages.bloom.uniforms.brightness = -0.1;
    viewer.scene.postProcessStages.bloom.uniforms.glowOnly = false;
    viewer.scene.postProcessStages.bloom.uniforms.delta = 1.0;
    viewer.scene.postProcessStages.bloom.uniforms.sigma = 2.0;

    // Darken the moon and stars
    viewer.scene.sun.show = false;
    viewer.scene.moon.show = false;

    const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN;
    if (ionToken) {
      Cesium.Ion.defaultAccessToken = ionToken;
    }
    
    // Add country borders with a glowing blue style
    Cesium.GeoJsonDataSource.load('https://raw.githubusercontent.com/datasets/geo-boundaries-world-110m/master/countries.geojson', {
      stroke: Cesium.Color.fromCssColorString('#22d3ee'),
      fill: Cesium.Color.TRANSPARENT,
      strokeWidth: 2
    }).then(dataSource => {
      if (!viewer.isDestroyed()) {
        viewer.dataSources.add(dataSource);
        for (const entity of dataSource.entities.values) {
          if (entity.polygon) {
            // Convert polygon outline to polyline for better glow support
            const hierarchy = entity.polygon.hierarchy?.getValue(viewer.clock.currentTime);
            if (hierarchy && hierarchy.positions) {
              dataSource.entities.add({
                polyline: {
                  positions: hierarchy.positions,
                  width: 2,
                  material: new Cesium.PolylineGlowMaterialProperty({
                    glowPower: 0.2,
                    color: Cesium.Color.fromCssColorString('#22d3ee').withAlpha(0.5)
                  }),
                  distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 20000000)
                }
              });
            }
            entity.polygon.show = new Cesium.ConstantProperty(false) as any; // Hide the original polygon
          }
        }
      }
    });

    // Initialize Base Imagery with Dark Vector Map
    viewer.imageryLayers.removeAll();
    viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
      credit: '© OpenStreetMap contributors, © CARTO',
      subdomains: ['a', 'b', 'c', 'd']
    }));
    addTelemetry('SYS: Vector Map Interface [Active]');

    viewer.dataSources.add(entitiesRef.current.flights);
    viewer.dataSources.add(entitiesRef.current.earthquakes);
    viewer.dataSources.add(entitiesRef.current.satellites);
    viewer.dataSources.add(entitiesRef.current.maritime);
    viewer.dataSources.add(entitiesRef.current.routes);
    viewer.dataSources.add(entitiesRef.current.volcanoes);
    viewer.dataSources.add(entitiesRef.current.infrastructure);
    viewer.dataSources.add(entitiesRef.current.routeVisuals);

    viewerInstance.current = viewer;

    try {
      const bloom = viewer.scene.postProcessStages.bloom;
      if (bloom) {
        bloom.enabled = true;
        bloom.uniforms.glowOnly = false;
        bloom.uniforms.contrast = 150;
        bloom.uniforms.brightness = -0.1;
        bloom.uniforms.delta = 1.5;
      }
    } catch (e) {
      console.warn("Bloom not supported", e);
    }

    addTelemetry('SYS: Engine Initialized [CesiumJS]');

    // Click selection handler
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((click: { position: Cesium.Cartesian2 }) => {
      const pickedObject = viewer.scene.pick(click.position);
      if (Cesium.defined(pickedObject) && pickedObject.id instanceof Cesium.Entity) {
        const entity = pickedObject.id;
        const props = entity.properties?.getValue(viewer.clock.currentTime) || {};
        
        // Extract position for the details panel
        const cartesian = entity.position?.getValue(viewer.clock.currentTime);
        let pos = { lat: 0, lng: 0, alt: 0 };
        if (cartesian) {
          const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
          pos = {
            lat: Cesium.Math.toDegrees(cartographic.latitude),
            lng: Cesium.Math.toDegrees(cartographic.longitude),
            alt: cartographic.height
          };
        }

        setSelectedEntity({
          id: entity.id,
          type: props.type || 'Unknown',
          name: entity.name || props.callsign || props.name || 'Unknown Contact',
          details: props,
          position: pos
        });
        addTelemetry(`SYS: Target Selected [${entity.id}]`);
      } else {
        setSelectedEntity(null);
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    return () => {
      tilesetRequested.current = false;
      handler.destroy();
      viewer.destroy();
      viewerInstance.current = null;
    };
  }, []);

  // Effect to draw O-D routes for selected entity
  useEffect(() => {
    const routeSource = entitiesRef.current.routeVisuals;
    routeSource.entities.removeAll();

    if (!selectedEntity || !selectedEntity.details.originId || !selectedEntity.details.destinationId) return;

    const originId = selectedEntity.details.originId as string;
    const destId = selectedEntity.details.destinationId as string;
    
    // Find infrastructure entities
    const originEntity = entitiesRef.current.infrastructure.entities.getById(originId);
    const destEntity = entitiesRef.current.infrastructure.entities.getById(destId);

    if (!originEntity || !destEntity) return;

    const originPos = originEntity.position?.getValue(Cesium.JulianDate.now());
    const destPos = destEntity.position?.getValue(Cesium.JulianDate.now());

    if (originPos && destPos) {
      const currentPos = Cesium.Cartesian3.fromDegrees(selectedEntity.position.lng, selectedEntity.position.lat, selectedEntity.position.alt || 0);

      // 1. Origin to Current (Trail)
      routeSource.entities.add({
        name: 'Origin Trail',
        polyline: {
          positions: [originPos, currentPos] as any,
          width: 2,
          material: new Cesium.PolylineDashMaterialProperty({
            color: Cesium.Color.CYAN.withAlpha(0.6),
            dashLength: 12
          }) as any,
          arcType: Cesium.ArcType.GEODESIC
        }
      });

      // 2. Current to Destination (Projected)
      routeSource.entities.add({
        name: 'Projected Path',
        polyline: {
          positions: [currentPos, destPos] as any,
          width: 2,
          material: new Cesium.PolylineGlowMaterialProperty({
            color: Cesium.Color.YELLOW.withAlpha(0.8),
            glowPower: 0.1
          }) as any,
          arcType: Cesium.ArcType.GEODESIC
        }
      });

      // 3. Status Labels
      routeSource.entities.add({
        position: originPos,
        label: {
          text: `ORIGIN: ${originEntity.name}`,
          font: '10px Orbitron, sans-serif',
          fillColor: Cesium.Color.CYAN,
          pixelOffset: new Cesium.Cartesian2(0, 20),
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER
        }
      });

      routeSource.entities.add({
        position: destPos,
        label: {
          text: `DESTINATION: ${destEntity.name}`,
          font: '10px Orbitron, sans-serif',
          fillColor: Cesium.Color.YELLOW,
          pixelOffset: new Cesium.Cartesian2(0, 20),
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER
        }
      });
      
      addTelemetry(`SYS: O-D Mapping Synchronized [${selectedEntity.name}]`);
    }
  }, [selectedEntity, addTelemetry]);

  useEffect(() => {
    entitiesRef.current.flights.show = layers.showFlights;
    entitiesRef.current.earthquakes.show = layers.showEarthquakes;
    entitiesRef.current.satellites.show = layers.showSatellites;
    entitiesRef.current.maritime.show = layers.showMaritime;
    entitiesRef.current.routes.show = layers.showMaritime;
    entitiesRef.current.volcanoes.show = layers.showVolcanoes;
    entitiesRef.current.infrastructure.show = layers.showInfrastructure;
  }, [layers]);

  useEffect(() => {
    const viewer = viewerInstance.current;
    if (viewer) {
      viewer.scene.globe.showWaterEffect = geekMode ? false : true;
      const bColor = geekMode ? Cesium.Color.fromCssColorString('#022c02') : Cesium.Color.BLACK;
      viewer.scene.backgroundColor = bColor;
      
      const bloom = viewer.scene.postProcessStages.bloom;
      if (bloom) bloom.uniforms.contrast = geekMode ? 200 : 128;
    }
  }, [geekMode]);

  // Handle Search Fly To
  useEffect(() => {
    const viewer = viewerInstance.current;
    if (!viewer || !searchQuery) return;

    // Very basic geocoder based on coordinates parsing "lat, lon"
    const coords = searchQuery.split(',').map(s => parseFloat(s.trim()));
    if (coords.length === 2 && !isNaN(coords[0]) && !isNaN(coords[1])) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(coords[1], coords[0], 5000000)
      });
      addTelemetry(`SYS: Flying to [${coords[0]}, ${coords[1]}]`);
    } else {
      // Simulation of a search for a flight
      addTelemetry(`SYS: Search query received [${searchQuery}] but requires geocoder.`);
    }
  }, [searchQuery]);

  // Process Flights
  const updateFlights = () => {
    const source = entitiesRef.current.flights;
    source.entities.suspendEvents();
    
    // Filter and process
    const valid = flightDataRaw.current.filter(state => {
      const baro_alt = state[7] || 0;
      const velocity = state[9] || 0; // m/s usually, assume km/h for our filter 
      const true_track = state[10]; // degrees 0-360
      const on_ground = state[8];
      const speedKmH = velocity * 3.6;
      
      if (!filters.aviation.showOnGround && on_ground) return false;
      if (baro_alt < filters.aviation.minAltitude) return false;
      if (speedKmH < filters.aviation.minSpeed || speedKmH > filters.aviation.maxSpeed) return false;
      if (filters.aviation.direction !== null && true_track !== null && true_track !== undefined) {
         let diff = Math.abs(true_track - filters.aviation.direction);
         if (diff > 180) diff = 360 - diff;
         if (diff > 45) return false;
      }
      return true;
    });

    const toProcess = valid.slice(0, 500);
    const currentIds = new Set<string>();
    const timeNow = Cesium.JulianDate.now();

    for (const state of toProcess) {
      const [icao24, callsign, origin, time, last, lon, lat, baro_alt, on_ground, velocity, true_track, originId, destinationId] = state;
      if (lon == null || lat == null) continue;
      
      const id = `flight-${icao24}`;
      currentIds.add(id);
      
      const alt = baro_alt || 0;
      const speedKmH = (velocity || 0) * 3.6;
      const heading = true_track || 0;
      const pos = Cesium.Cartesian3.fromDegrees(lon, lat, alt);
      
      let entity = source.entities.getById(id);
      let posProp = entity?.position as Cesium.SampledPositionProperty;
      
      if (!posProp || !(posProp instanceof Cesium.SampledPositionProperty)) {
        posProp = new Cesium.SampledPositionProperty();
        posProp.forwardExtrapolationType = Cesium.ExtrapolationType.EXTRAPOLATE;
        posProp.forwardExtrapolationDuration = 120;
      }
      
      // Update samples
      posProp.addSample(timeNow, pos);
      
      const dist1M = (speedKmH / 3.6) * 60;
      const lC = (dist1M * Math.cos(heading * Math.PI / 180)) / 111111;
      const lnC = (dist1M * Math.sin(heading * Math.PI / 180)) / (111111 * Math.cos(lat * Math.PI / 180));
      posProp.addSample(Cesium.JulianDate.addSeconds(timeNow, 60, new Cesium.JulianDate()), Cesium.Cartesian3.fromDegrees(lon + lnC, lat + lC, alt));

      if (!entity) {
        source.entities.add({
          id: id,
          position: posProp,
          billboard: {
            image: planeIconSvg,
            scale: 0.8,
            rotation: -Cesium.Math.toRadians(heading),
          },
          path: {
            show: new Cesium.CallbackProperty(() => viewerInstance.current?.selectedEntity?.id === id, false),
            width: 3,
            material: new Cesium.PolylineDashMaterialProperty({ color: Cesium.Color.YELLOW, dashLength: 16 }),
            leadTime: 0,
            trailTime: 600,
          },
          properties: { 
            callsign: callsign?.trim(),
            type: 'Aviation',
            status: alt > 1000 ? 'In Cruise' : 'Climbing/Descending',
            origin: origin || 'Unknown',
            originId: originId || null,
            destinationId: destinationId || null,
            altitude: `${alt.toFixed(0)}m`,
            speed: `${speedKmH.toFixed(0)}km/h`,
            heading: `${heading.toFixed(0)}°`,
            icao24: icao24
          }
        });
      } else {
        // Position property is already updated via posProp reference
        if (entity.billboard) {
            entity.billboard.rotation = new Cesium.ConstantProperty(-Cesium.Math.toRadians(heading));
        }
        // Update properties
        entity.properties = new Cesium.PropertyBag({
          callsign: callsign?.trim(),
          type: 'Aviation',
          status: alt > 1000 ? 'In Cruise' : 'Climbing/Descending',
          origin: origin || 'Unknown',
          altitude: `${alt.toFixed(0)}m`,
          speed: `${speedKmH.toFixed(0)}km/h`,
          heading: `${heading.toFixed(0)}°`,
          icao24: icao24
        }) as any;
      }
    }
    
    // Cleanup
    const allEntities = source.entities.values;
    for (let i = allEntities.length - 1; i >= 0; i--) {
        if (!currentIds.has(allEntities[i].id)) source.entities.remove(allEntities[i]);
    }
    source.entities.resumeEvents();
  };

  // Process Earthquakes
  const updateEarthquakes = () => {
    const source = entitiesRef.current.earthquakes;
    source.entities.suspendEvents();
    
    const currentIds = new Set<string>();

    for (const feature of eqDataRaw.current) {
      const [lon, lat, depth] = feature.geometry.coordinates; // depth is in km
      const mag = feature.properties.mag;
      const title = feature.properties.place;
      const time = feature.properties.time;
      const id = `eq-${time}-${feature.id || title}`;

      const matchesRegion = !filters.seismic.regionQuery || title.toLowerCase().includes(filters.seismic.regionQuery.toLowerCase());

      if (mag >= filters.seismic.minMag && depth <= filters.seismic.maxDepth && matchesRegion) {
        currentIds.add(id);
        currentIds.add(`${id}-ripple-0`);
        currentIds.add(`${id}-ripple-1`);
        currentIds.add(`${id}-ripple-2`);
        currentIds.add(`${id}-conduit`);

        if (source.entities.getById(id)) continue; // Already mapped

        const hypocenterPos = Cesium.Cartesian3.fromDegrees(lon, lat, depth * -1000);
        const surfacePos = Cesium.Cartesian3.fromDegrees(lon, lat, 0);

        // Intensity colors based on magnitude
        let intensityColor;
        if (mag >= 6.0) intensityColor = Cesium.Color.fromCssColorString('#ff0033'); // Glowing Red
        else if (mag >= 4.0) intensityColor = Cesium.Color.fromCssColorString('#ffbf00'); // Amber
        else intensityColor = Cesium.Color.fromCssColorString('#33ff00'); // Green

        const pointScale = (mag || 1) * 3500; 

        // 1. Underground Hypocenter Sphere
        source.entities.add({
          id: id,
          position: hypocenterPos,
          name: title,
          ellipsoid: {
            radii: new Cesium.Cartesian3(pointScale, pointScale, pointScale),
            material: intensityColor.withAlpha(0.7),
            outline: true,
            outlineColor: Cesium.Color.WHITE.withAlpha(0.3),
            outlineWidth: 1
          },
          properties: { 
            type: 'Seismic',
            magnitude: mag,
            depth: `${depth}km`,
            place: title,
            time: feature.properties.time ? new Date(feature.properties.time).toISOString() : 'Unknown',
            status: mag > 5.0 ? 'SIGNIFICANT EVENT DETECTED' : 'Minor tectonic adjustment',
            alertLevel: mag > 6.0 ? 'CRITICAL' : (mag > 4.5 ? 'WATCH' : 'INFORMATIONAL')
          }
        });

        // 2. Vertical Energy Conduit (Cylinder)
        source.entities.add({
          id: `${id}-conduit`,
          position: Cesium.Cartesian3.fromDegrees(lon, lat, (depth * -1000) / 2),
          cylinder: {
            length: depth * 1000,
            topRadius: pointScale * 0.4,
            bottomRadius: pointScale * 0.4,
            material: new Cesium.ColorMaterialProperty(intensityColor.withAlpha(0.2)),
            outline: true,
            outlineColor: intensityColor.withAlpha(0.3),
            outlineWidth: 1
          }
        });

        const volumeSize = (mag || 1) * 2500; // Base size for ripples

        // 3. Epicenter Surface Ripples (Animated Waves)
        const rippleStartTime = Cesium.JulianDate.now();
        [0, 1, 2].forEach((offset) => {
          const minorAxisCallback = new Cesium.CallbackProperty((time) => {
            const elapsed = Cesium.JulianDate.secondsDifference(time, rippleStartTime);
            const phase = (elapsed + offset * 1.5) % 4.5;
            return Math.max(10.0, volumeSize * phase * 2);
          }, false);

          const majorAxisCallback = new Cesium.CallbackProperty((time) => {
            const minorValue = minorAxisCallback.getValue(time) as number;
            return minorValue + 1.0; // Guaranteed to be >= minor
          }, false);

          source.entities.add({
            id: `${id}-ripple-${offset}`,
            position: surfacePos,
            ellipse: {
              semiMinorAxis: minorAxisCallback,
              semiMajorAxis: majorAxisCallback,
              material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty((time) => {
                const elapsed = Cesium.JulianDate.secondsDifference(time, rippleStartTime);
                const phase = (elapsed + offset * 1.5) % 4.5;
                const alpha = Math.max(0, 0.4 * (1 - phase / 4.5));
                return intensityColor.withAlpha(alpha);
              }, false)),
              height: 0
            }
          });
        });
      }
    }

    // Cleanup old events
    const allEntities = source.entities.values;
    for (let i = allEntities.length - 1; i >= 0; i--) {
        if (!currentIds.has(allEntities[i].id)) source.entities.remove(allEntities[i]);
    }
    source.entities.resumeEvents();
  };

  // Update Satellites
  const updateSatellites = async () => {
    // Ensure we have metadata first if possible
    if (Object.keys(satMetadata.current).length === 0) {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL || '/'}api/satellites/catalog`);
        if (res.ok) {
          const csv = await res.text();
          const rows = csv.split('\n').filter(row => row.trim());
          if (rows.length > 1) {
            const headers = rows[0].split(',');
            rows.slice(1).forEach(row => {
              const cols = row.split(',');
              const entry: any = {};
              headers.forEach((h, i) => entry[h.trim()] = cols[i]?.trim());
              if (entry.NORAD_CAT_ID) {
                satMetadata.current[entry.NORAD_CAT_ID] = entry;
              }
            });
            addTelemetry('SYS: SATCAT Metadata Synced');
          }
        }
      } catch (e) {
        console.warn("Failed to fetch SATCAT", e);
      }
    }

    // Filter out empty lines and ensure we have potential 3-line blocks
    const lines = satDataRaw.current.map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 3) return;

    const source = entitiesRef.current.satellites;
    source.entities.suspendEvents();

    const currentSatIds = new Set<string>();
    const timeNow = Cesium.JulianDate.now();

    // Process up to 800 satellites (2400 lines)
    for (let i = 0; i < Math.min(lines.length - 2, 2400); i += 3) {
      const name = lines[i];
      const tle1 = lines[i+1];
      const tle2 = lines[i+2];
      
      if (!tle1.startsWith('1 ') || !tle2.startsWith('2 ')) continue;

      // Extract NORAD ID from line 1
      const noradId = tle1.substring(2, 7).trim();
      const meta = satMetadata.current[noradId] || {};

      const id = `sat-${noradId}`;
      currentSatIds.add(id);

      let entity = source.entities.getById(id);
      
      try {
        const satrec = satellite.twoline2satrec(tle1, tle2);
        
        // Categorization logic
        let satType = 'Standard Satellite';
        let satIcon = satStandardSvg;
        let scale = 0.8;
        
        const upperName = name.toUpperCase();
        const isDecayed = !!meta.DECAY_DATE;
        const isStarlink = upperName.includes('STARLINK');
        const isGNSS = upperName.includes('GPS') || upperName.includes('GLONASS') || upperName.includes('GALILEO') || upperName.includes('BEIDOU');
        const isOneWeb = upperName.includes('ONEWEB');
        
        let color = Cesium.Color.fromCssColorString('#22d3ee'); // Default Active Cyan
        if (isDecayed) {
          color = Cesium.Color.fromCssColorString('#ef4444'); // Decayed Red
        } else if (isStarlink) {
          color = Cesium.Color.fromCssColorString('#f8fafc'); // Starlink White/Silver
        } else if (isGNSS) {
          color = Cesium.Color.fromCssColorString('#facc15'); // GNSS Gold/Yellow
        } else if (isOneWeb) {
          color = Cesium.Color.fromCssColorString('#c084fc'); // OneWeb Purple
        }

        if (upperName.includes('ISS') || upperName.includes('ZARYA') || upperName.includes('TIANGONG') || upperName.includes('CSS')) {
          satType = 'Space Station';
          satIcon = satStationSvg;
          scale = 1.2;
          if (!isDecayed) color = Cesium.Color.fromCssColorString('#f59e0b'); // Station Gold
        } else if (isStarlink || isOneWeb || upperName.includes('CUBESAT') || upperName.includes('SPIRE') || upperName.includes('FLOCK')) {
          satType = 'Small/Constellation';
          satIcon = satSmallSvg;
          scale = 0.6;
        }

        const posProp = new Cesium.SampledPositionProperty();
        posProp.setInterpolationOptions({
          interpolationDegree: 2,
          interpolationAlgorithm: Cesium.HermitePolynomialApproximation
        });
        posProp.forwardExtrapolationType = Cesium.ExtrapolationType.EXTRAPOLATE;
        posProp.backwardExtrapolationType = Cesium.ExtrapolationType.EXTRAPOLATE;

        // addSamples every 2 minutes for smoother paths
        for (let m = -120; m <= 120; m += 2) {
           const sampleTime = Cesium.JulianDate.addMinutes(timeNow, m, new Cesium.JulianDate());
           const jsDate = new Date(Date.now() + timeOffsetHours * 3600000 + m * 60000);
           const p = satellite.propagate(satrec, jsDate);
           if (p.position && typeof p.position !== 'boolean') {
               const gd = satellite.eciToGeodetic(p.position as satellite.EciVec3<number>, satellite.gstime(jsDate));
               const pos = Cesium.Cartesian3.fromDegrees(
                 satellite.degreesLong(gd.longitude), 
                 satellite.degreesLat(gd.latitude), 
                 gd.height * 1000
               );
               posProp.addSample(sampleTime, pos);
           }
        }

        if (!entity) {
          source.entities.add({
              id: id,
              name: name,
              position: posProp,
              billboard: {
                  image: satIcon,
                  scale: scale,
                  color: color.withAlpha(0.8),
                  distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 100000000)
              },
              path: {
                  show: new Cesium.CallbackProperty(() => viewerInstance.current?.selectedEntity?.id === id, false),
                  width: 3,
                  material: new Cesium.PolylineGlowMaterialProperty({ 
                    glowPower: 0.3, 
                    color: color,
                    taperPower: 0.4
                  }),
                  leadTime: 5400,
                  trailTime: 5400,
                  resolution: 1 // Lower resolution value means more segments (higher quality)
              },
              properties: { 
                type: 'Orbital', 
                subType: satType,
                name: name.trim(),
                catalogId: noradId,
                owner: meta.OWNER || 'Unknown',
                launchDate: meta.LAUNCH_DATE || 'Unknown',
                launchSite: meta.LAUNCH_SITE || 'Unknown',
                decayDate: meta.DECAY_DATE || 'N/A',
                orbitalPeriod: meta.PERIOD ? `${meta.PERIOD} min` : 'Unknown',
                inclination: meta.INCLINATION ? `${meta.INCLINATION}°` : 'Unknown',
                apogee: meta.APOGEE ? `${meta.APOGEE} km` : 'Unknown',
                perigee: meta.PERIGEE ? `${meta.PERIGEE} km` : 'Unknown',
                status: meta.DECAY_DATE ? 'De-orbited/Decayed' : 'Active Ops',
                link: `https://www.n2yo.com/satellite/?s=${noradId}`,
                research: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name.trim())}`
              }
          });
        } else {
           entity.position = posProp;
           if (entity.billboard) {
             entity.billboard.color = new Cesium.ConstantProperty(color.withAlpha(0.8));
           }
           if (entity.path) {
             entity.path.material = new Cesium.PolylineGlowMaterialProperty({ 
               glowPower: 0.3, 
               color: color,
               taperPower: 0.4
             }) as any;
           }
           entity.properties = new Cesium.PropertyBag({
                type: 'Orbital', 
                subType: satType,
                name: name.trim(),
                catalogId: noradId,
                owner: meta.OWNER || 'Unknown',
                launchDate: meta.LAUNCH_DATE || 'Unknown',
                launchSite: meta.LAUNCH_SITE || 'Unknown',
                decayDate: meta.DECAY_DATE || 'N/A',
                isStarlink: isStarlink,
                isOneWeb: isOneWeb,
                isGNSS: isGNSS,
                isDecayed: isDecayed,
                orbitalPeriod: meta.PERIOD ? `${meta.PERIOD} min` : 'Unknown',
                inclination: meta.INCLINATION ? `${meta.INCLINATION}°` : 'Unknown',
                apogee: meta.APOGEE ? `${meta.APOGEE} km` : 'Unknown',
                perigee: meta.PERIGEE ? `${meta.PERIGEE} km` : 'Unknown',
                status: isDecayed ? 'Decayed / De-orbited' : 'Active Operations',
                link: `https://www.n2yo.com/satellite/?s=${noradId}`,
                research: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name.trim())}`
           }) as any;
        }
      } catch(e) {
        // Skip
      }
    }
    
    // Cleanup stale satellites
    const allSats = source.entities.values;
    for (let i = allSats.length - 1; i >= 0; i--) {
        if (!currentSatIds.has(allSats[i].id)) source.entities.remove(allSats[i]);
    }
    source.entities.resumeEvents();
  };

  // Process Maritime
  const updateMaritime = () => {
    const source = entitiesRef.current.maritime;
    source.entities.suspendEvents();

    const currentShipIds = new Set<string>();
    const timeNow = Cesium.JulianDate.now();

    for (const ship of maritimeDataRaw.current) {
      if (filters.maritime.shipType !== 'All' && ship.type !== filters.maritime.shipType) continue;
      if (filters.maritime.destination && !ship.destination.toLowerCase().includes(filters.maritime.destination.toLowerCase())) continue;

      const id = `ship-${ship.mmsi}`;
      currentShipIds.add(id);

      let entity = source.entities.getById(id);
      const pos = Cesium.Cartesian3.fromDegrees(ship.lon, ship.lat, 0);

      const dist1M = ((ship.speed || 0) * 1.852 / 3.6) * 60; // knots to m/s
      const lC = (dist1M * Math.cos((ship.heading || 0) * Math.PI / 180)) / 111111;
      const lnC = (dist1M * Math.sin((ship.heading || 0) * Math.PI / 180)) / (111111 * Math.cos(ship.lat * Math.PI / 180));

      let posProp = entity?.position as Cesium.SampledPositionProperty;
      if (!posProp || !(posProp instanceof Cesium.SampledPositionProperty)) {
        posProp = new Cesium.SampledPositionProperty();
        posProp.forwardExtrapolationType = Cesium.ExtrapolationType.EXTRAPOLATE;
        posProp.forwardExtrapolationDuration = 240;
      }

      posProp.addSample(timeNow, pos);
      posProp.addSample(Cesium.JulianDate.addSeconds(timeNow, 60, new Cesium.JulianDate()), Cesium.Cartesian3.fromDegrees(ship.lon + lnC, ship.lat + lC, 0));

      // Color encoding based on ship type
      let shipColor = Cesium.Color.fromCssColorString('#22d3ee'); // Default Cyan
      if (ship.type === 'Military') shipColor = Cesium.Color.RED;
      else if (ship.type === 'Cargo' || ship.type === 'Tanker') shipColor = Cesium.Color.YELLOW;
      else if (ship.type === 'Passenger') shipColor = Cesium.Color.GREEN;

      if (!entity) {
        source.entities.add({
            id: id,
            position: posProp,
            billboard: {
                image: shipIconSvg,
                scale: 0.8,
                rotation: -Cesium.Math.toRadians(ship.heading || 0),
                color: shipColor
            },
            path: {
                show: new Cesium.CallbackProperty(() => viewerInstance.current?.selectedEntity?.id === id, false),
                width: 3,
                material: new Cesium.PolylineGlowMaterialProperty({ glowPower: 0.2, color: shipColor }),
                leadTime: 0,
                trailTime: 1200,
            },
            properties: { 
                type: 'Maritime',
                shipType: ship.type,
                name: ship.name,
                flag: ship.flag,
                built: ship.built,
                gt: `${ship.gt.toLocaleString()} tons`,
                dwt: `${ship.dwt.toLocaleString()} tons`,
                draught: `${ship.draught}m`,
                voyageProgress: `${(Math.random() * 100).toFixed(1)}%`,
                loadStatus: Math.random() > 0.3 ? 'LADEN' : 'BALLAST',
                originId: ship.originId,
                destinationId: ship.destinationId,
                destination: ship.destination || 'AD-HOC ROUTE',
                eta: ship.eta ? new Date(ship.eta).toLocaleString() : 'N/A',
                mmsi: ship.mmsi,
                speed: `${(ship.speed || 0).toFixed(1)}kn`,
                heading: `${(ship.heading || 0).toFixed(0)}°`,
                status: ship.status || 'Under Way'
            }
        });
      } else {
        if (entity.billboard) {
            entity.billboard.rotation = new Cesium.ConstantProperty(-Cesium.Math.toRadians(ship.heading || 0));
            entity.billboard.color = new Cesium.ConstantProperty(shipColor);
        }
        entity.properties = new Cesium.PropertyBag({ 
            type: 'Maritime',
            shipType: ship.type,
            name: ship.name,
            flag: ship.flag,
            built: ship.built,
            gt: `${ship.gt.toLocaleString()} tons`,
            dwt: `${ship.dwt.toLocaleString()} tons`,
            draught: `${ship.draught}m`,
            voyageProgress: `${(Math.random() * 100).toFixed(1)}%`,
            loadStatus: Math.random() > 0.3 ? 'LADEN' : 'BALLAST',
            originId: ship.originId,
            destinationId: ship.destinationId,
            destination: ship.destination || 'AD-HOC ROUTE',
            eta: ship.eta ? new Date(ship.eta).toLocaleString() : 'N/A',
            mmsi: ship.mmsi,
            speed: `${(ship.speed || 0).toFixed(1)}kn`,
            heading: `${(ship.heading || 0).toFixed(0)}°`,
            status: ship.status || 'Under Way'
        }) as any;
      }
    }
    
    // Cleanup
    const allShips = source.entities.values;
    for (let i = allShips.length - 1; i >= 0; i--) {
        if (!currentShipIds.has(allShips[i].id)) source.entities.remove(allShips[i]);
    }
    source.entities.resumeEvents();
  };

  useEffect(() => { updateFlights() }, [filters.aviation, layers.showFlights]);
  useEffect(() => { updateEarthquakes() }, [filters.seismic, layers.showEarthquakes]);
  // Volcanoes fetch fix
  const updateVolcanoes = () => {
    if (!layers.showVolcanoes) return;
    
    fetch(`${import.meta.env.BASE_URL || '/'}api/volcanoes`)
      .then(r => {
        if (!r.ok) throw new Error("Fetch failed");
        return r.json();
      })
      .then(data => {
        const source = entitiesRef.current.volcanoes;
        data.volcanoes.forEach((v: any) => {
          const id = `volcano-${v.name}`;
          let entity = source.entities.getById(id);
          
          if (!entity) {
            entity = source.entities.add({
              id,
              name: v.name,
              position: Cesium.Cartesian3.fromDegrees(v.lon, v.lat),
              point: {
                pixelSize: 8,
                color: v.alert === 'Red' ? Cesium.Color.RED : (v.alert === 'Orange' ? Cesium.Color.ORANGE : Cesium.Color.YELLOW),
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 2,
                heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
              },
              label: {
                text: v.name,
                font: '10px Orbitron, monospace',
                fillColor: Cesium.Color.WHITE,
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 2,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                pixelOffset: new Cesium.Cartesian2(0, -15),
                heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
                distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000)
              },
              properties: {
                type: 'Volcanic',
                status: v.status,
                alert: v.alert,
                volcanoType: v.type,
                lastObserved: new Date().toLocaleTimeString()
              }
            });
          }
        });
        addTelemetry('SYS: Volcanic Telemetry [Synced]');
      });
  };

  useEffect(() => { updateMaritime() }, [filters.maritime, layers.showMaritime]);
  useEffect(() => { updateSatellites() }, [timeOffsetHours, layers.showSatellites]);
  useEffect(() => { updateVolcanoes() }, [layers.showVolcanoes]);

  const updateInfrastructure = () => {
    if (!layers.showInfrastructure) return;
    
    fetch(`${import.meta.env.BASE_URL || '/'}api/infrastructure`)
      .then(r => r.ok ? r.json() : Promise.reject("Fetch failed"))
      .then(data => {
        const source = entitiesRef.current.infrastructure;
        source.entities.suspendEvents();
        
        data.infrastructure.forEach((item: any) => {
          let entity = source.entities.getById(item.id);
          if (!entity) {
            let icon = airportIconSvg;
            let color = Cesium.Color.fromCssColorString('#22d3ee');
            if (item.type === 'Port') {
              icon = portIconSvg;
              color = Cesium.Color.fromCssColorString('#34d399');
            } else if (item.type === 'Spaceport') {
              icon = spaceportIconSvg;
              color = Cesium.Color.fromCssColorString('#f87171');
            }

            entity = source.entities.add({
              id: item.id,
              name: item.name,
              position: Cesium.Cartesian3.fromDegrees(item.lon, item.lat),
              point: {
                pixelSize: 4,
                color: color.withAlpha(0.8),
                outlineColor: Cesium.Color.WHITE.withAlpha(0.2),
                outlineWidth: 1,
                distanceDisplayCondition: new Cesium.DistanceDisplayCondition(5000000, 50000000)
              },
              billboard: {
                image: icon,
                scale: 0.7,
                color: color,
                heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
                distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8000000),
                scaleByDistance: new Cesium.NearFarScalar(500000, 1.2, 8000000, 0.4)
              },
              label: {
                text: item.name,
                font: '10px Orbitron, monospace',
                fillColor: color,
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 2,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                pixelOffset: new Cesium.Cartesian2(0, -25),
                heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
                distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 4000000),
                scaleByDistance: new Cesium.NearFarScalar(100000, 1.0, 4000000, 0.5)
              },
              properties: {
                ...item,
                type: 'Infrastructure',
                category: item.type
              }
            });
          }
        });
        source.entities.resumeEvents();
        addTelemetry('SYS: Infrastructure Points [Mapped]');
      }).catch(e => console.warn("Infrastructure fetch failed", e));
  };

  useEffect(() => { updateInfrastructure() }, [layers.showInfrastructure]);

  // Fetch Maritime Routes
  useEffect(() => {
    if (!layers.showMaritime) return;
    const source = entitiesRef.current.routes;
    if (source.entities.values.length > 0) return; // Only load once

    fetch(`${import.meta.env.BASE_URL || '/'}api/maritime/routes`)
      .then(r => {
        if (!r.ok) throw new Error("Fetch failed");
        return r.json();
      })
      .then(data => {
        Cesium.GeoJsonDataSource.load(data, {
          stroke: Cesium.Color.fromCssColorString('#10b981').withAlpha(0.2), // Faded base
          strokeWidth: 2,
          clampToGround: true
        }).then(ds => {
          ds.entities.values.forEach(entity => {
            if (entity.polyline) {
              // Add a glowing pulsed version for the lanes
              source.entities.add({
                name: entity.name,
                polyline: {
                  positions: entity.polyline.positions,
                  width: 2,
                  material: new Cesium.PolylineDashMaterialProperty({
                    color: Cesium.Color.fromCssColorString('#10b981').withAlpha(0.4),
                    dashLength: 16,
                  }),
                  clampToGround: true,
                  zIndex: -1
                }
              });
              
              // Low-glow base line
              source.entities.add({
                polyline: {
                  positions: entity.polyline.positions,
                  width: 1,
                  material: Cesium.Color.fromCssColorString('#10b981').withAlpha(0.1),
                  clampToGround: true,
                  zIndex: -2
                }
              });
            }
          });
        });
        addTelemetry('SYS: Maritime Lanes Loaded');
      });
      
    // Major Ports / Hubs
    const hubs = [
      { name: "SHANGHAI-HUB", lat: 31.2, lon: 121.5 },
      { name: "SINGAPORE-SQU", lat: 1.3, lon: 103.8 },
      { name: "ROTTERDAM-GATE", lat: 51.9, lon: 4.1 },
      { name: "LONG-BEACH-LOG", lat: 33.7, lon: -118.2 },
      { name: "NEW-YORK-TERM", lat: 40.7, lon: -74.0 },
      { name: "SUEZ-CONDUIT", lat: 29.9, lon: 32.5 },
      { name: "PANAMA-LOCKS", lat: 9.3, lon: -79.9 }
    ];
    
    hubs.forEach(hub => {
      source.entities.add({
        position: Cesium.Cartesian3.fromDegrees(hub.lon, hub.lat, 0),
        point: {
          pixelSize: 4,
          color: Cesium.Color.fromCssColorString('#34d399'),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 1,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
        },
        label: {
          text: hub.name,
          font: '8px Orbitron, monospace',
          fillColor: Cesium.Color.fromCssColorString('#34d399'),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -6),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5000000)
        }
      });
    });

  }, [layers.showMaritime]);

  // Alert Checking
  const checkAlerts = () => {
    alertConditions.filter(c => c.enabled).forEach(cond => {
      if (cond.type === 'seismic') {
        const events = eqDataRaw.current.filter(f => f.properties.mag >= (cond.minMagnitude || 4.0));
        events.forEach(e => {
          if (!useStore.getState().alerts.find(a => a.id === `eq-${e.properties.time}-${cond.id}`)) {
            if (!cond.regionQuery || e.properties.place.toLowerCase().includes(cond.regionQuery.toLowerCase())) {
              addAlert({ id: `eq-${e.properties.time}-${cond.id}`, title: `Alert: ${cond.name}`, location: e.properties.place, mag: e.properties.mag, color: '#f43f5e' });
            }
          }
        });
      } else if (cond.type === 'maritime') {
        const triggers = maritimeDataRaw.current.filter(s => cond.shipType && cond.shipType !== 'All' ? s.type === cond.shipType : true);
        triggers.forEach(s => {
          if (!useStore.getState().alerts.find(a => a.id === `ship-${s.mmsi}-${cond.id}`)) {
             addAlert({ id: `ship-${s.mmsi}-${cond.id}`, title: `Alert: ${cond.name}`, location: `${s.lat.toFixed(2)}, ${s.lon.toFixed(2)}`, type: s.type, color: '#10b981' });
          }
        });
      } else if (cond.type === 'orbital') {
        // Mocking orbital proximity check for performance reasons
        if (Math.random() < 0.1 && satDataRaw.current.length > 0) {
           const id = `orb-${Math.floor(Math.random() * 1000)}-${cond.id}`;
           if (!useStore.getState().alerts.find(a => a.id === id)) {
              addAlert({ id, title: `Alert: ${cond.name}`, location: `Proximity breach near ${cond.regionQuery}`, type: 'PROXIMITY', color: '#22d3ee' });
           }
        }
      }
    });
  };

  useEffect(() => {
    checkAlerts();
  }, [eqDataRaw.current, maritimeDataRaw.current, alertConditions]);

  // Data Fetching
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const fetchAll = () => {
      const baseUrl = import.meta.env.BASE_URL || '/';
      if (layers.showFlights) {
        fetch(`${baseUrl}api/flights`, { signal })
          .then(r => r.ok ? r.json() : Promise.reject(`Status ${r.status}`))
          .then(d => {
            if (d.states && !signal.aborted) {
              flightDataRaw.current = d.states;
              addTelemetry(`RX: Aviation [${d.states.length} contacts]`);
              updateFlights();
            }
          }).catch(e => console.warn("Flights fetch failed", e));
      }
      
      if (layers.showEarthquakes) {
        fetch(`${baseUrl}api/earthquakes`, { signal })
          .then(r => r.ok ? r.json() : Promise.reject(`Status ${r.status}`))
          .then(d => {
            if (featureCount(d) > 0 && !signal.aborted) {
              eqDataRaw.current = d.features;
              addTelemetry(`RX: Seismic [${d.features.length} events]`);
              updateEarthquakes();
              checkAlerts();
            }
          }).catch(e => console.warn("Earthquakes fetch failed", e));
      }

      if (layers.showSatellites) {
        fetch(`${baseUrl}api/satellites`, { signal })
          .then(r => r.ok ? r.text() : Promise.reject(`Status ${r.status}`))
          .then(t => {
            if (!signal.aborted) {
              const lines = t.split('\n');
              satDataRaw.current = lines;
              addTelemetry(`RX: Orbital [${Math.floor(lines.length/3)} TLEs]`);
              updateSatellites();
            }
          }).catch(e => console.warn("Satellites fetch failed", e));
      }

      if (layers.showMaritime) {
        fetch(`${baseUrl}api/maritime`, { signal })
          .then(r => r.ok ? r.json() : Promise.reject(`Status ${r.status}`))
          .then(d => {
            if (d.ships && !signal.aborted) {
              maritimeDataRaw.current = d.ships;
              addTelemetry(`RX: Maritime [${d.ships.length} vessels]`);
              updateMaritime();
              checkAlerts();
            }
          }).catch(e => console.warn("Maritime fetch failed", e));
      }
    };

    function featureCount(d: any) {
      return d && d.features ? d.features.length : 0;
    }

    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [layers.showFlights, layers.showEarthquakes, layers.showSatellites, layers.showMaritime]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#01040a]">
      <div ref={viewerRef} className="absolute inset-0 w-full h-full" />
      {/* Heavy Vignette for Deep Space Vibe */}
      <div className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(2,6,23,0.8)_100%)]" />
    </div>
  );
}
