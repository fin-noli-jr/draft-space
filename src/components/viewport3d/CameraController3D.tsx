'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { CameraMode } from '@/types';

interface BuildingBounds {
  centerX: number;
  centerY: number;
  centerZ: number;
  radius: number;
}

interface CameraController3DProps {
  projectId: string;
  cameraMode: CameraMode;
  activeLevelElevationM: number;
  eyeHeightMm: number;
  bounds: BuildingBounds;
  isDraggingAsset: boolean;
  teleportTarget: THREE.Vector3 | null;
  onTeleportComplete: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Dual-mode architectural camera controller:
 * - Orbit / Dollhouse mode: smooth damped OrbitControls with ground clamp & project auto-framing
 * - First-person eye-level Walkthrough mode: eye-height lock, WASD/Arrows movement, drag-to-look,
 *   and smooth double-click floor teleportation (no pointer-lock trap!)
 */
export function CameraController3D({
  projectId,
  cameraMode,
  activeLevelElevationM,
  eyeHeightMm,
  bounds,
  isDraggingAsset,
  teleportTarget,
  onTeleportComplete,
}: CameraController3DProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const lastFramedProjectRef = useRef<string | null>(null);
  const prevCameraModeRef = useRef<CameraMode>(cameraMode);

  // First-person state
  const keysRef = useRef<Set<string>>(new Set());
  const yawRef = useRef<number>(Math.PI * 0.25);
  const pitchRef = useRef<number>(-0.08);
  const isLookingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  const eyeY = activeLevelElevationM + eyeHeightMm / 1000;

  // Auto-frame building smoothly when a project is loaded or switched in orbit mode
  useEffect(() => {
    if (cameraMode !== 'orbit') return;
    if (lastFramedProjectRef.current === projectId) return;
    lastFramedProjectRef.current = projectId;

    const r = Math.max(5.5, bounds.radius);
    const dist = r * 1.85;
    camera.position.set(
      bounds.centerX + dist * 0.72,
      bounds.centerY + dist * 0.62,
      bounds.centerZ + dist * 0.82,
    );
    if (controlsRef.current) {
      controlsRef.current.target.set(bounds.centerX, bounds.centerY * 0.65, bounds.centerZ);
      controlsRef.current.update();
    } else {
      camera.lookAt(bounds.centerX, bounds.centerY * 0.65, bounds.centerZ);
    }
  }, [projectId, cameraMode, bounds, camera]);

  // Initialize camera smoothly when entering walkthrough mode
  useEffect(() => {
    const prevMode = prevCameraModeRef.current;
    prevCameraModeRef.current = cameraMode;

    if (cameraMode === 'walkthrough' && prevMode !== 'walkthrough') {
      // Position slightly front-offset looking toward building center at eye height
      const startX = bounds.centerX + Math.min(2.2, bounds.radius * 0.25);
      const startZ = bounds.centerZ + Math.max(2.6, bounds.radius * 0.48);
      camera.position.set(startX, eyeY, startZ);

      const dx = bounds.centerX - startX;
      const dz = bounds.centerZ - startZ;
      yawRef.current = Math.atan2(-dx, -dz);
      pitchRef.current = -0.05;
      eulerRef.current.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(eulerRef.current);
    }
  }, [cameraMode, bounds, camera, eyeY]);

  // Keep eye height locked whenever active level or eyeHeightMm changes in walkthrough
  useEffect(() => {
    if (cameraMode !== 'walkthrough') return;
    camera.position.y = eyeY;
  }, [cameraMode, eyeY, camera]);

  // Keyboard & drag-to-look listeners for walkthrough mode
  useEffect(() => {
    if (cameraMode !== 'walkthrough') {
      keysRef.current.clear();
      isLookingRef.current = false;
      return;
    }

    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return;
      const code = e.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight'
      ) {
        keysRef.current.add(code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      isLookingRef.current = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isLookingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isLookingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      const sensitivity = 0.0042;
      yawRef.current -= dx * sensitivity;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - dy * sensitivity,
        -1.25,
        1.25,
      );
      eulerRef.current.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(eulerRef.current);
    };

    const onPointerUp = () => {
      isLookingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [cameraMode, gl, camera]);

  // Frame loop for smooth WASD walking and double-click floor teleport glide
  useFrame((_, rawDelta) => {
    if (cameraMode !== 'walkthrough') return;
    const dt = Math.min(rawDelta, 0.05);

    // Smooth teleport glide
    if (teleportTarget) {
      const targetX = teleportTarget.x;
      const targetZ = teleportTarget.z;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, Math.min(1, dt * 10));
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, Math.min(1, dt * 10));
      camera.position.y = eyeY;

      if (Math.hypot(camera.position.x - targetX, camera.position.z - targetZ) < 0.04) {
        camera.position.x = targetX;
        camera.position.z = targetZ;
        onTeleportComplete();
      }
      return;
    }

    const keys = keysRef.current;
    let forwardInput = 0;
    let strafeInput = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) forwardInput += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forwardInput -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafeInput += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafeInput -= 1;

    if (forwardInput !== 0 || strafeInput !== 0) {
      const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.2 : 2.8;
      const len = Math.hypot(forwardInput, strafeInput) || 1;
      const f = forwardInput / len;
      const s = strafeInput / len;

      const sinY = Math.sin(yawRef.current);
      const cosY = Math.cos(yawRef.current);
      const forwardX = -sinY;
      const forwardZ = -cosY;
      const rightX = cosY;
      const rightZ = -sinY;

      camera.position.x += (forwardX * f + rightX * s) * speed * dt;
      camera.position.z += (forwardZ * f + rightZ * s) * speed * dt;
      camera.position.y = eyeY;
    }
  });

  if (cameraMode === 'walkthrough') {
    return null;
  }

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingAsset}
      enableDamping
      dampingFactor={0.07}
      minDistance={1.5}
      maxDistance={65}
      maxPolarAngle={Math.PI / 2 - 0.03}
      target={[bounds.centerX, bounds.centerY * 0.65, bounds.centerZ]}
    />
  );
}
