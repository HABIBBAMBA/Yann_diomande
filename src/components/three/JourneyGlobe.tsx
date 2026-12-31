'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { feature } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-110m.json';
import type { CareerMilestoneRow } from '@/types/database';
import { SceneErrorBoundary, useCanRender3D } from './useCanRender3D';

interface GlobePoint {
  key: string;
  label: string;
  shortLabel: string;
  country: string;
  lat: number;
  lng: number;
  dateLabel: string;
  title: string;
  description: string;
  color: string;
  legDistanceKm: number | null;
}

const CITY_COLORS: Record<string, string> = {
  abidjan: '#F77F00',
  daytona: '#F4F1EA',
  legan: '#0E6E4E',
  leipzig: '#FF9626',
  madrid: '#E6B84C',
};

function resolveCityColor(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes('abidjan')) return CITY_COLORS.abidjan;
  if (lower.includes('daytona') || lower.includes('floride')) return CITY_COLORS.daytona;
  if (lower.includes('legan')) return CITY_COLORS.legan;
  if (lower.includes('leipzig')) return CITY_COLORS.leipzig;
  return CITY_COLORS.madrid;
}

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatCoords(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'O';
  return `${Math.abs(lat).toFixed(2)}° ${latDir} · ${Math.abs(lng).toFixed(2)}° ${lngDir}`;
}

function targetQuaternionForLatLng(lat: number, lng: number): THREE.Quaternion {
  const u = latLngToVector3(lat, lng, 1);
  const yaw = Math.atan2(-u.x, u.z);
  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const qPitch = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    (lat * Math.PI) / 180
  );
  return qPitch.multiply(qYaw);
}

/**
 * Génère deux textures procédurales haute définition (2048×1024) à partir
 * des vrais polygones Natural Earth (`world-atlas/countries-110m.json`) :
 * - `colorMap` : océans saphir profond, continents sculptés, frontières dorées et lumières nocturnes
 * - `roughnessMap` : océans lisses réfléchissants vs terres mates en relief
 */
