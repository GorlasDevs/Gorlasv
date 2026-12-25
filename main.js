
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { GorillaLocomotion } from './locomotion.js';

// ======================================
// GORLAS INITIALIZATION
// ======================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x090b0e);
scene.fog = new THREE.FogExp2(0x090b0e, 0.035);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.08,
  100
);

camera.position.set(0, 1.65, 7);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

renderer.xr.enabled = true;

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

document.body.appendChild(renderer.domElement);

// ======================================
// LIGHTING
// ======================================

scene.add(
  new THREE.AmbientLight(0x9aa4b0, 0.28)
);

const mainLight = new THREE.DirectionalLight(
  0xc7d0dc,
  0.65
);

mainLight.position.set(-5, 9, 4);
mainLight.castShadow = true;

mainLight.shadow.mapSize.set(1024, 1024);

mainLight.shadow.camera.left = -18;
mainLight.shadow.camera.right = 18;
mainLight.shadow.camera.top = 18;
mainLight.shadow.camera.bottom = -18;

scene.add(mainLight);

const ceilingLight = new THREE.PointLight(
  0xb8c7d8,
  24,
  13,
  2
);

ceilingLight.position.set(0, 4.7, -1);

scene.add(ceilingLight);

const redLight = new THREE.PointLight(
  0xb51e16,
  12,
  8,
  2
);

redLight.position.set(-7, 3.2, -7);

scene.add(redLight);

// ======================================
// MATERIALS
// ======================================

const mat = (
  color,
  roughness = 0.9,
  metalness = 0
) => {

  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });

};

const concrete = mat(0x55585b);
const floorMat = mat(0x34383c);
const darkMetal = mat(0x171b20, 0.72, 0.65);
const shelfMetal = mat(0x292e34, 0.55, 0.7);
const boxMat = mat(0x49382b);
const boxLight = mat(0x594735);
const stripeYellow = mat(0xc49b28);
const stripeBlack = mat(0x111315);

// ======================================
// BOX CREATION
// ======================================

function addBox(
  w, h, d,
  x, y, z,
  material,
  cast = true,
  receive = true
) {

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );

  mesh.position.set(x, y, z);

  mesh.castShadow = cast;
  mesh.receiveShadow = receive;

  scene.add(mesh);

  return mesh;
}

// ======================================
// MAIN ROOM
// ======================================

addBox(
  34, 0.35, 34,
  0, -0.18, -5,
  floorMat
);

addBox(
  34, 6, 0.35,
  0, 3, -22,
  concrete
);

addBox(
  0.35, 6, 34,
  -17, 3, -5,
  concrete
);

addBox(
  0.35, 6, 34,
  17, 3, -5,
  concrete
);

addBox(
  34, 6, 0.35,
  0, 3, 12,
  concrete
);

addBox(
  34, 0.25, 34,
  0, 6, -5,
  mat(0x24282d)
);

// ======================================
// FLOOR TILE SEAMS
// ======================================

const seamMat = mat(0x25292d);

for (let x = -16; x <= 16; x += 4) {

  addBox(
    0.025, 0.008, 34,
    x, 0.002, -5,
    seamMat,
    false,
    false
  );

}

for (let z = -21; z <= 11; z += 4) {

  addBox(
    34, 0.008, 0.025,
    0, 0.002, z,
    seamMat,
    false,
    false
  );

}

// ======================================
// WAREHOUSE SHELVES
// ======================================

