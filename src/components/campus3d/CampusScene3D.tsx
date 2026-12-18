import { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CAMPUS_BUILDINGS_3D,
  type CampusBuilding3D,
  type CampusLocationCategory,
} from '@/config/ycce';
import {
  Search,
  RotateCcw,
  Navigation,
  MapPin,
  Info,
  Pause,
  Play,
  Building2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const CATEGORIES: Array<{ id: CampusLocationCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'academic', label: 'Academic' },
  { id: 'lab', label: 'Labs & Wings' },
  { id: 'library', label: 'Library' },
  { id: 'auditorium', label: 'Auditorium' },
  { id: 'canteen', label: 'Canteen' },
  { id: 'parking', label: 'Parking' },
  { id: 'admin', label: 'Admin' },
];

interface ProjectedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  accentColor: string;
}

export function CampusScene3D({ compact = false }: { compact?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<CampusBuilding3D>(CAMPUS_BUILDINGS_3D[1]); // Central Library
  const [category, setCategory] = useState<CampusLocationCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [webglError, setWebglError] = useState(false);

  const flyTargetRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const selectedIdRef = useRef(selected.id);
  selectedIdRef.current = selected.id;

  const filteredBuildings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAMPUS_BUILDINGS_3D.filter((b) => {
      const catOk = category === 'all' || b.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.shortLabel.toLowerCase().includes(q) ||
        b.rooms.some((r) => r.toLowerCase().includes(q)) ||
        b.description.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const focusBuilding = (b: CampusBuilding3D) => {
    setSelected(b);
    setAutoRotate(false);
    const [x, , z] = b.position;
    const [, h] = b.size;
    flyTargetRef.current = {
      target: new THREE.Vector3(x, h * 0.45, z),
      pos: new THREE.Vector3(x + 18, Math.max(14, h + 10), z + 22),
    };
  };

  const resetCamera = () => {
    flyTargetRef.current = {
      target: new THREE.Vector3(0, 1, 2),
      pos: new THREE.Vector3(38, 30, 48),
    };
  };

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'default' });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#DCEEFF');
    scene.fog = new THREE.Fog('#DCEEFF', 85, 190);

    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.5, 320);
    camera.position.set(38, 30, 48);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 14;
    controls.maxDistance = 110;
    controls.target.set(0, 1, 2);

    // Lighting — bright airy daylight campus
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.1);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#FFF7ED', 1.5);
    sun.position.set(42, 62, 34);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 160;
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    // Ground & campus lawn
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ color: '#D1E7C8', roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Campus perimeter plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(74, 0.35, 76),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.85 })
    );
    plinth.position.set(0, -0.1, 2);
    plinth.receiveShadow = true;
    scene.add(plinth);

    // Inner landscaped lawn
    const innerLawn = new THREE.Mesh(
      new THREE.BoxGeometry(68, 0.4, 70),
      new THREE.MeshStandardMaterial({ color: '#CBE4BE', roughness: 0.92 })
    );
    innerLawn.position.set(0, -0.05, 2);
    innerLawn.receiveShadow = true;
    scene.add(innerLawn);

    // Walkways / main spine roads
    const roadMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.85 });
    const spineNS = new THREE.Mesh(new THREE.BoxGeometry(6, 0.46, 68), roadMat);
    spineNS.position.set(0, -0.02, 2);
    spineNS.receiveShadow = true;
    scene.add(spineNS);

    const spineEW1 = new THREE.Mesh(new THREE.BoxGeometry(64, 0.46, 4.5), roadMat);
    spineEW1.position.set(0, -0.02, -13);
    spineEW1.receiveShadow = true;
    scene.add(spineEW1);

    const spineEW2 = new THREE.Mesh(new THREE.BoxGeometry(64, 0.46, 4.5), roadMat);
    spineEW2.position.set(0, -0.02, 7.5);
    spineEW2.receiveShadow = true;
    scene.add(spineEW2);

    // Decorative central courtyard fountain ring
    const fountainBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.5, 0.45, 24),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 })
    );
    fountainBase.position.set(-9.5, 0.25, 2);
    scene.add(fountainBase);
    const fountainWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 0.5, 24),
      new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.15, metalness: 0.2 })
    );
    fountainWater.position.set(-9.5, 0.26, 2);
    scene.add(fountainWater);

    // Stylized Campus Trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.8 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.8 });
    const treePositions: Array<[number, number]> = [
      [-10, -17], [10, -17], [-9, -8], [9, -8], [-9, 12], [9, 12],
      [-28, -14], [-28, 3], [-28, 22], [29, -14], [29, 3], [29, 18],
      [-10, 22], [9, 22], [10, -28], [-10, -28],
    ];
    treePositions.forEach(([tx, tz], i) => {
      const grp = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.8, 7), trunkMat);
      trunk.position.y = 0.9;
      trunk.castShadow = true;
      grp.add(trunk);
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(i % 2 === 0 ? 1.55 : 1.3, 0),
        i % 2 === 0 ? leafMat1 : leafMat2
      );
      crown.position.y = 2.7;
      crown.castShadow = true;
      grp.add(crown);
      grp.position.set(tx, 0.15, tz);
      scene.add(grp);
    });

    // Buildings & clickable meshes
    const hitMeshes: THREE.Object3D[] = [];
    const markerRings: Array<{ mesh: THREE.Mesh; id: string; baseY: number }> = [];
    const buildingTopPositions: Array<{ id: string; label: string; pos: THREE.Vector3; accentColor: string }> = [];

    CAMPUS_BUILDINGS_3D.forEach((b) => {
      const [w, h, depth] = b.size;
      const [x, y, z] = b.position;
      const grp = new THREE.Group();
      grp.position.set(x, y + 0.15, z);

      // Main architectural mass
      const bodyMat = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.45,
        metalness: 0.08,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), bodyMat);
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData = { buildingId: b.id };
      grp.add(body);
      hitMeshes.push(body);

      // Accent fascia / roof parapet
      const accentMat = new THREE.MeshStandardMaterial({
        color: b.accentColor,
        roughness: 0.35,
        metalness: 0.25,
      });
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, Math.max(0.4, h * 0.12), depth + 0.3), accentMat);
      cap.position.y = h + Math.max(0.2, h * 0.05);
      cap.castShadow = true;
      cap.userData = { buildingId: b.id };
      grp.add(cap);
      hitMeshes.push(cap);

      // Subtle window floor bands (skip for flat parking)
      if (b.category !== 'parking') {
        const glassMat = new THREE.MeshStandardMaterial({
          color: '#0F2942',
          roughness: 0.15,
          metalness: 0.65,
          emissive: '#1E3A8A',
          emissiveIntensity: 0.12,
        });
        const bandCount = Math.min(b.floors, 4);
        for (let f = 0; f < bandCount; f++) {
          const bandY = ((f + 0.6) / bandCount) * (h * 0.85) + 0.2;
          const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.55, depth - 1.2), glassMat);
          strip.position.y = bandY;
          grp.add(strip);
        }
      }

      // Floating glowing locator beacon
      const beacon = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 1.35, 8),
        new THREE.MeshStandardMaterial({
          color: b.accentColor,
          emissive: b.accentColor,
          emissiveIntensity: 0.55,
          roughness: 0.2,
        })
      );
      beacon.rotation.x = Math.PI;
      beacon.position.y = h + 2.3;
      beacon.userData = { buildingId: b.id };
      grp.add(beacon);
      hitMeshes.push(beacon);
      markerRings.push({ mesh: beacon, id: b.id, baseY: h + 2.3 });

      scene.add(grp);
      buildingTopPositions.push({
        id: b.id,
        label: b.shortLabel,
        pos: new THREE.Vector3(x, h + 3.6, z),
        accentColor: b.accentColor,
      });
    });

    // Raycaster for click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const bId = hits[0].object.userData.buildingId as string;
        const found = CAMPUS_BUILDINGS_3D.find((item) => item.id === bId);
        if (found) focusBuilding(found);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!mount) return;
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const tempVec = new THREE.Vector3();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      controls.autoRotate = autoRotateRef.current && !flyTargetRef.current;
      controls.autoRotateSpeed = 0.55;

      // Smooth camera fly-to
      if (flyTargetRef.current) {
        camera.position.lerp(flyTargetRef.current.pos, 0.06);
        controls.target.lerp(flyTargetRef.current.target, 0.08);
        if (
          camera.position.distanceTo(flyTargetRef.current.pos) < 0.35 &&
          controls.target.distanceTo(flyTargetRef.current.target) < 0.35
        ) {
          flyTargetRef.current = null;
        }
      }

      // Bob beacons
      markerRings.forEach((m, idx) => {
        const isSel = m.id === selectedIdRef.current;
        m.mesh.position.y = m.baseY + Math.sin(elapsed * 2.5 + idx) * (isSel ? 0.55 : 0.25);
        m.mesh.scale.setScalar(isSel ? 1.45 : 0.9);
      });

      controls.update();
      renderer.render(scene, camera);

      // Update projected HTML labels
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      const nextLabels: ProjectedLabel[] = buildingTopPositions.map((bp) => {
        tempVec.copy(bp.pos).project(camera);
        return {
          id: bp.id,
          label: bp.label,
          x: (tempVec.x * 0.5 + 0.5) * w,
          y: (-tempVec.y * 0.5 + 0.5) * h,
          visible: tempVec.z >= -1 && tempVec.z <= 1,
          accentColor: bp.accentColor,
        };
      });
      setLabels(nextLabels);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className={cn('grid gap-5', compact ? 'grid-cols-1' : 'lg:grid-cols-12')}>
      {/* 3D Viewport */}
      <div className={cn('relative overflow-hidden rounded-2xl border border-slate-200/80 bg-sky-100 shadow-glass-lg', compact ? 'h-[390px]' : 'h-[500px] lg:col-span-8 lg:h-[580px]')}>
        {webglError ? (
          <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-sky-50 to-slate-100 p-6 text-center">
            <Building2 className="h-10 w-10 text-ycce-royal" />
            <h3 className="mt-3 font-display text-lg font-bold text-ycce-navy">Interactive 3D Fallback Mode</h3>
            <p className="mt-1 max-w-md text-xs text-slate-600">
              WebGL is unavailable on this browser/device. Use the campus location directory to browse buildings, classrooms, labs, and facilities.
            </p>
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full touch-none" />
        )}

        {/* Projected 3D Building Labels */}
        {!webglError && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {labels.map((lbl) => {
              if (!lbl.visible) return null;
              const isSelected = lbl.id === selected.id;
              return (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => {
                    const found = CAMPUS_BUILDINGS_3D.find((b) => b.id === lbl.id);
                    if (found) focusBuilding(found);
                  }}
                  style={{
                    left: `${lbl.x}px`,
                    top: `${lbl.y}px`,
                    transform: 'translate(-50%, -100%)',
                  }}
                  className={cn(
                    'pointer-events-auto absolute whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm transition',
                    isSelected
                      ? 'z-20 scale-110 border-white bg-ycce-navy text-white shadow-md'
                      : 'z-10 border-white/80 bg-white/90 text-ycce-navy hover:bg-blue-50'
                  )}
                >
                  <span
                    className="mr-1 inline-block h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: isSelected ? '#38BDF8' : lbl.accentColor }}
                  />
                  {lbl.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Honest illustrative disclosure badge */}
        <div className="pointer-events-none absolute left-3 top-3 flex max-w-[85%] items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-3 py-1 text-[11px] font-semibold text-ycce-navy shadow-sm backdrop-blur">
          <Info className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span className="truncate">Illustrative 3D schematic — not a surveyed architectural model</span>
        </div>

        {/* Viewport controls */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-white/80 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-ycce-navy shadow-sm backdrop-blur hover:bg-blue-50"
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoRotate ? 'Pause' : 'Orbit'}
          </button>
          <button
            type="button"
            onClick={resetCamera}
            className="inline-flex items-center gap-1 rounded-xl border border-white/80 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-ycce-navy shadow-sm backdrop-blur hover:bg-blue-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Campus Locator & Selected Building Info */}
      {!compact && (
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Selected Detail */}
          <div className="glass-panel border-blue-100 bg-white/95 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="badge border border-blue-200 bg-blue-50 text-ycce-royal capitalize">
                  {selected.category}
                </span>
                <h3 className="mt-2 font-display text-lg font-bold text-ycce-navy">{selected.name}</h3>
              </div>
              <MapPin className="h-5 w-5 shrink-0 text-ycce-royal" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{selected.description}</p>
            <div className="mt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Sample Room / Zone Codes
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selected.rooms.map((r) => (
                  <span key={r} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {r}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1 text-[10px] font-medium text-amber-700">
              <Info className="h-3 w-3" /> Illustrative placement ({selected.floors} floor schematic)
            </p>
          </div>

          {/* Search & Category Directory */}
          <div className="glass-panel flex flex-1 flex-col p-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search classroom, lab, library, canteen..."
                className="input-field py-2 pl-9 text-xs"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[11px] font-semibold transition',
                    category === c.id
                      ? 'bg-ycce-navy text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="mt-3 max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
              {filteredBuildings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => focusBuilding(b)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition',
                    selected.id === b.id
                      ? 'border-ycce-royal bg-blue-50/80 text-ycce-navy'
                      : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50'
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ycce-navy">{b.name}</p>
                    <p className="truncate text-[10px] text-slate-500">{b.rooms.join(', ')}</p>
                  </div>
                  <Navigation className="h-3.5 w-3.5 shrink-0 text-ycce-royal" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
