import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FaceLabel } from '../types';

interface GeometryViewerProps {
  selectedFace: number | null;
  faceLabels: Record<number, FaceLabel>;
  onFaceSelect: (faceIndex: number) => void;
}

const FACE_COLORS: Record<FaceLabel, number> = {
  inlet:  0x2563eb,
  riser:  0x059669,
  outlet: 0xea580c,
};

const SELECTED_COLOR = 0xe67e00;
const DEFAULT_COLOR  = 0xb5b0a8;
const HOVER_COLOR    = 0x8c8680;

export function GeometryViewer({ selectedFace, faceLabels, onFaceSelect }: GeometryViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Refs for Three.js objects that need to persist across re-renders
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const hoveredFaceRef = useRef<number | null>(null);
  const animFrameRef = useRef<number>(0);

  // Initialize Three.js scene once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth;
    const height = mount.clientHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0xf0ede8);
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(5, 5, 5);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight1.position.set(10, 10, 5);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.2);
    dirLight2.position.set(-10, -10, -5);
    scene.add(dirLight2);

    // Grid
    const grid = new THREE.GridHelper(20, 20, 0xd0cbc4, 0xe0dbd4);
    scene.add(grid);

    // Box with 6 materials (one per face)
    const geometry = new THREE.BoxGeometry(3, 3, 3);
    const materials = Array.from({ length: 6 }, () =>
      new THREE.MeshStandardMaterial({
        color: DEFAULT_COLOR,
        emissive: DEFAULT_COLOR,
        emissiveIntensity: 0.05,
        metalness: 0.0,
        roughness: 0.7,
      })
    );
    materialsRef.current = materials;
    const mesh = new THREE.Mesh(geometry, materials);
    scene.add(mesh);
    meshRef.current = mesh;

    // Wireframe overlay
    const wireGeo = new THREE.BoxGeometry(3.01, 3.01, 3.01);
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x555050, wireframe: true, opacity: 0.12, transparent: true });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    scene.add(wireMesh);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // Animate
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(mount);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update material colors whenever selectedFace, faceLabels, or hover changes
  // We do this by attaching a method the event handlers can call
  const updateColors = (hovered: number | null) => {
    const materials = materialsRef.current;
    if (!materials.length) return;
    for (let side = 0; side < 6; side++) {
      const f1 = side * 2;
      const f2 = side * 2 + 1;
      let color: number;
      if (selectedFace === f1 || selectedFace === f2) {
        color = SELECTED_COLOR;
      } else if (faceLabels[f1] || faceLabels[f2]) {
        const label = faceLabels[f1] || faceLabels[f2];
        color = FACE_COLORS[label];
      } else if (hovered === f1 || hovered === f2) {
        color = HOVER_COLOR;
      } else {
        color = DEFAULT_COLOR;
      }
      materials[side].color.setHex(color);
      materials[side].emissive.setHex(color);
    }
  };

  // Re-run color update whenever props change
  useEffect(() => {
    updateColors(hoveredFaceRef.current);
  }, [selectedFace, faceLabels]);

  // Mouse event handlers
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const getIntersect = (e: MouseEvent) => {
      const rect = mount.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (!cameraRef.current || !meshRef.current) return null;
      raycaster.setFromCamera(mouse, cameraRef.current);
      const hits = raycaster.intersectObject(meshRef.current);
      return hits.length > 0 ? hits[0] : null;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const hit = getIntersect(e);
      const newHover = hit?.faceIndex ?? null;
      if (newHover !== hoveredFaceRef.current) {
        hoveredFaceRef.current = newHover;
        updateColors(newHover);
      }
    };

    const handleMouseLeave = () => {
      hoveredFaceRef.current = null;
      updateColors(null);
    };

    const handleClick = (e: MouseEvent) => {
      const hit = getIntersect(e);
      if (hit?.faceIndex !== undefined && hit.faceIndex !== null) {
        onFaceSelect(hit.faceIndex);
      }
    };

    mount.addEventListener('mousemove', handleMouseMove);
    mount.addEventListener('mouseleave', handleMouseLeave);
    mount.addEventListener('click', handleClick);

    return () => {
      mount.removeEventListener('mousemove', handleMouseMove);
      mount.removeEventListener('mouseleave', handleMouseLeave);
      mount.removeEventListener('click', handleClick);
    };
  }, [onFaceSelect, selectedFace, faceLabels]);

  return <div ref={mountRef} className="w-full h-full" style={{ cursor: 'crosshair' }} />;
}