// Sân khấu XR-30: phòng chụp sáng màu kem như HB-7, một đèn chính đổ bóng mềm, sàn có vòng đo nét đứt và vạch đường chạy lùi
// theo quãng đường (xe đứng tại chỗ, mặt đất trôi). frame(s, cam) đặt xe từ state và vẽ một khung.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildXe, makeMats} from './xe.js';

export const BG = '#f2eee8';

export function createStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 400);

  scene.add(new THREE.HemisphereLight('#ffffff', '#d9cfc2', 0.9));
  const sun = new THREE.DirectionalLight('#fffaf2', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -10;
  sun.shadow.camera.right = sun.shadow.camera.top = 10;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.ShadowMaterial({color: '#4a3a2c', opacity: 0.22}));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const rings = new THREE.Group();
  for (const [r, col, op] of [[5.2, '#8f877d', 0.35], [7.6, '#d8322a', 0.45], [11, '#8f877d', 0.22]]) {
    const pts = [];
    for (let i = 0; i <= 200; i++) pts.push(new THREE.Vector3(Math.cos((i / 200) * Math.PI * 2) * r, 0.003, Math.sin((i / 200) * Math.PI * 2) * r));
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({color: col, dashSize: 0.2, gapSize: 0.16, transparent: true, opacity: op}));
    l.computeLineDistances();
    rings.add(l);
  }
  for (const a of [0, Math.PI / 2]) {
    const l = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-12 * Math.cos(a), 0.003, -12 * Math.sin(a)), new THREE.Vector3(12 * Math.cos(a), 0.003, 12 * Math.sin(a))]),
      new THREE.LineDashedMaterial({color: '#8f877d', dashSize: 0.1, gapSize: 0.18, transparent: true, opacity: 0.25}),
    );
    l.computeLineDistances();
    rings.add(l);
  }
  scene.add(rings);
  // vạch đường: ba dải vạch dọc trục xe, trôi về sau theo quãng đường; mờ dần ở hai đầu
  const lane = new THREE.Group();
  const laneMat = new THREE.MeshBasicMaterial({color: '#8f877d', transparent: true, opacity: 0.3, depthWrite: false});
  const DASH = 2.4;
  for (const z of [-2.6, 2.6]) {
    for (let i = -10; i <= 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.08), laneMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(i * DASH, 0.004, z);
      lane.add(m);
    }
  }
  scene.add(lane);

  const xe = buildXe(makeMats());
  scene.add(xe.root);

  let W = 1600;
  let H = 900;
  const resize = (w, h, pr) => {
    W = w;
    H = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const v = new THREE.Vector3();
  const project = (o) => {
    if (o.isObject3D) o.getWorldPosition(v);
    else v.set(...o);
    v.project(camera);
    if (v.z > 1) return null;
    return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
  };
  const target = new THREE.Vector3();
  const tmpW = new THREE.Vector3();

  function frame(s, cam) {
    xe.root.position.set(0, s.bodyY, 0);
    xe.root.rotation.set((s.roll * Math.PI) / 180, s.turn, (s.pitch * Math.PI) / 180, 'YXZ');
    xe.pose(s);
    lane.position.x = -(s.dist % DASH);
    lane.rotation.y = s.turn;
    laneMat.opacity = 0.3 * Math.min(1, s.kmh / 8);
    const az = (cam.az * Math.PI) / 180;
    const el = (cam.el * Math.PI) / 180;
    target.set(cam.tx, cam.ty, cam.tz);
    camera.position.set(target.x + cam.d * Math.cos(el) * Math.cos(az), target.y + cam.d * Math.sin(el), target.z + cam.d * Math.cos(el) * Math.sin(az));
    camera.lookAt(target);
    camera.setViewOffset(W, H, cam.sx ?? 0, cam.sy ?? 0, W, H);
    camera.updateProjectionMatrix();
    sun.position.set(target.x - 6, target.y + 16, target.z + 9);
    sun.target.position.copy(target);
    renderer.render(scene, camera);
  }
  const worldOf = (key) => {
    xe.anchors[key].getWorldPosition(tmpW);
    return tmpW.clone();
  };
  return {renderer, scene, camera, xe, resize, frame, project, worldOf};
}
