"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  RigidBody,
  CuboidCollider,
  interactionGroups,
  type RapierRigidBody,
  type ContactForcePayload,
} from "@react-three/rapier";
import { CAR, NITROUS, IMPACT, CAR_FX_COOLDOWN_MS } from "./config";
import { carHandling } from "./content/cars/handling";
import type { CarDef } from "./content/cars";
import { fxBus } from "./fxBus";
import { debrisBus } from "./debrisBus";
import { ModelBoundary } from "./Model";
import { VehicleModel, type VehicleApi } from "./Vehicle";
import { CAR_MODEL, MODEL_YAW } from "./models";
import { initialNitrous, spendNitrous, nitrousActive, initialDamage, applyDamage } from "./scoring";
import { clampSpeed, isBelowKillPlane, isFiniteVec, sanitizeVec } from "./engine/physicsSafety";
import { heightAt, normalAt, type TerrainParams } from "./engine/terrainSampler";
import type { Phase, RunHud } from "./index";

const _q = new THREE.Quaternion();
const _fwd = new THREE.Vector3();
const _cam = new THREE.Vector3();

// Cosmetic slope-tilt scratch (module scope — never allocated per frame).
// The tilt is computed in the body's LOCAL frame (undoing its yaw-only world
// rotation) so composing it back with the parent RigidBody's transform does
// not double-apply the yaw: local forward is the fixed (0,0,-1) axis, and
// only the ground normal is rotated into local space.
const LOCAL_FORWARD = new THREE.Vector3(0, 0, -1);
const _groundNormal = new THREE.Vector3();
const _localUp = new THREE.Vector3();
const _qInv = new THREE.Quaternion();
const _look = new THREE.Vector3();
const _right = new THREE.Vector3();
const _back = new THREE.Vector3();
const _tiltMat = new THREE.Matrix4();
const _tq = new THREE.Quaternion();

const CAR_GROUPS = interactionGroups(1, [0]);
const WHEEL_RADIUS = 0.4;
const PLAYER_BODY = { player: true };
const ZERO_VEL = { x: 0, y: 0, z: 0 };

export interface CarProps {
  phase: Phase;
  hud: RunHud;
  onEnterCrash: () => void;
  armedAt: number;
  terrain: TerrainParams;
  car: CarDef;
  pileZ: number;
  spawn: [number, number, number];
}

