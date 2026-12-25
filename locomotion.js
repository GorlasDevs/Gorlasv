
import * as THREE from 'three';
import * as CANNON from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';

export class GorillaLocomotion {

  constructor({ renderer, scene, camera }) {

    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    this.handRadius = 0.18;
    this.gravity = 9.82;

    this.previousHands = [null, null];
    this.controllers = [];
    this.colliders = [];

    // PLAYER RIG

    this.rig = new THREE.Group();

    this.rig.position.set(
      camera.position.x,
      0,
      camera.position.z
    );

    scene.add(this.rig);

    this.rig.add(camera);

    camera.position.set(0, 1.65, 0);

    // CANNON PHYSICS

    this.world = new CANNON.World();

    this.world.gravity.set(0, -this.gravity, 0);

    this.world.broadphase = new CANNON.SAPBroadphase(
      this.world
    );

    this.world.allowSleep = false;

    const physicsMaterial = new CANNON.Material(
      'gorlas-material'
    );

    this.world.defaultContactMaterial.friction = 0.4;
    this.world.defaultContactMaterial.restitution = 0;

    this.world.defaultContactMaterial.contactEquationStiffness =
      1e7;

    // CREATE MAP COLLIDERS

    this.createMapColliders(physicsMaterial);

    // PLAYER BODY

    this.body = new CANNON.Body({
      mass: 1,
      material: physicsMaterial,
      linearDamping: 0.05,
      angularDamping: 1,
      fixedRotation: true,
      allowSleep: false
    });

    this.body.addShape(
      new CANNON.Cylinder(
        0.28,
        0.28,
        1.16,
        8
      )
    );

    this.body.position.set(
      this.rig.position.x,
      0.58,
      this.rig.position.z
    );

    this.body.updateMassProperties();

    this.world.addBody(this.body);

    // VR HANDS

    for (let i = 0; i < 2; i++) {

      const controller = renderer.xr.getController(i);

      this.rig.add(controller);

      const hand = new THREE.Mesh(
        new THREE.SphereGeometry(0.10, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0x777777,
          roughness: 0.8
        })
      );

      hand.name = 'GorlasHand';

      controller.add(hand);

      this.controllers.push(controller);
    }

    // VR SESSION HANDLING

    renderer.xr.addEventListener(
      'sessionstart',
      () => {

        camera.position.set(0, 0, 0);

        this.body.position.set(
          this.rig.position.x,
          0.58 + this.rig.position.y,
          this.rig.position.z
        );

        this.body.velocity.set(0, 0, 0);
        this.body.angularVelocity.set(0, 0, 0);

        this.body.wakeUp();

        this.previousHands = [null, null];
      }
    );

    renderer.xr.addEventListener(
      'sessionend',
      () => {

        camera.position.set(0, 1.65, 0);

        this.previousHands = [null, null];
      }
    );

  }

  // CREATE PHYSICS COLLIDERS FROM MAP OBJECTS

  createMapColliders(material) {

    this.scene.updateMatrixWorld(true);

    this.scene.traverse((object) => {

      if (!object.isMesh) return;

      if (object.userData.noCollision) return;

      if (object.geometry.type !== 'BoxGeometry') return;

      const bounds = new THREE.Box3().setFromObject(
        object
      );

      if (bounds.isEmpty()) return;

      const center = new THREE.Vector3();
      const size = new THREE.Vector3();

      bounds.getCenter(center);
      bounds.getSize(size);

      if (
        size.x <= 0 ||
        size.y <= 0 ||
        size.z <= 0
      ) return;

      const half = size.multiplyScalar(0.5);

      const shape = new CANNON.Box(
        new CANNON.Vec3(
          half.x,
          half.y,
          half.z
        )
      );

      const physicsBody = new CANNON.Body({
        mass: 0,
        material
      });

      physicsBody.addShape(shape);

      physicsBody.position.set(
        center.x,
        center.y,
        center.z
      );

      this.world.addBody(physicsBody);

      this.colliders.push(bounds);

    });

  }

  // FIND HAND CONTACT

  getHandContact(position, movement) {

    let bestContact = null;
    let closestDistance = Infinity;

    for (const bounds of this.colliders) {

      const closest = new THREE.Vector3();

      bounds.clampPoint(position, closest);

      const normal = position.clone().sub(closest);

      const distance = normal.length();

      if (distance > this.handRadius) continue;

      if (distance < closestDistance) {

        if (distance > 0.0001) {

          normal.normalize();

        } else {

          normal.copy(movement).negate();

          if (normal.lengthSq() > 0) {
            normal.normalize();
          } else {
            continue;
          }

        }

        bestContact = {
          normal,
          distance
        };

        closestDistance = distance;

      }

    }

    return bestContact;
  }

  // GORILLA TAG STYLE HAND PUSHING

  updateHandMovement(dt) {

    for (let i = 0; i < 2; i++) {

      const controller = this.controllers[i];

      const handPosition = new THREE.Vector3();

      controller.getWorldPosition(handPosition);

      const previous = this.previousHands[i];

      if (!previous) {

        this.previousHands[i] = handPosition.clone();

        continue;

      }

      const movement = handPosition.clone().sub(
        previous
      );

      if (movement.lengthSq() < 0.000001) continue;

      const contact = this.getHandContact(
        handPosition,
        movement
      );

      if (!contact) continue;

      // Only push when moving into or along a surface.

      const intoSurface = movement.dot(
        contact.normal
      );

      if (intoSurface <= 0.03) {

        const impulse = movement.clone().multiplyScalar(
          -this.body.mass * 0.85 / Math.max(dt, 0.008)
        );

        // Limit extreme impulses.

        if (impulse.length() > 12) {
          impulse.setLength(12);
        }

        this.body.applyImpulse(
          new CANNON.Vec3(
            impulse.x,
            impulse.y,
            impulse.z
          ),
          this.body.position
        );

        this.body.wakeUp();

      }

    }

  }

  // LIMIT PLAYER SPEED

  limitVelocity() {

    const velocity = this.body.velocity;

    const horizontalSpeed = Math.sqrt(
      velocity.x * velocity.x +
      velocity.z * velocity.z
    );

    const maxHorizontalSpeed = 8;

    if (horizontalSpeed > maxHorizontalSpeed) {

      const scale =
        maxHorizontalSpeed / horizontalSpeed;

      velocity.x *= scale;
      velocity.z *= scale;

    }

    velocity.y = THREE.MathUtils.clamp(
      velocity.y,
      -15,
      8
    );

  }

  // MAIN PHYSICS UPDATE

  update(dt) {

    if (!this.renderer.xr.isPresenting) return;

    dt = Math.min(dt, 0.05);

    // Update controller positions.

    this.rig.updateMatrixWorld(true);

    this.updateHandMovement(dt);

    // Simulate physics.

    this.world.step(
      1 / 90,
      dt,
      3
    );

    this.limitVelocity();

    // Move the player rig with the physics body.

    this.rig.position.set(
      this.body.position.x,
      this.body.position.y - 0.58,
      this.body.position.z
    );

    // Refresh hand positions after player movement.

    this.rig.updateMatrixWorld(true);

    for (let i = 0; i < 2; i++) {

      const position = new THREE.Vector3();

      this.controllers[i].getWorldPosition(position);

      this.previousHands[i] = position.clone();

    }

  }

}