function buildEarthTextures(): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 2048;
  const height = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rctx = roughCanvas.getContext('2d')!;

  // 1. Océan profond avec dégradé polaire subtil
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#0B1D33');
  oceanGrad.addColorStop(0.18, '#08182C');
  oceanGrad.addColorStop(0.5, '#071B34');
  oceanGrad.addColorStop(0.82, '#08182C');
  oceanGrad.addColorStop(1, '#0C1F36');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Océan lisse dans la roughness map (gris moyen => reflets lumineux)
  rctx.fillStyle = '#545454';
  rctx.fillRect(0, 0, width, height);

  // 2. Graticule discret (méridiens & parallèles tous les 30°)
  ctx.strokeStyle = 'rgba(130, 178, 224, 0.08)';
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let lng = -150; lng <= 180; lng += 30) {
    const x = ((lng + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // 3. Projection des polygones Natural Earth (gestion du saut antiméridien)
  const topology = countriesAtlas as unknown as Parameters<typeof feature>[0] & {
    objects: { countries: Parameters<typeof feature>[1] };
  };
  const geo = feature(topology, topology.objects.countries) as unknown as {
    features: Array<{
      geometry: {
        type: 'Polygon' | 'MultiPolygon';
        coordinates: number[][][] | number[][][][];
      };
    }>;
  };

  const traceRing = (c: CanvasRenderingContext2D, ring: number[][]) => {
    let prevLng: number | null = null;
    for (let i = 0; i < ring.length; i++) {
      const [lng, lat] = ring[i];
      const x = ((lng + 180) / 360) * width;
      const y = ((90 - lat) / 180) * height;
      if (i === 0 || (prevLng !== null && Math.abs(lng - prevLng) > 180)) {
        c.moveTo(x, y);
      } else {
        c.lineTo(x, y);
      }
      prevLng = lng;
    }
    c.closePath();
  };

  const traceFeature = (
    c: CanvasRenderingContext2D,
    geom: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] }
  ) => {
    if (geom.type === 'Polygon') {
      const rings = geom.coordinates as number[][][];
      rings.forEach((ring) => traceRing(c, ring));
    } else if (geom.type === 'MultiPolygon') {
      const polys = geom.coordinates as number[][][][];
      polys.forEach((rings) => rings.forEach((ring) => traceRing(c, ring)));
    }
  };

  // Halo côtier bleu-argenté doux
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 168, 224, 0.24)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  geo.features.forEach((f) => f.geometry && traceFeature(ctx, f.geometry));
  ctx.stroke();
  ctx.restore();

  // Masse continentale chaude ardoise-émeraude
  const landGrad = ctx.createLinearGradient(0, 0, 0, height);
  landGrad.addColorStop(0, '#2B3A49');
  landGrad.addColorStop(0.28, '#22313F');
  landGrad.addColorStop(0.5, '#1F303B');
  landGrad.addColorStop(0.75, '#1B2A35');
  landGrad.addColorStop(1, '#2D3C4A');

  ctx.beginPath();
  geo.features.forEach((f) => f.geometry && traceFeature(ctx, f.geometry));
  ctx.fillStyle = landGrad;
  ctx.fill('evenodd');

  // Frontières fines champagne + côtes nettes
  ctx.strokeStyle = 'rgba(224, 184, 101, 0.2)';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Terres mates dans la roughness map (blanc cassé => relief sec)
  rctx.beginPath();
  geo.features.forEach((f) => f.geometry && traceFeature(rctx, f.geometry));
  rctx.fillStyle = '#E0E0E0';
  rctx.fill('evenodd');

  // 4. Lumières nocturnes dorées sur les grandes métropoles mondiales
  const hubs: Array<[number, number, number]> = [
    // [lat, lng, radius]
    [5.36, -4.01, 10], // Abidjan
    [6.52, 3.38, 9], // Lagos
    [14.7, -17.45, 6], // Dakar
    [33.57, -7.59, 7], // Casablanca
    [30.04, 31.23, 9], // Cairo
    [-26.2, 28.04, 7], // Johannesburg
    [40.42, -3.7, 10], // Madrid
    [41.38, 2.17, 7], // Barcelona
    [48.86, 2.35, 11], // Paris
    [51.51, -0.13, 11], // London
    [51.34, 12.37, 8], // Leipzig
    [52.52, 13.4, 9], // Berlin
    [45.46, 9.19, 8], // Milan
    [41.9, 12.5, 7], // Rome
    [41.01, 28.98, 8], // Istanbul
    [29.21, -81.02, 8], // Daytona Beach
    [25.76, -80.19, 9], // Miami
    [40.71, -74.01, 12], // New York
    [34.05, -118.24, 10], // LA
    [19.43, -99.13, 8], // Mexico City
    [-23.55, -46.63, 10], // São Paulo
    [-34.6, -58.38, 8], // Buenos Aires
    [25.2, 55.27, 8], // Dubai
    [19.08, 72.88, 9], // Mumbai
    [35.68, 139.69, 10], // Tokyo
  ];

  for (const [lat, lng, r] of hubs) {
    const cx = ((lng + 180) / 360) * width;
    const cy = ((90 - lat) / 180) * height;
    const glow = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r);
    glow.addColorStop(0, 'rgba(255, 228, 150, 0.85)');
    glow.addColorStop(0.35, 'rgba(242, 188, 86, 0.35)');
    glow.addColorStop(1, 'rgba(242, 188, 86, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;
  colorMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 2;
  roughnessMap.needsUpdate = true;

  return { colorMap, roughnessMap };
}

function AtmosphereHalo({ radius }: { radius: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float facing = max(dot(vNormal, -viewDir), 0.0);
            float glow = clamp(pow(facing, 2.1) * 2.1, 0.0, 0.72);
            vec3 color = mix(vec3(0.20, 0.56, 0.96), vec3(0.95, 0.80, 0.44), clamp(facing * 1.4, 0.0, 1.0) * 0.35);
            gl_FragColor = vec4(color, glow);
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => () => mat.dispose(), [mat]);

  return (
    <mesh material={mat} scale={[1.14, 1.14, 1.14]}>
      <sphereGeometry args={[radius, 48, 48]} />
    </mesh>
  );
}

