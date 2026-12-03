import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Maximize2, Minimize2, RotateCcw, Sparkles } from 'lucide-react';

interface CrystalScene3DProps {
  isDark: boolean;
  accentHex: string;
  reducedAnimation?: boolean;
  heightClass?: string;
}

const _vec3 = new THREE.Vector3();

export function CrystalScene3D({
  isDark,
  accentHex,
  reducedAnimation = false,
  heightClass = 'h-[400px] lg:h-[460px]',
}: CrystalScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(false);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const explodedRef = useRef(exploded);
  const wireframeRef = useRef(wireframeMode);
  const isDarkRef = useRef(isDark);
  const accentRef = useRef(accentHex);
  const resetCameraRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    wireframeRef.current = wireframeMode;
  }, [wireframeMode]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    accentRef.current = accentHex;
  }, [accentHex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      reducedAnimation ||
      (typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 500, container.clientHeight || 420);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 420;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const defaultCamPos = new THREE.Vector3(0, 1.15, 6.2);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 4.0;
    controls.maxDistance = 9.0;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = !isSoftwareGl && !prefersReduced;
    controls.autoRotateSpeed = 0.85;

    let cameraResetActive = false;
    resetCameraRef.current = () => {
      cameraResetActive = true;
    };
    const stopCamReset = () => {
      cameraResetActive = false;
    };
    controls.addEventListener('start', stopCamReset);

    // Three-point studio lighting + warm/cool contrast
    const keyLight = new THREE.DirectionalLight(0xfff8ef, 2.1);
    keyLight.position.set(5, 6, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.0);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-4, 2, -5);
    scene.add(rimLight);

    // Composite procedural 3D architectural glass assembly
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const accentColor = new THREE.Color(accentRef.current || '#0284c7');

    // 1. Primary Inner Core Crystal (Octahedron)
    const coreGeo = new THREE.OctahedronGeometry(0.92, 0);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: accentColor,
      metalness: 0.1,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.86,
      transparent: true,
      opacity: isSoftwareGl ? 0.65 : 1,
      ior: 1.65,
      thickness: 1.4,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      attenuationColor: accentColor,
      attenuationDistance: 2.2,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.castShadow = !isSoftwareGl;
    rootGroup.add(coreMesh);

    // 2. Faceted Outer Glass Shell (Icosahedron)
    const outerGeo = new THREE.IcosahedronGeometry(1.42, 0);
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      metalness: 0.05,
      roughness: 0.12,
      transmission: isSoftwareGl ? 0 : 0.92,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.95,
      ior: 1.52,
      thickness: 0.8,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    outerMesh.renderOrder = 2;
    rootGroup.add(outerMesh);

    // 3. Crisp Crystal Facet Edge Frame
    const edgeGeo = new THREE.EdgesGeometry(outerGeo);
    const edgeMat = new THREE.LineBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.55,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    rootGroup.add(edgeLines);

    // 4. Brushed Titanium Gyroscopic Orbital Rings
    const ringGeo1 = new THREE.TorusGeometry(1.95, 0.028, 16, 96);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.16,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(Math.PI / 3, 0.25, 0);
    rootGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.25, 0.022, 16, 96);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: accentColor,
      metalness: 0.78,
      roughness: 0.22,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-Math.PI / 4, 0.7, 0.4);
    rootGroup.add(ring2);

    // 5. Floating Orbital Glass Nodes (6 nodes in a group)
    const nodeGeo = new THREE.OctahedronGeometry(0.14, 0);
    const nodeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.2,
      roughness: 0.1,
      clearcoat: 1.0,
    });
    const nodesGroup = new THREE.Group();
    const nodeMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(angle) * 2.1, Math.sin(angle * 2) * 0.45, Math.sin(angle) * 2.1);
      nodesGroup.add(node);
      nodeMeshes.push(node);
    }
    rootGroup.add(nodesGroup);

    // 6. Ground Contact Shadow Disc
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
      grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.25;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let explodeFactor = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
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
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Sync theme accent & wireframe dynamically without tearing down WebGL
      _vec3.set(0, 0, 0);
      const nextColor = new THREE.Color(accentRef.current || '#0284c7');
      coreMat.color.lerp(nextColor, 0.12);
      ringMat2.color.lerp(nextColor, 0.12);
      edgeMat.color.lerp(nextColor, 0.12);
      rimLight.color.lerp(nextColor, 0.12);

      outerMat.wireframe = wireframeRef.current;
      coreMat.wireframe = wireframeRef.current;

      const targetExplode = explodedRef.current ? 1 : 0;
      explodeFactor = THREE.MathUtils.damp(explodeFactor, targetExplode, 6, delta);

      const shellScale = 1 + explodeFactor * 0.34;
      outerMesh.scale.setScalar(shellScale);
      edgeLines.scale.setScalar(shellScale);
      ring1.scale.setScalar(1 + explodeFactor * 0.22);
      ring2.scale.setScalar(1 + explodeFactor * 0.32);

      if (!prefersReduced) {
        rootGroup.position.y = Math.sin(elapsed * 1.1) * 0.1;
        coreMesh.rotation.y += delta * 0.45;
        coreMesh.rotation.x = Math.sin(elapsed * 0.7) * 0.22;
        outerMesh.rotation.y -= delta * 0.22;
        edgeLines.rotation.copy(outerMesh.rotation);
        ring1.rotation.z += delta * 0.32;
        ring2.rotation.z -= delta * 0.24;
        nodesGroup.rotation.y += delta * 0.36;
        for (let i = 0; i < nodeMeshes.length; i++) {
          nodeMeshes[i].rotation.x += delta * 1.2;
          nodeMeshes[i].rotation.y += delta * 0.9;
        }
      }

      if (cameraResetActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 6, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 6, delta);
        controls.target.set(0, 0, 0);
        if (camera.position.distanceTo(defaultCamPos) < 0.03) {
          camera.position.copy(defaultCamPos);
          cameraResetActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopCamReset);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      coreGeo.dispose();
      coreMat.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      shadowTex.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedAnimation]);

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden rounded-[var(--glass-radius)] border border-slate-200/70 dark:border-slate-700/50 bg-gradient-to-br from-sky-50/90 via-white/75 to-sky-100/70 dark:from-slate-900/90 dark:via-slate-950/85 dark:to-sky-950/50`}
    >
      {/* Dedicated WebGL Mount Container (never apply backdrop-filter over active WebGL canvas) */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" aria-label="Interactive 3D Glass Sculpture" />

      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-sky-50/90 dark:bg-slate-900/90">
          <Sparkles className="w-8 h-8 text-sky-600 dark:text-sky-400 mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Interactive 3D Crystal View
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Hardware WebGL context is paused in this browser view.
          </p>
        </div>
      )}

      {/* Compact Bottom HUD Dock without backdrop-filter over WebGL */}
      <div className="webgl-hud-surface absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl shadow-sm max-w-[94%]">
        <button
          type="button"
          onClick={() => setExploded((v) => !v)}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
        >
          {exploded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span>{exploded ? 'Assemble' : 'Explode 3D'}</span>
        </button>
        <span className="h-4 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setWireframeMode((v) => !v)}
          className="px-2.5 py-1 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
        >
          {wireframeMode ? 'Glass Solid' : 'Wireframe'}
        </button>
        <span className="h-4 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        <button
          type="button"
          onClick={() => resetCameraRef.current?.()}
          title="Reset 3D camera"
          className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>
    </div>
  );
}
