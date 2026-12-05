import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, EyeOff, RotateCcw } from 'lucide-react';

export type DrumFinish = 'crimson' | 'obsidian' | 'silver';

interface DrumStage3DProps {
  fallbackImage: string;
}

const FINISH_COLORS: Record<DrumFinish, { hex: number; label: string; roughness: number }> = {
  crimson: { hex: 0xb91c1c, label: 'Carmesim Metálico', roughness: 0.22 },
  obsidian: { hex: 0x18181b, label: 'Preto Grafite', roughness: 0.28 },
  silver: { hex: 0xd4d4d8, label: 'Prata Sparkle', roughness: 0.18 },
};

export function DrumStage3D({ fallbackImage }: DrumStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [finish, setFinish] = useState<DrumFinish>('crimson');
  const [cameraPreset, setCameraPreset] = useState<'front' | 'top' | 'snare'>('front');
  const [hudOpen, setHudOpen] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  const shellMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const targetCameraPos = useRef(new THREE.Vector3(2.8, 1.85, 3.6));
  const targetLookAt = useRef(new THREE.Vector3(0, 0.72, 0));
  const transitionActive = useRef(false);
  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 460;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0e);
    scene.fog = new THREE.FogExp2(0x0b0b0e, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 40);
    camera.position.copy(targetCameraPos.current);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.copy(targetLookAt.current);
    controls.minDistance = 1.8;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;

    // 3-Point Studio Lighting + Warm/Cool Contrast
    const hemi = new THREE.HemisphereLight(0xd4d4d8, 0x18181b, 0.7);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 1.8);
    keyLight.position.set(4, 6, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xef4444, 1.2);
    rimLight.position.set(-4, 3, -3.5);
    scene.add(rimLight);

    // Stage Floor + Contact Grounding
    const floorGeo = new THREE.CircleGeometry(8, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111115,
      roughness: 0.75,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const rugGeo = new THREE.BoxGeometry(2.8, 0.02, 2.2);
    const rugMat = new THREE.MeshStandardMaterial({
      color: 0x18181d,
      roughness: 0.95,
      metalness: 0.0,
    });
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.position.y = 0.01;
    rug.receiveShadow = true;
    scene.add(rug);

    // Materials (varied roughness & metalness)
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_COLORS.crimson.hex,
      metalness: 0.45,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });
    shellMatRef.current = shellMat;

    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe4e4e7,
      metalness: 0.96,
      roughness: 0.1,
      anisotropy: 0.6,
    });

    const headMat = new THREE.MeshStandardMaterial({
      color: 0xf4f4f5,
      roughness: 0.68,
      metalness: 0.02,
    });

    const resoHeadMat = new THREE.MeshStandardMaterial({
      color: 0x111113,
      roughness: 0.32,
      metalness: 0.12,
    });

    const cymbalMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4a34f,
      metalness: 0.92,
      roughness: 0.24,
      anisotropy: 0.85,
    });

    const drumKit = new THREE.Group();

    // Helper: create multi-part drum cylinder (shell + 2 hoops + 2 heads + 6 chrome lugs)
    function createDrumUnit(
      radius: number,
      depth: number,
      horizontal: boolean,
      darkReso = false,
    ): THREE.Group {
      const g = new THREE.Group();

      const shell = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, depth, 32, 1, true),
        shellMat,
      );
      shell.castShadow = true;
      g.add(shell);

      const topHead = new THREE.Mesh(
        new THREE.CircleGeometry(radius - 0.01, 32),
        headMat,
      );
      topHead.rotation.x = -Math.PI / 2;
      topHead.position.y = depth / 2 - 0.005;
      g.add(topHead);

      const botHead = new THREE.Mesh(
        new THREE.CircleGeometry(radius - 0.01, 32),
        darkReso ? resoHeadMat : headMat,
      );
      botHead.rotation.x = Math.PI / 2;
      botHead.position.y = -depth / 2 + 0.005;
      g.add(botHead);

      const hoopGeo = new THREE.TorusGeometry(radius + 0.008, 0.016, 10, 32);
      const topHoop = new THREE.Mesh(hoopGeo, chromeMat);
      topHoop.rotation.x = Math.PI / 2;
      topHoop.position.y = depth / 2;
      g.add(topHoop);

      const botHoop = new THREE.Mesh(hoopGeo, chromeMat);
      botHoop.rotation.x = Math.PI / 2;
      botHoop.position.y = -depth / 2;
      g.add(botHoop);

      const lugGeo = new THREE.BoxGeometry(0.032, 0.08, 0.035);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, chromeMat);
        lug.position.set(
          Math.cos(angle) * (radius + 0.014),
          0,
          Math.sin(angle) * (radius + 0.014),
        );
        lug.rotation.y = -angle;
        g.add(lug);
      }

      if (horizontal) {
        g.rotation.x = Math.PI / 2;
      }
      return g;
    }

    // 1. Bass Drum (22")
    const bassDrum = createDrumUnit(0.42, 0.56, true, true);
    bassDrum.position.set(0, 0.46, 0);
    drumKit.add(bassDrum);

    // Bass drum spurs
    for (const side of [-1, 1]) {
      const spur = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 10), chromeMat);
      spur.position.set(side * 0.42, 0.21, 0.12);
      spur.rotation.z = side * 0.45;
      drumKit.add(spur);
    }

    // 2. Rack Toms (10" & 12")
    const tom1 = createDrumUnit(0.21, 0.24, false);
    tom1.position.set(-0.24, 1.06, 0.08);
    tom1.rotation.x = 0.24;
    tom1.rotation.z = -0.1;
    drumKit.add(tom1);

    const tom2 = createDrumUnit(0.24, 0.27, false);
    tom2.position.set(0.24, 1.04, 0.08);
    tom2.rotation.x = 0.24;
    tom2.rotation.z = 0.1;
    drumKit.add(tom2);

    const tomMount = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 12), chromeMat);
    tomMount.position.set(0, 0.94, 0.02);
    drumKit.add(tomMount);

    // 3. Floor Tom (16") + Legs
    const floorTom = createDrumUnit(0.3, 0.44, false);
    floorTom.position.set(0.68, 0.54, 0.22);
    drumKit.add(floorTom);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.56, 8), chromeMat);
      leg.position.set(
        0.68 + Math.cos(ang) * 0.31,
        0.29,
        0.22 + Math.sin(ang) * 0.31,
      );
      drumKit.add(leg);
    }

    // 4. Snare Drum (14") + Stand
    const snare = createDrumUnit(0.25, 0.17, false);
    snare.position.set(-0.56, 0.72, 0.34);
    snare.rotation.x = 0.1;
    drumKit.add(snare);

    const snareStand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.02, 0.66, 12),
      chromeMat,
    );
    snareStand.position.set(-0.56, 0.34, 0.34);
    drumKit.add(snareStand);

    // 5. Hi-Hat & Ride Cymbals + Stands
    function createCymbalStand(x: number, z: number, height: number, cymbalRadius: number, tilt: number) {
      const stand = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, height, 10), chromeMat);
      post.position.y = height / 2;
      stand.add(post);

      const cymbalGeo = new THREE.ConeGeometry(cymbalRadius, 0.045, 36);
      const cymbal = new THREE.Mesh(cymbalGeo, cymbalMat);
      cymbal.position.y = height;
      cymbal.rotation.x = tilt;
      cymbal.castShadow = true;
      stand.add(cymbal);

      stand.position.set(x, 0.02, z);
      return stand;
    }

    drumKit.add(createCymbalStand(-0.88, 0.36, 1.05, 0.24, 0.04));
    drumKit.add(createCymbalStand(-0.68, -0.22, 1.42, 0.31, 0.22));
    drumKit.add(createCymbalStand(0.78, -0.18, 1.28, 0.38, 0.26));

    scene.add(drumKit);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        if (transitionActive.current) {
          camera.position.lerp(targetCameraPos.current, 0.14);
          controls.target.lerp(targetLookAt.current, 0.14);
          if (
            camera.position.distanceTo(targetCameraPos.current) < 0.03 &&
            controls.target.distanceTo(targetLookAt.current) < 0.02
          ) {
            camera.position.copy(targetCameraPos.current);
            controls.target.copy(targetLookAt.current);
            transitionActive.current = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    const onControlStart = () => {
      transitionActive.current = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (shellMatRef.current) {
      shellMatRef.current.color.setHex(FINISH_COLORS[finish].hex);
      shellMatRef.current.roughness = FINISH_COLORS[finish].roughness;
      requestRenderRef.current();
    }
  }, [finish]);

  const applyPreset = (preset: 'front' | 'top' | 'snare') => {
    setCameraPreset(preset);
    if (preset === 'front') {
      targetCameraPos.current.set(2.8, 1.85, 3.6);
      targetLookAt.current.set(0, 0.72, 0);
    } else if (preset === 'top') {
      targetCameraPos.current.set(0, 3.8, 1.8);
      targetLookAt.current.set(0, 0.65, 0.1);
    } else {
      targetCameraPos.current.set(-1.7, 1.35, 1.8);
      targetLookAt.current.set(-0.56, 0.72, 0.34);
    }
    transitionActive.current = true;
    requestRenderRef.current();
  };

  if (webglFailed) {
    return (
      <div className="relative w-full h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-zinc-800 bg-[#141418]">
        <img
          src={fallbackImage}
          alt="Showroom JM Drums 360°"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end p-6">
          <p className="text-sm text-zinc-200">
            Visualização fotográfica do showroom (modo compatível para dispositivos móveis).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] sm:h-[480px] rounded-xl overflow-hidden border border-zinc-800 bg-[#0B0B0E]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      <div className="absolute top-4 left-4 pointer-events-none">
        <p className="text-xs font-mono text-zinc-400">
          Showroom Interativo 360° · Arraste para girar · Scroll para aproximar
        </p>
      </div>

      {/* Collapsible Bottom Control Dock (no backdrop-filter over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(780px,94%)] flex flex-col items-center gap-2 z-10">
        <button
          type="button"
          onClick={() => setHudOpen((v) => !v)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-zinc-900/95 border border-zinc-700 text-xs font-medium text-zinc-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {hudOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {hudOpen ? 'Ocultar controles' : 'Mostrar controles'}
        </button>

        {hudOpen && (
          <div className="w-full bg-[#141418]/95 border border-zinc-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 shadow-2xl">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-zinc-400 mr-1">Acabamento:</span>
              {(Object.keys(FINISH_COLORS) as DrumFinish[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFinish(key)}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    finish === key
                      ? 'bg-red-600 text-white'
                      : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {FINISH_COLORS[key].label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-zinc-400 mr-1">Ângulo:</span>
              <button
                type="button"
                onClick={() => applyPreset('front')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cameraPreset === 'front'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                Frontal
              </button>
              <button
                type="button"
                onClick={() => applyPreset('snare')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cameraPreset === 'snare'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                Caixa
              </button>
              <button
                type="button"
                onClick={() => applyPreset('top')}
                className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cameraPreset === 'top'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                Aérea
              </button>
              <button
                type="button"
                onClick={() => applyPreset('front')}
                aria-label="Reiniciar câmera"
                className="p-1.5 rounded bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