function Starfield() {
  const geo = useMemo(() => {
    const count = 650;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Distribution déterministe sur sphère céleste (évite mismatch SSR)
      const u = ((i * 73.137) % 1000) / 1000;
      const v = ((i * 31.719) % 1000) / 1000;
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 8.5 + (i % 5) * 1.1;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <points geometry={geo}>
      <pointsMaterial
        color="#F8F0DC"
        size={0.045}
        transparent
        opacity={0.72}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function CityBeacon({
  point,
  radius,
  active,
  onSelect,
}: {
  point: GlobePoint;
  radius: number;
  active: boolean;
  onSelect: (p: GlobePoint) => void;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const pos = useMemo(
    () => latLngToVector3(point.lat, point.lng, radius + 0.015),
    [point.lat, point.lng, radius]
  );

  const quat = useMemo(() => {
    const normal = pos.clone().normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  }, [pos]);

  useFrame((state) => {
    if (!ringRef.current) return;
    const t = (state.clock.elapsedTime * (active ? 1.4 : 0.75) + point.lat * 0.03) % 1;
    const scale = 1 + t * (active ? 2.4 : 1.5);
    ringRef.current.scale.set(scale, scale, 1);
    const mat = ringRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - t) * (active ? 0.85 : 0.42);
  });

  return (
    <group position={pos} quaternion={quat}>
      {/* Point cliquable central */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect(point);
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[active ? 0.068 : 0.044, 16, 16]} />
        <meshStandardMaterial
          color={active ? '#FFFFFF' : point.color}
          emissive={point.color}
          emissiveIntensity={active ? 1.8 : 1.1}
        />
      </mesh>

      {/* Colonne verticale lumineuse fine sur la ville active */}
      {active && (
        <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.016, 0.28, 10]} />
          <meshBasicMaterial color={point.color} transparent opacity={0.85} />
        </mesh>
      )}

      {/* Onde sonar concentrique */}
      <mesh ref={ringRef} position={[0, 0, 0.004]}>
        <ringGeometry args={[0.055, 0.072, 28]} />
        <meshBasicMaterial
          color={point.color}
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function GlobeScene({
  points,
  onSelect,
  selected,
  flyTarget,
  onStopFly,
}: {
  points: GlobePoint[];
  onSelect: (p: GlobePoint) => void;
  selected: GlobePoint | null;
  flyTarget: THREE.Quaternion | null;
  onStopFly: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const isUserDraggingRef = useRef(false);
  const radius = 1.68;

  const { colorMap, roughnessMap } = useMemo(() => buildEarthTextures(), []);

  const arcs = useMemo(() => {
    const items: Array<{
      curve: THREE.QuadraticBezierCurve3;
      geometry: THREE.TubeGeometry;
      color: string;
    }> = [];
    for (let i = 0; i < points.length - 1; i++) {
      const start = latLngToVector3(points[i].lat, points[i].lng, radius + 0.015);
      const end = latLngToVector3(points[i + 1].lat, points[i + 1].lng, radius + 0.015);
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      mid.normalize().multiplyScalar(radius + 0.12 + dist * 0.28);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const geometry = new THREE.TubeGeometry(curve, 48, 0.011, 8, false);
      items.push({ curve, geometry, color: points[i + 1].color });
    }
    return items;
  }, [points, radius]);

  // Orientation initiale centrée sur le couloir Atlantique (Afrique ↔ Floride ↔ Europe)
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.quaternion.copy(targetQuaternionForLatLng(26, -24));
    }
  }, []);

  useEffect(() => {
    return () => {
      colorMap.dispose();
      roughnessMap.dispose();
      arcs.forEach((a) => a.geometry.dispose());
    };
  }, [colorMap, roughnessMap, arcs]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    // Rotation douce vers la ville choisie (cède la main dès que l'utilisateur glisse)
    if (flyTarget && !isUserDraggingRef.current) {
      const step = 1 - Math.exp(-delta * 4.2);
      grp.quaternion.slerp(flyTarget, step);
      if (grp.quaternion.angleTo(flyTarget) < 0.008) {
        grp.quaternion.copy(flyTarget);
        onStopFly();
      }
    } else if (!isUserDraggingRef.current && !selected) {
      grp.rotateY(delta * 0.08);
    }

    // Fait filer une particule lumineuse sur chaque arc de voyage
    arcs.forEach((arc, i) => {
      const mesh = pulseRefs.current[i];
      if (!mesh) return;
      const t = (state.clock.elapsedTime * 0.28 + i * 0.22) % 1;
      const pos = arc.curve.getPoint(t);
      mesh.position.copy(pos);
    });
  });

  return (
    <>
      <ambientLight intensity={0.48} color="#DCE8FF" />
      <hemisphereLight args={['#B8D8FF', '#121826', 0.55]} />
      <directionalLight position={[5, 4, 5]} intensity={1.9} color="#FFF4DE" />
      <directionalLight position={[-6, -2, -3]} intensity={0.65} color="#4A8FE7" />
      <pointLight position={[2, 3, 4]} intensity={1.1} color="#F2CC76" distance={12} />

      <Starfield />

      <group ref={groupRef}>
        {/* Terre haute définition avec continents réels Natural Earth */}
        <mesh>
          <sphereGeometry args={[radius, 64, 64]} />
          <meshStandardMaterial
            map={colorMap}
            roughnessMap={roughnessMap}
            roughness={0.85}
            metalness={0.14}
          />
        </mesh>

        {/* Voile atmosphérique interne subtil */}
        <mesh>
          <sphereGeometry args={[radius + 0.006, 48, 48]} />
          <meshBasicMaterial
            color="#58A6FF"
            transparent
            opacity={0.04}
            depthWrite={false}
          />
        </mesh>

        {/* Arcs de trajet colorés & comètes lumineuses */}
        {arcs.map((arc, i) => (
          <group key={`arc-${i}`}>
            <mesh geometry={arc.geometry}>
              <meshBasicMaterial color={arc.color} transparent opacity={0.82} />
            </mesh>
            <mesh
              ref={(el) => {
                pulseRefs.current[i] = el;
              }}
            >
              <sphereGeometry args={[0.03, 12, 12]} />
              <meshBasicMaterial color="#FFFBF2" />
            </mesh>
          </group>
        ))}

        {/* Balises des 5 étapes */}
        {points.map((p) => (
          <CityBeacon
            key={p.key}
            point={p}
            radius={radius}
            active={selected?.key === p.key}
            onSelect={onSelect}
          />
        ))}
      </group>

      {/* Halo atmosphérique externe (Fresnel) */}
      <AtmosphereHalo radius={radius} />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        rotateSpeed={0.55}
        enableDamping
        dampingFactor={0.08}
        onStart={() => {
          isUserDraggingRef.current = true;
          onStopFly();
        }}
        onEnd={() => {
          isUserDraggingRef.current = false;
        }}
      />
    </>
  );
}

