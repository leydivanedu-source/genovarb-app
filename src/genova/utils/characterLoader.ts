import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export type CharacterAnimName = 'idle' | 'walk' | 'celebrate' | 'sad';

export interface CharacterInstance {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<CharacterAnimName, THREE.AnimationAction>>;
  currentAnim: CharacterAnimName;
  setAnimation: (name: CharacterAnimName, fadeSeconds?: number) => void;
  update: (delta: number) => void;
  dispose: () => void;
}

const DEFAULT_MODEL_URL = '/models/executivo_demo.glb';
const TARGET_CHARACTER_HEIGHT = 1.18;
const RIM_TOP_Y = 0.14;

let cachedGltfPromise: Promise<GLTF> | null = null;

function loadBaseCharacterGltf(url = DEFAULT_MODEL_URL): Promise<GLTF> {
  if (!cachedGltfPromise) {
    const loader = new GLTFLoader();
    cachedGltfPromise = loader.loadAsync(url).catch((err) => {
      cachedGltfPromise = null;
      throw err;
    });
  }
  return cachedGltfPromise;
}

/**
 * Instantiates an independent, animated clone of the GENOVA 3D executive character
 * tinted with the player's accent color (tie, pocket square, and subtle suit shift).
 * Falls back cleanly via rejected promise if WebGL/network prevents loading.
 */
export async function createPlayerCharacterInstance(
  playerColorHex: string,
  url = DEFAULT_MODEL_URL
): Promise<CharacterInstance> {
  const gltf = await loadBaseCharacterGltf(url);

  const clonedRoot = SkeletonUtils.clone(gltf.scene) as THREE.Group;
  const playerColor = new THREE.Color(playerColorHex);

  const clonedMaterials: THREE.Material[] = [];
  clonedRoot.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const applyTint = (mat: THREE.Material): THREE.Material => {
      const cloned = mat.clone();
      clonedMaterials.push(cloned);
      if (cloned instanceof THREE.MeshStandardMaterial) {
        if (cloned.name === 'Mat_Accent_Coral') {
          cloned.color.copy(playerColor);
        } else if (cloned.name === 'Mat_Suit_Main') {
          cloned.color.lerp(playerColor, 0.22);
        } else if (cloned.name === 'Mat_Suit_Dark') {
          cloned.color.lerp(playerColor, 0.14);
        }
      }
      return cloned;
    };

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(applyTint);
    } else if (mesh.material) {
      mesh.material = applyTint(mesh.material);
    }
  });

  // Normalize height to fit GENOVA board tiles comfortably and seat shoes on rim top
  const box = new THREE.Box3().setFromObject(clonedRoot);
  const size = new THREE.Vector3();
  box.getSize(size);
  const scaleFactor = size.y > 0.01 ? TARGET_CHARACTER_HEIGHT / size.y : 0.7;
  clonedRoot.scale.setScalar(scaleFactor);
  clonedRoot.position.set(0, -box.min.y * scaleFactor + RIM_TOP_Y, 0);

  const container = new THREE.Group();
  container.name = 'GENOVA_ExecutiveCharacter';
  container.add(clonedRoot);

  const mixer = new THREE.AnimationMixer(clonedRoot);
  const actions: Partial<Record<CharacterAnimName, THREE.AnimationAction>> = {};
  for (const clip of gltf.animations) {
    const key = clip.name as CharacterAnimName;
    if (key === 'idle' || key === 'walk' || key === 'celebrate' || key === 'sad') {
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity);
      actions[key] = action;
    }
  }

  let currentAnim: CharacterAnimName = 'idle';
  const initialAction = actions.idle ?? Object.values(actions)[0];
  if (initialAction) {
    initialAction.play();
    currentAnim = (initialAction.getClip().name as CharacterAnimName) || 'idle';
  }

  const setAnimation = (name: CharacterAnimName, fadeSeconds = 0.2) => {
    if (currentAnim === name) return;
    const nextAction = actions[name];
    if (!nextAction) return;
    const prevAction = actions[currentAnim];
    nextAction.reset().setEffectiveWeight(1).fadeIn(fadeSeconds).play();
    if (prevAction) {
      prevAction.fadeOut(fadeSeconds);
    }
    currentAnim = name;
  };

  const update = (delta: number) => {
    mixer.update(delta);
  };

  const dispose = () => {
    mixer.stopAllAction();
    mixer.uncacheRoot(clonedRoot);
    clonedMaterials.forEach((m) => m.dispose());
  };

  return {
    group: container,
    mixer,
    actions,
    get currentAnim() {
      return currentAnim;
    },
    setAnimation,
    update,
    dispose,
  };
}