export default function Car({ phase, hud, onEnterCrash, armedAt, terrain, car, pileZ, spawn }: CarProps) {
  const body = useRef<RapierRigidBody>(null);
  const modelGroup = useRef<THREE.Group>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Handling derived from the active car's stats. carHandling(starter) equals
  // config.CAR exactly, so the starter is behavior-preserving.
  const handling = useMemo(() => carHandling(car), [car]);

  const input = useRef({ throttle: false, reverse: false, left: false, right: false });
  const speed = useRef(0);
  const nitrous = useRef(initialNitrous(NITROUS.charges));
  const crashed = useRef(false);
  const lastFx = useRef(0);
  const vehicle = useRef<VehicleApi | null>(null);
  const damageRef = useRef(initialDamage());
  const lastDent = useRef(0);

  // Terrain-aware ride height: the car spawns/resets on top of the ground at
  // its (x, z), not at a fixed world Y. On Downtown (amplitude 0) heightAt
  // is always 0, so this equals spawn[1] exactly — behavior-preserving.
  const spawnY = heightAt(terrain, spawn[0], spawn[2]) + spawn[1];
  // Last pose that was safe to hand to the camera. A Rapier blow-up writes
  // NaN into the body; restoring the spawn instead of this pose, or letting
  // the NaN reach lookAt, clears the canvas black.
  const lastPose = useRef({
    x: spawn[0], y: spawnY, z: spawn[2],
    qx: 0, qy: 0, qz: 0, qw: 1,
  });

  useEffect(() => {
    body.current?.setEnabledRotations(false, true, false, true);
  }, []);

  useEffect(() => {
    const i = input.current;
    const down = (e: KeyboardEvent) => {
      switch (e.code) {
        case "KeyW": case "ArrowUp": i.throttle = true; break;
        case "KeyS": case "ArrowDown": i.reverse = true; break;
        case "KeyA": case "ArrowLeft": i.left = true; break;
        case "KeyD": case "ArrowRight": i.right = true; break;
        case "Space":
          e.preventDefault();
          if (phaseRef.current === "driving") {
            nitrous.current = spendNitrous(nitrous.current, performance.now(), NITROUS.durationMs);
          }
          break;
      }
    };
    const up = (e: KeyboardEvent) => {
      switch (e.code) {
        case "KeyW": case "ArrowUp": i.throttle = false; break;
        case "KeyS": case "ArrowDown": i.reverse = false; break;
        case "KeyA": case "ArrowLeft": i.left = false; break;
        case "KeyD": case "ArrowRight": i.right = false; break;
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      i.throttle = i.reverse = i.left = i.right = false;
    };
  }, []);

  useFrame((state, delta) => {
    const b = body.current;
    if (!b) return;
    const dt = Math.min(delta, 1 / 30);
    const now = performance.now();

    // Sanitize the body before anything reads it for the camera. Translation
    // that isn't finite is restored to the last finite pose and the velocity
    // is zeroed; a finite pose still gets its velocity clamped.
    const rawT = b.translation();
    const rawR = b.rotation();
    const rotationOk =
      Number.isFinite(rawR.x) && Number.isFinite(rawR.y) &&
      Number.isFinite(rawR.z) && Number.isFinite(rawR.w);
    if (!isFiniteVec(rawT) || !rotationOk) {
      const p = lastPose.current;
      b.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
      b.setRotation({ x: p.qx, y: p.qy, z: p.qz, w: p.qw }, true);
      b.setLinvel(ZERO_VEL, true);
      b.setAngvel(ZERO_VEL, true);
      speed.current = 0;
    } else {
      lastPose.current = {
        x: rawT.x, y: rawT.y, z: rawT.z,
        qx: rawR.x, qy: rawR.y, qz: rawR.z, qw: rawR.w,
      };
      const rawV = b.linvel();
      const safeV = clampSpeed(sanitizeVec({ x: rawV.x, y: rawV.y, z: rawV.z }, ZERO_VEL));
      if (safeV.x !== rawV.x || safeV.y !== rawV.y || safeV.z !== rawV.z) b.setLinvel(safeV, true);
      const rawA = b.angvel();
      const safeA = clampSpeed(sanitizeVec({ x: rawA.x, y: rawA.y, z: rawA.z }, ZERO_VEL));
      if (safeA.x !== rawA.x || safeA.y !== rawA.y || safeA.z !== rawA.z) b.setAngvel(safeA, true);
    }
    if (!Number.isFinite(speed.current)) speed.current = 0;

    const t = b.translation();

    if (isBelowKillPlane(t.y) && !crashed.current) {
      crashed.current = true;
      b.setEnabledRotations(true, true, true, true);
      onEnterCrash();
    }

    const rot = b.rotation();
    _q.set(rot.x, rot.y, rot.z, rot.w);
    _fwd.set(0, 0, -1).applyQuaternion(_q);

    // Cosmetic: tilt the visible model toward the ground slope; the physics
    // body itself stays yaw-only (X/Z rotations locked) for control
    // stability. Computed in the body's LOCAL frame — rotate the world
    // ground normal by the inverse of the body's (yaw-only) rotation, and
    // build the tilt basis from the fixed LOCAL_FORWARD axis rather than the
    // world-space _fwd. That keeps this a pure local offset: composing it
    // with the RigidBody's own world rotation (which R3F applies to this
    // group's parent automatically) reproduces the intended world tilt
    // without re-applying the yaw a second time. On flat ground the world
    // normal is (0,1,0), which is invariant under any yaw rotation, so the
    // local normal is always exactly (0,1,0) too -> identity basis -> no
    // visible change, for every heading.
    if (modelGroup.current && !crashed.current) {
      const gn = normalAt(terrain, t.x, t.z);
      _groundNormal.set(gn.x, gn.y, gn.z);
      _qInv.copy(_q).invert();
      _localUp.copy(_groundNormal).applyQuaternion(_qInv);
      const fwdDotUp = LOCAL_FORWARD.dot(_localUp);
      // Guard: skip when the (local) forward and up are nearly parallel —
      // that degenerate case would normalize a near-zero vector into NaN.
      if (Math.abs(fwdDotUp) < 0.98) {
        _look.copy(LOCAL_FORWARD).addScaledVector(_localUp, -fwdDotUp).normalize();
        _right.copy(_look).cross(_localUp).normalize();
        _back.copy(_look).negate();
        _tiltMat.makeBasis(_right, _localUp, _back);
        _tq.setFromRotationMatrix(_tiltMat);
        modelGroup.current.quaternion.slerp(_tq, 1 - Math.pow(0.0001, dt));
      }
    }

    const boost = nitrousActive(nitrous.current, now);

    if (phaseRef.current === "driving") {
      const top = handling.topSpeed * (boost ? NITROUS.speedMult : 1);
      const accel = handling.accel * (boost ? NITROUS.accelMult : 1);
      const target = input.current.throttle ? top : input.current.reverse ? -CAR.reverseSpeed : 0;
      const ds = target - speed.current;
      speed.current += Math.sign(ds) * Math.min(Math.abs(ds), accel * dt);

      const lv = b.linvel();
      b.setLinvel({ x: _fwd.x * speed.current, y: lv.y, z: _fwd.z * speed.current }, true);

      const steer = (input.current.left ? 1 : 0) - (input.current.right ? 1 : 0);
      const speedFactor = Math.min(1, Math.abs(speed.current) / CAR.steerSpeedRef);
      const dir = speed.current >= 0 ? 1 : -1;
      b.setAngvel({ x: 0, y: steer * handling.steerRate * speedFactor * dir, z: 0 }, true);
    }

    if (!crashed.current && t.z < pileZ + 18) {
      crashed.current = true;
      b.setEnabledRotations(true, true, true, true);
      onEnterCrash();
    }

    const lv = b.linvel();
    hud.speed = Math.hypot(lv.x, lv.z);
    hud.nitrousCharges = nitrous.current.charges;
    hud.nitrousActive = boost;

    // Roll the wheels by the distance actually travelled along the car's facing.
    const forwardSpeed = lv.x * _fwd.x + lv.z * _fwd.z;
    vehicle.current?.spinWheels((forwardSpeed * dt) / WHEEL_RADIUS);

    _cam.set(t.x - _fwd.x * 12, t.y + 6, t.z - _fwd.z * 12);
    const lookX = t.x + _fwd.x * 3;
    const lookY = t.y + 1;
    const lookZ = t.z + _fwd.z * 3;
    const aimOk =
      Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.z) &&
      Number.isFinite(_fwd.x) && Number.isFinite(_fwd.y) && Number.isFinite(_fwd.z) &&
      Number.isFinite(_cam.x) && Number.isFinite(_cam.y) && Number.isFinite(_cam.z) &&
      Number.isFinite(lookX) && Number.isFinite(lookY) && Number.isFinite(lookZ);
    // A previous NaN lookAt poisons the camera quaternion permanently, and a
    // later finite lookAt does not recover it. Snap back before aiming.
    if (
      !Number.isFinite(state.camera.position.x) ||
      !Number.isFinite(state.camera.position.y) ||
      !Number.isFinite(state.camera.position.z) ||
      !Number.isFinite(state.camera.quaternion.x)
    ) {
      const p = lastPose.current;
      state.camera.position.set(p.x, p.y + 6, p.z + 12);
      state.camera.quaternion.set(0, 0, 0, 1);
      state.camera.up.set(0, 1, 0);
    }
    if (aimOk) {
      const k = 1 - Math.pow(0.0015, dt);
      state.camera.position.lerp(_cam, k);
      state.camera.lookAt(lookX, lookY, lookZ);
    }

    const shake = fxBus.shake;
    if (!Number.isFinite(shake)) {
      fxBus.shake = 0;
    } else if (shake > 0.001) {
      const ox = (Math.random() - 0.5) * shake * 0.9;
      const oy = (Math.random() - 0.5) * shake * 0.6;
      if (
        Number.isFinite(ox) && Number.isFinite(oy) &&
        Number.isFinite(state.camera.position.x) &&
        Number.isFinite(state.camera.position.y)
      ) {
        state.camera.position.x += ox;
        state.camera.position.y += oy;
      }
      const next = shake - dt * 2.4;
      fxBus.shake = Number.isFinite(next) ? Math.max(0, next) : 0;
    }
  });

  const onCarContact = (p: ContactForcePayload) => {
    const b = body.current;
    if (!b) return;
    if (!p.other.rigidBodyObject?.userData?.smashable) return;

    const mag = p.totalForceMagnitude;
    const now = performance.now();
    const t = b.translation();
    if (!isFiniteVec(t)) return;

    if (mag > IMPACT.destroyForce && now - lastFx.current > CAR_FX_COOLDOWN_MS) {
      lastFx.current = now;
      fxBus.triggerImpact(t.x, t.y + 0.4, t.z, Math.min(1, mag / (IMPACT.carDamageForce * 1.4)));
    }
    if (now < armedAt) return;

    // --- Light crumple path: dents on ordinary impacts. -------------------
    if (mag >= IMPACT.dentForce && now - lastDent.current > IMPACT.dentCooldownMs) {
      lastDent.current = now;
      const o = p.other.rigidBody?.translation();
      let px = t.x, py = t.y + 0.2, pz = t.z;
      let dx = _fwd.x, dy = -0.2, dz = _fwd.z;
      if (o) {
        const vx = o.x - t.x, vy = o.y - t.y, vz = o.z - t.z;
        const dist = Math.hypot(vx, vy, vz) || 1;
        const nx = vx / dist, ny = vy / dist, nz = vz / dist;
        const reach = Math.min(dist, 2.2);
        px = t.x + nx * reach; py = t.y + ny * reach; pz = t.z + nz * reach;
        dx = -nx; dy = -Math.abs(ny) * 0.5 - 0.1; dz = -nz;
      }
      vehicle.current?.dent(
        new THREE.Vector3(px, py, pz),
        new THREE.Vector3(dx, dy, dz).normalize(),
        Math.min(0.9, 0.3 + mag / 6000),
      );
    }

    // --- Heavy path: shed a real part on genuine slams only. --------------
    if (mag < handling.damageForce) return;
    const res = applyDamage(damageRef.current, now, IMPACT.carDamageCooldownMs);
    if (!res.applied) return;
    damageRef.current = res.state;

    const part = vehicle.current?.detachNext();
    if (part) {
      const lv = b.linvel();
      debrisBus.emit(part.model, part.pos, [
        lv.x + (Math.random() - 0.5) * 6,
        lv.y + 4 + Math.random() * 3,
        lv.z + (Math.random() - 0.5) * 6,
      ]);
    }
  };

  return (
    <RigidBody
      ref={body}
      type="dynamic"
      colliders={false}
      collisionGroups={CAR_GROUPS}
      position={[spawn[0], spawnY, spawn[2]]}
      density={handling.density}
      linearDamping={CAR.linearDamping}
      angularDamping={CAR.angularDamping}
      onContactForce={onCarContact}
      userData={PLAYER_BODY}
    >
      <CuboidCollider args={[1.1, 0.5, 2.3]} collisionGroups={CAR_GROUPS} />
      <group ref={modelGroup}>
        <ModelBoundary fallback={<ProceduralCar />}>
          <Suspense fallback={<ProceduralCar />}>
            <VehicleModel url={CAR_MODEL} fit={4.6} baseY={-0.5} yaw={MODEL_YAW.car} apiRef={vehicle} />
          </Suspense>
        </ModelBoundary>
      </group>
    </RigidBody>
  );
}

function ProceduralCar() {
  return (
    <group>
      <RoundedBox args={[2.1, 0.7, 4.4]} radius={0.14} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color="#e0463f" metalness={0.2} roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[1.9, 0.65, 2.1]} radius={0.16} smoothness={3} position={[0, 0.6, 0.2]} castShadow>
        <meshStandardMaterial color="#c23a34" metalness={0.2} roughness={0.45} />
      </RoundedBox>
      {[
        [-1.1, -0.48, 1.5],
        [1.1, -0.48, 1.5],
        [-1.1, -0.48, -1.5],
        [1.1, -0.48, -1.5],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.35, 18]} />
          <meshStandardMaterial color="#141414" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}
