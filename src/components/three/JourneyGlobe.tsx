'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { CareerMilestoneRow } from '@/types/database';
import { SceneErrorBoundary, useCanRender3D } from './useCanRender3D';

interface GlobePoint {
  key: string;
  label: string;
  country: string;
  lat: number;
  lng: number;
  dateLabel: string;
  title: string;
  description: string;
}

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function GlobeScene({
  points,
  accentColor,
  onSelect,
  selectedKey,
}: {
  points: GlobePoint[];
  accentColor: string;
  onSelect: (p: GlobePoint) => void;
  selectedKey: string | null;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const radius = 1.65;

  const arcGeometries = useMemo(() => {
    const arcs: THREE.TubeGeometry[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const start = latLngToVector3(points[i].lat, points[i].lng, radius);
      const end = latLngToVector3(points[i + 1].lat, points[i + 1].lng, radius);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      mid.normalize().multiplyScalar(radius + start.distanceTo(end) * 0.28);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      arcs.push(new THREE.TubeGeometry(curve, 32, 0.015, 6, false));
    }
    return arcs;
  }, [points]);

  useEffect(() => {
    return () => arcGeometries.forEach((g) => g.dispose());
  }, [arcGeometries]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 4, 4]} intensity={1.35} color="#ffffff" />
      <directionalLight position={[-4, -2, -3]} intensity={0.6} color={accentColor} />
      <pointLight position={[0, 3.2, 2.5]} intensity={1.2} color="#E0B865" distance={9} />

      <group ref={groupRef}>
        {/* Sphère terrestre filaire sobre + anneau orbital doré */}
        <mesh>
          <sphereGeometry args={[radius, 36, 36]} />
          <meshStandardMaterial color="#111827" roughness={0.85} metalness={0.1} />
        </mesh>
        <mesh>
          <sphereGeometry args={[radius + 0.008, 24, 18]} />
          <meshBasicMaterial color="#334155" wireframe transparent opacity={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2.25, 0.28, 0]}>
          <torusGeometry args={[radius + 0.26, 0.005, 8, 96]} />
          <meshBasicMaterial color="#E0B865" transparent opacity={0.42} />
        </mesh>

        {/* Trajectoires lumineuses */}
        {arcGeometries.map((g, i) => (
          <mesh key={`arc-${i}`} geometry={g}>
            <meshBasicMaterial color={accentColor} transparent opacity={0.88} />
          </mesh>
        ))}

        {/* Étapes du parcours */}
        {points.map((p) => {
          const pos = latLngToVector3(p.lat, p.lng, radius + 0.03);
          const active = selectedKey === p.key;
          return (
            <mesh
              key={p.key}
              position={pos}
              onClick={() => onSelect(p)}
              onPointerOver={() => {
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
              }}
            >
              <sphereGeometry args={[active ? 0.085 : 0.06, 16, 16]} />
              <meshStandardMaterial
                color={active ? '#ffffff' : accentColor}
                emissive={accentColor}
                emissiveIntensity={active ? 1.4 : 0.8}
              />
            </mesh>
          );
        })}
      </group>

      <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
    </>
  );
}

interface JourneyGlobeProps {
  milestones: CareerMilestoneRow[];
  accentColor: string;
}

/**
 * Globe 3D interactif du parcours : Abidjan → Floride → Leganés → Leipzig → Madrid.
 * Alimenté exclusivement par la table Supabase `career_milestones`.
 */
export function JourneyGlobe({ milestones, accentColor }: JourneyGlobeProps) {
  const can3D = useCanRender3D();

  // Déduplique les villes géolocalisées dans l'ordre chronologique du parcours
  const points = useMemo<GlobePoint[]>(() => {
    const seen = new Set<string>();
    const list: GlobePoint[] = [];
    for (const m of milestones) {
      if (m.latitude === null || m.longitude === null || !m.location_name) continue;
      const locKey = `${m.location_name}-${m.country_name ?? ''}`;
      if (seen.has(locKey)) continue;
      seen.add(locKey);
      list.push({
        key: m.milestone_key,
        label: m.location_name,
        country: m.country_name ?? '',
        lat: Number(m.latitude),
        lng: Number(m.longitude),
        dateLabel: m.date_label,
        title: m.title,
        description: m.description,
      });
    }
    return list;
  }, [milestones]);

  const [selected, setSelected] = useState<GlobePoint | null>(points[0] ?? null);

  if (points.length === 0) {
    return null;
  }

  return (
    <section className="surface-card overflow-hidden rounded-2xl">
      <div className="grid lg:grid-cols-5">
        <div className="relative h-[340px] lg:col-span-3 lg:h-[380px]" style={{ backgroundColor: 'var(--surface-sunken)' }}>
          {can3D.ready && can3D.enabled ? (
            <SceneErrorBoundary
              fallback={
                <div className="flex h-full items-center justify-center p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  Globe 3D indisponible — sélectionnez une étape dans la liste.
                </div>
              }
            >
              <Canvas camera={{ position: [0, 1.1, 4.4], fov: 42 }} dpr={[1, 1.5]}>
                <GlobeScene
                  points={points}
                  accentColor={accentColor}
                  selectedKey={selected?.key ?? null}
                  onSelect={setSelected}
                />
              </Canvas>
            </SceneErrorBoundary>
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              {can3D.reason ?? 'Chargement du globe…'}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between gap-4 border-t p-5 sm:p-6 lg:col-span-2 lg:border-s lg:border-t-0" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.14em]" style={{ color: 'var(--text-faint)' }}>
              Parcours
            </p>
            {selected && (
              <div className="mt-2.5 space-y-1">
                <p className="text-xs font-medium" style={{ color: accentColor }}>
                  {selected.dateLabel} · {selected.country}
                </p>
                <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {selected.label}
                </h3>
                <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {selected.description}
                </p>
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
                  onClick={() => setSelected(p)}
                  className="min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                    borderColor: active ? accentColor : 'rgba(255, 255, 255, 0.1)',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {p.label.split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
