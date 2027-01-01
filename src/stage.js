// The sample's surroundings: sky, turf, lights and the environment map that gives the helmet its shine. View only.
import * as THREE from 'three';
import { LOOKS } from './look.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const skyTexture = (stops = LOOKS.day.sky) => canvasTexture(4, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});

export function createStage(renderer) {
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the kit and grass colours true, as in the baseball game
  renderer.toneMappingExposure = LOOKS.day.exposure;
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x2f4a22, 1.25));
  const sun = new THREE.DirectionalLight(0xffeccb, 2.5);
  sun.position.set(3.5, 5, 3.5);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.015;
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.8, bottom: -1, near: 1, far: 15 });
  const rim = new THREE.DirectionalLight(0x9fc2ff, 1.6);
  rim.position.set(-4, 3, -4);
  scene.add(sun, rim);

  // turf: mown bands, grain and a yard line every five yards, repeating over the ground
  const turf = canvasTexture(512, 1024, (x, w, h) => {
    x.fillStyle = '#356f2c'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d7d33'; x.fillRect(0, 0, w, h / 2);
    let s = 7; const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26000; i++) { x.fillStyle = next() > 0.5 ? 'rgba(190,230,140,0.13)' : 'rgba(0,25,0,0.16)'; x.fillRect(next() * w, next() * h, 2, 3 + next() * 4); }
    x.fillStyle = 'rgba(240,244,238,0.85)'; x.fillRect(0, 0, w, 14);
  });
  turf.wrapS = turf.wrapT = THREE.RepeatWrapping; turf.repeat.set(9, 8); turf.offset.y = 0.3; turf.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(72, 72).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: turf }));
  floor.receiveShadow = true;
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.48, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }));
  blob.position.y = 0.004;
  scene.add(floor, blob);
  return { scene, camera, sun, blob, env };
}
