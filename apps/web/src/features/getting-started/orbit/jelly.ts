import { Material, Mesh, Vector3 } from "three";
import type {
  IUniform,
  Object3D,
  WebGLProgramParametersWithUniforms,
} from "three";

/*
 * What makes the objects wobble: a value on a spring, and a deformation that is put into the
 * materials of an object, so that all its parts bend as one piece of jelly.
 */

/** A value that is pulled towards `target`. Little damping makes it swing past. */
export class Spring {
  target: number;
  value: number;
  velocity = 0;
  damping: number;
  stiffness: number;

  constructor(value: number, stiffness: number, damping: number) {
    this.value = value;
    this.target = value;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  step(seconds: number) {
    this.velocity +=
      ((this.target - this.value) * this.stiffness -
        this.velocity * this.damping) *
      seconds;
    this.value += this.velocity * seconds;
  }

  /** Goes there without moving. */
  jump(value: number) {
    this.target = value;
    this.value = value;
    this.velocity = 0;
  }
}

export interface Jelly {
  /** How far the top and the bottom trail behind the middle, sideways. */
  bend: IUniform<number>;
  /** The middle of the object in the world. */
  centre: IUniform<Vector3>;
  phase: IUniform<number>;
  /** The radius of the object in the world. */
  size: IUniform<number>;
  /** Turns the top against the bottom, in radians. */
  twist: IUniform<number>;
  /** How strong the ripples are that run up the object. */
  wave: IUniform<number>;
}

const DECLARE = `
uniform float jellyBend;
uniform vec3 jellyCentre;
uniform float jellyPhase;
uniform float jellySize;
uniform float jellyTwist;
uniform float jellyWave;
`;

// In place of three's own chunk: the same steps, with the deformation in world space between.
const PROJECT = `
vec4 jellyWorld = modelMatrix * vec4(transformed, 1.0);
vec3 jelly = (jellyWorld.xyz - jellyCentre) / jellySize;
float jellyAngle = jellyTwist * jelly.y;
float jellyCos = cos(jellyAngle);
float jellySin = sin(jellyAngle);
jelly.xz = mat2(jellyCos, -jellySin, jellySin, jellyCos) * jelly.xz;
jelly.xz *= 1.0 + jellyWave * sin(jelly.y * 5.0 - jellyPhase);
jelly.x += jellyBend * jelly.y * jelly.y + jellyWave * 0.6 * sin(jelly.y * 3.0 + jellyPhase * 0.7);
jellyWorld.xyz = jelly * jellySize + jellyCentre;
vec4 mvPosition = viewMatrix * jellyWorld;
gl_Position = projectionMatrix * mvPosition;
`;

/** Makes the object bend by what this returns. */
export const makeJelly = (object: Object3D): Jelly => {
  const jelly: Jelly = {
    bend: { value: 0 },
    centre: { value: new Vector3() },
    phase: { value: 0 },
    size: { value: 1 },
    twist: { value: 0 },
    wave: { value: 0 },
  };
  const inject = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.jellyBend = jelly.bend;
    shader.uniforms.jellyCentre = jelly.centre;
    shader.uniforms.jellyPhase = jelly.phase;
    shader.uniforms.jellySize = jelly.size;
    shader.uniforms.jellyTwist = jelly.twist;
    shader.uniforms.jellyWave = jelly.wave;
    shader.vertexShader =
      DECLARE +
      shader.vertexShader.replace("#include <project_vertex>", PROJECT);
  };
  object.traverse((part) => {
    if (part instanceof Mesh) {
      // It can bend out of the bounds it is culled by.
      part.frustumCulled = false;
      for (const material of [part.material].flat()) {
        if (material instanceof Material) {
          material.onBeforeCompile = inject;
        }
      }
    }
  });
  return jelly;
};