interface JourneyGlobeProps {
  milestones: CareerMilestoneRow[];
  accentColor: string;
}

/**
 * Globe 3D réaliste du parcours (Natural Earth, atmosphère Fresnel, arcs animés).
 * Alimenté exclusivement par les coordonnées vérifiées en base Supabase.
 */
export function JourneyGlobe({ milestones, accentColor }: JourneyGlobeProps) {
  const can3D = useCanRender3D();

  const { points, totalKm } = useMemo(() => {
    const seen = new Set<string>();
    const list: GlobePoint[] = [];
    let sumKm = 0;

    for (const m of milestones) {
      if (m.latitude === null || m.longitude === null || !m.location_name) continue;
      const locKey = `${m.location_name}-${m.country_name ?? ''}`;
      if (seen.has(locKey)) continue;
      seen.add(locKey);

      const lat = Number(m.latitude);
      const lng = Number(m.longitude);
      const prev = list[list.length - 1];
      const legDistanceKm = prev ? haversineKm(prev.lat, prev.lng, lat, lng) : null;
      if (legDistanceKm !== null) sumKm += legDistanceKm;

      list.push({
        key: m.milestone_key,
        label: m.location_name,
        shortLabel: m.location_name.split(' ')[0],
        country: m.country_name ?? '',
        lat,
        lng,
        dateLabel: m.date_label,
        title: m.title,
        description: m.description,
        color: resolveCityColor(m.location_name),
        legDistanceKm,
      });
    }

    return { points: list, totalKm: sumKm };
  }, [milestones]);

  const [selected, setSelected] = useState<GlobePoint | null>(points[0] ?? null);
  const [flyTarget, setFlyTarget] = useState<THREE.Quaternion | null>(null);

  const handleSelect = (p: GlobePoint) => {
    setSelected(p);
    setFlyTarget(targetQuaternionForLatLng(p.lat, p.lng));
  };

  if (points.length === 0) return null;

  return (
    <section
      className="overflow-hidden rounded-[var(--radius-xl)] border"
      style={{
        borderColor: 'rgba(224, 184, 101, 0.24)',
        background:
          'linear-gradient(135deg, rgba(8, 13, 24, 0.96) 0%, rgba(10, 12, 18, 0.94) 100%)',
        boxShadow: '0 28px 80px -30px rgba(0, 0, 0, 0.85)',
      }}
    >
      <div className="grid lg:grid-cols-5">
        <div
          className="relative h-[360px] lg:col-span-3 lg:h-[430px]"
          style={{
            background:
              'radial-gradient(ellipse 70% 70% at 50% 50%, rgba(28, 66, 118, 0.28) 0%, rgba(4, 7, 13, 0.98) 76%)',
          }}
        >
          {can3D.ready && can3D.enabled ? (
            <SceneErrorBoundary
              fallback={
                <div
                  className="flex h-full items-center justify-center p-6 text-center text-sm"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Globe 3D indisponible — sélectionnez une étape dans la liste.
                </div>
              }
            >
              <Canvas camera={{ position: [0, 0.2, 4.65], fov: 40 }} dpr={[1, 2]}>
                <GlobeScene
                  points={points}
                  selected={selected}
                  flyTarget={flyTarget}
                  onStopFly={() => setFlyTarget(null)}
                  onSelect={handleSelect}
                />
              </Canvas>
            </SceneErrorBoundary>
          ) : (
            <div
              className="flex h-full items-center justify-center p-6 text-center text-sm"
              style={{ color: 'var(--text-muted)' }}
            >
              {can3D.reason ?? 'Chargement du globe…'}
            </div>
          )}

          {/* Indication discrète d'interaction */}
          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-4 font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-[0.14em]"
            style={{ color: 'rgba(245, 242, 234, 0.45)' }}
          >
            Glisser pour pivoter · Cliquer sur une étape
          </p>
        </div>

        <div
          className="flex flex-col justify-between gap-5 border-t p-6 sm:p-7 lg:col-span-2 lg:border-s lg:border-t-0"
          style={{ borderColor: 'var(--theme-border)' }}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p
                className="font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.16em]"
                style={{ color: 'var(--text-faint)' }}
              >
                Parcours · {points.length} escales
              </p>
              {totalKm > 0 && (
                <span
                  className="rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.62rem] font-semibold tabular-nums"
                  style={{
                    borderColor: 'var(--theme-border-strong)',
                    backgroundColor: 'var(--theme-surface-tint)',
                    color: 'var(--theme-accent)',
                  }}
                >
                  {totalKm.toLocaleString('fr-FR')} km
                </span>
              )}
            </div>

            {selected && (
              <div className="space-y-2.5">
                <p
                  className="inline-flex items-center gap-2 text-xs font-semibold"
                  style={{ color: 'var(--theme-accent)' }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: selected.color }}
                  />
                  <span>
                    {selected.dateLabel}
                    {selected.country ? ` · ${selected.country}` : ''}
                  </span>
                </p>

                <h3
                  className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {selected.label}
                </h3>

                <p
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {selected.description}
                </p>

                <dl
                  className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-3 font-[family-name:var(--font-mono)] text-[0.66rem] tabular-nums"
                  style={{
                    borderColor: 'var(--theme-border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <div>
                    <dt className="uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
                      Coordonnées
                    </dt>
                    <dd className="mt-0.5 text-[0.72rem]" style={{ color: 'var(--text-primary)' }}>
                      {formatCoords(selected.lat, selected.lng)}
                    </dd>
                  </div>
                  {selected.legDistanceKm !== null && (
                    <div>
                      <dt className="uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
                        Étape précédente
                      </dt>
                      <dd className="mt-0.5 text-[0.72rem] font-semibold" style={{ color: 'var(--theme-accent)' }}>
                        +{selected.legDistanceKm.toLocaleString('fr-FR')} km
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </div>

          <div className="flex flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {points.map((p) => {
              const active = selected?.key === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => handleSelect(p)}
                  aria-pressed={active}
                  className="press-scale inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-[background-color,border-color,color] duration-200"
                  style={{
                    backgroundColor: active
                      ? 'var(--theme-chip-active-bg)'
                      : 'var(--theme-chip-bg)',
                    borderColor: active
                      ? 'var(--theme-chip-active-bg)'
                      : 'var(--theme-border)',
                    color: active
                      ? 'var(--theme-chip-active-fg)'
                      : 'var(--text-secondary)',
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: active ? '#F77F00' : p.color }}
                  />
                  <span>{p.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