function makeShelf(
  x,
  z,
  width = 5.2,
  levels = 3
) {

  const height = 4.4;
  const depth = 1.25;

  for (const px of [
    x - width / 2,
    x + width / 2
  ]) {

    addBox(
      0.12, height, 0.12,
      px, height / 2, z,
      shelfMetal
    );

    addBox(
      0.08, height, 0.08,
      px, height / 2, z - depth / 2,
      darkMetal
    );

  }

  for (
    let level = 0;
    level <= levels;
    level++
  ) {

    const y =
      0.25 + level * (height / levels);

    addBox(
      width, 0.13, depth,
      x, y, z,
      shelfMetal
    );

    addBox(
      width, 0.07, 0.07,
      x, y + 0.08, z - depth / 2,
      darkMetal
    );

  }

  for (
    let level = 0;
    level < levels;
    level++
  ) {

    const y =
      0.55 + level * (height / levels);

    const count = 2 + (level % 2);

    for (let i = 0; i < count; i++) {

      const bw = width / (count + 0.4);

      const bx =
        x - width / 2 + bw * (i + 0.65);

      const bh =
        0.85 + ((i + level) % 2) * 0.25;

      const box = addBox(
        bw * 0.82,
        bh,
        0.88,
        bx,
        y + bh / 2,
        z + 0.02,
        (i + level) % 2
          ? boxMat
          : boxLight
      );

      box.rotation.y =
        (i % 2 ? 1 : -1) * 0.025;

    }

  }

}

makeShelf(-11.2, -9, 5.5, 3);
makeShelf(-5.2, -9, 5.5, 3);
makeShelf(0.8, -9, 5.5, 3);
makeShelf(6.8, -9, 5.5, 3);

// ======================================
// INDUSTRIAL CORRIDOR
// ======================================

addBox(
  7.5, 4.8, 0.25,
  0, 2.4, -17.7,
  darkMetal
);

addBox(
  4.1, 3.1, 0.35,
  0, 1.75, -17.48,
  mat(0x101316)
);

addBox(
  4.1, 0.48, 0.16,
  0, 3.18, -17.2,
  stripeBlack
);

for (let i = -4; i <= 4; i++) {

  const stripe = addBox(
    0.28, 0.48, 0.025,
    i * 0.43, 3.18, -17.08,
    stripeYellow,
    false,
    false
  );

  stripe.rotation.z = -0.55;

}

addBox(
  0.16, 3.2, 0.18,
  -2.15, 1.6, -17.12,
  shelfMetal
);

addBox(
  0.16, 3.2, 0.18,
  2.15, 1.6, -17.12,
  shelfMetal
);

addBox(
  4.0, 3.5, 0.2,
  0, 1.75, -25,
  mat(0x17191c)
);

// ======================================
// SIDE PASSAGE AND RAILINGS
// ======================================

addBox(
  0.22, 3.2, 8,
  10.5, 1.6, -1.5,
  concrete
);

for (let i = 0; i < 2; i++) {

  const rail = addBox(
    0.09, 0.09, 8.5,
    8.6 + i * 0.75,
    1.25 + i * 0.55,
    -2.2,
    darkMetal
  );

  rail.rotation.x = -0.12;

}

for (
  let z = -5.5;
  z <= 1;
  z += 1.5
) {

  addBox(
    0.09, 1.9, 0.09,
    8.6, 0.95, z,
    darkMetal
  );

}

// ======================================
// CONTROL PANEL
// ======================================

addBox(
  0.9, 1.15, 0.18,
  -7.5, 1.2, 0.5,
  darkMetal
);

const screen = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.3, 0.04),
  new THREE.MeshStandardMaterial({
    color: 0x4cff91,
    emissive: 0x176b3a,
    emissiveIntensity: 1.5
  })
);

screen.position.set(
  -7.5, 1.35, 0.38
);

scene.add(screen);

// ======================================
// RED EMERGENCY LIGHT
// ======================================

addBox(
  0.2, 0.55, 0.12,
  2.7, 1.55, -17.0,
  darkMetal
);

const alarm = new THREE.Mesh(
  new THREE.BoxGeometry(0.09, 0.22, 0.04),
  new THREE.MeshStandardMaterial({
    color: 0xff2118,
    emissive: 0xb51a12,
    emissiveIntensity: 2
  })
);

alarm.position.set(
  2.7, 1.6, -16.92
);

scene.add(alarm);

// ======================================
// GORILLA LOCOMOTION
// ======================================

const locomotion = new GorillaLocomotion({
  renderer,
  scene,
  camera
});

// ======================================
// DESKTOP CONTROLS
// ======================================

const keys = Object.create(null);

let desktopActive = false;

let yaw = 0;
let pitch = 0;

const moveSpeed = 4.2;

const clock = new THREE.Clock();

const overlay =
  document.getElementById('overlay');

const playButton =
  document.getElementById('playButton');

function startDesktop() {

  desktopActive = true;

  overlay.style.display = 'none';

  renderer.domElement.requestPointerLock?.();

}

playButton.addEventListener(
  'click',
  startDesktop
);

document.addEventListener(
  'pointerlockchange',
  () => {

    if (
      !renderer.xr.isPresenting &&
      document.pointerLockElement !== renderer.domElement &&
      desktopActive
    ) {

      overlay.style.display = 'grid';

      desktopActive = false;

    }

  }
);

document.addEventListener(
  'mousemove',
  (event) => {

    if (
      !desktopActive ||
      document.pointerLockElement !== renderer.domElement
    ) return;

    yaw -= event.movementX * 0.0022;

    pitch -= event.movementY * 0.0022;

    pitch = THREE.MathUtils.clamp(
      pitch,
      -1.45,
      1.45
    );

  }
);

window.addEventListener(
  'keydown',
  (event) => {

    keys[event.code] = true;

  }
);

window.addEventListener(
  'keyup',
  (event) => {

    keys[event.code] = false;

  }
);

// ======================================
// VR BUTTON
// ======================================

const vrButton = VRButton.createButton(renderer);

vrButton.textContent = 'ENTER VR';

vrButton.style.position = 'static';
vrButton.style.margin = '8px';
vrButton.style.padding = '13px 22px';
vrButton.style.border = '1px solid #777';
vrButton.style.background = '#17191c';
vrButton.style.color = '#eee';
vrButton.style.font = '15px Arial';

document
  .getElementById('panel')
  .appendChild(vrButton);

renderer.xr.addEventListener(
  'sessionstart',
  () => {

    desktopActive = false;

    overlay.style.display = 'none';

  }
);

renderer.xr.addEventListener(
  'sessionend',
  () => {

    overlay.style.display = 'grid';

  }
);

// ======================================
// DESKTOP MOVEMENT
// ======================================

const direction = new THREE.Vector3();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();

function updateDesktop(dt) {

  if (
    !desktopActive ||
    renderer.xr.isPresenting
  ) return;

  camera.rotation.order = 'YXZ';

  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  forward.set(
    -Math.sin(yaw),
    0,
    -Math.cos(yaw)
  );

  right.set(
    Math.cos(yaw),
    0,
    -Math.sin(yaw)
  );

  direction.set(0, 0, 0);

  if (keys.KeyW) direction.add(forward);
  if (keys.KeyS) direction.sub(forward);
  if (keys.KeyD) direction.add(right);
  if (keys.KeyA) direction.sub(right);

  if (direction.lengthSq() > 0) {

    direction.normalize();

    locomotion.rig.position.addScaledVector(
      direction,
      moveSpeed * dt
    );

  }

  locomotion.rig.position.y = 0;

  locomotion.rig.position.x =
    THREE.MathUtils.clamp(
      locomotion.rig.position.x,
      -15.8,
      15.8
    );

  locomotion.rig.position.z =
    THREE.MathUtils.clamp(
      locomotion.rig.position.z,
      -20.8,
      10.8
    );

}

// ======================================
// MAIN GAME LOOP
// ======================================

function animate() {

  const dt = Math.min(
    clock.getDelta(),
    0.05
  );

  updateDesktop(dt);

  if (renderer.xr.isPresenting) {

    locomotion.update(dt);

  }

  // LIGHT FLICKER

  const now = performance.now();

  ceilingLight.intensity =
    21 +
    Math.sin(now * 0.006) * 2.2 +
    (Math.random() < 0.012 ? -8 : 0);

  redLight.intensity =
    10 +
    Math.sin(now * 0.002) * 2;

  renderer.render(scene, camera);

}

renderer.setAnimationLoop(animate);

// ======================================
// WINDOW RESIZE
// ======================================

window.addEventListener(
  'resize',
  () => {

    camera.aspect =
      window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

  }
);
