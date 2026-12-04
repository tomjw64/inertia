import {
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  FogExp2,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

const getColorString = (r: number, g: number, b: number) =>
  `#${((r << 16) | (g << 8) | b).toString(16)}`;

const Z_LIMIT = 1000;
const CAMERA_NEAR = 50;

const STAR_R = 0xff;
const STAR_G = 0xff;
const STAR_B = 0xff;

const STAR_COLOR = getColorString(STAR_R, STAR_B, STAR_G);

const RADIAL_GEOMETRY_SEGMENTS = 16;
const STAR_GEOMETRY = new CylinderGeometry(
  1,
  1,
  1,
  RADIAL_GEOMETRY_SEGMENTS,
).rotateX(Math.PI / 2);
const MAX_STAR_COUNT = 10_000;
const REBASE_DISTANCE = 10_000;
const REFERENCE_FPS = 60;
const MS_PER_REFERENCE_FRAME = 1000 / REFERENCE_FPS;
const MAX_FRAME_ELAPSED_MS = 100;

const STAR_SPAWN_ITEM_SIZE = 3;

const STAR_VERTEX_DECLARATIONS = `
attribute vec3 starSpawn;
uniform vec2 starFarHalfExtent;
uniform float starTravelled;
uniform float starSpeed;
`;

const STAR_BEGIN_VERTEX = `
vec3 transformed = vec3(
  position.xy + starSpawn.xy * starFarHalfExtent,
  position.z * starSpeed + starTravelled - starSpawn.z - ${Z_LIMIT.toFixed(1)}
);
`;

const getStarLifetimeDistance = (u: number, v: number) =>
  Z_LIMIT * (1 - Math.max(Math.abs(u), Math.abs(v), CAMERA_NEAR / Z_LIMIT));

class StarfieldAnimation {
  private starCount = 0;
  private travelled = 0;
  private starSpawns = new InstancedBufferAttribute(
    new Float32Array(MAX_STAR_COUNT * STAR_SPAWN_ITEM_SIZE),
    STAR_SPAWN_ITEM_SIZE,
  ).setUsage(DynamicDrawUsage);
  private starDeathDistances = new Float64Array(MAX_STAR_COUNT);
  private uniforms = {
    starFarHalfExtent: { value: new Vector2() },
    starTravelled: { value: 0 },
    starSpeed: { value: 0 },
  };

  private speed: number;
  private starGeometry: InstancedBufferGeometry;

  private camera: PerspectiveCamera;
  private scene: Scene;
  private renderer: WebGLRenderer;

  constructor(
    private canvas: HTMLCanvasElement,
    private canvasWidth: number,
    private canvasHeight: number,
  ) {
    this.speed = 0;
    this.starGeometry = this.createStarGeometry();

    this.camera = this.createCamera();
    this.scene = this.createScene();
    this.renderer = this.createRenderer();

    const starMesh = new Mesh(this.starGeometry, this.createStarMaterial());
    starMesh.frustumCulled = false;
    this.scene.add(starMesh);
  }

  private createStarGeometry() {
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(STAR_GEOMETRY.getIndex());
    geometry.setAttribute('position', STAR_GEOMETRY.getAttribute('position'));
    geometry.setAttribute('starSpawn', this.starSpawns);
    geometry.instanceCount = 0;
    return geometry;
  }

  private createStarMaterial() {
    const material = new MeshBasicMaterial({ color: STAR_COLOR });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\n${STAR_VERTEX_DECLARATIONS}`,
        )
        .replace('#include <begin_vertex>', STAR_BEGIN_VERTEX);
    };
    return material;
  }

  private getCanvasAspectRatio() {
    return this.canvasWidth / this.canvasHeight;
  }

  private createCamera() {
    return new PerspectiveCamera(
      50,
      this.getCanvasAspectRatio(),
      CAMERA_NEAR,
      Z_LIMIT,
    );
  }

  private createScene() {
    const scene = new Scene();
    scene.background = new Color(0x373b55);
    scene.fog = new FogExp2(0x373b55, 0.0025);
    return scene;
  }

  private createRenderer() {
    return new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
    });
  }

  private render() {
    this.uniforms.starTravelled.value = this.travelled;
    this.renderer.render(this.scene, this.camera);
  }

  private spawnStarAt(index: number, spawnDistance: number) {
    const u = Math.random() * 2 - 1;
    const v = Math.random() * 2 - 1;
    this.starSpawns.setXYZ(index, u, v, spawnDistance);
    this.starDeathDistances[index] =
      spawnDistance + getStarLifetimeDistance(u, v);
  }

  private markStarsForUpload(start: number, count: number) {
    this.starSpawns.addUpdateRange(
      start * STAR_SPAWN_ITEM_SIZE,
      count * STAR_SPAWN_ITEM_SIZE,
    );
    this.starSpawns.needsUpdate = true;
  }

  private rebaseDistances() {
    const offset = this.travelled;
    this.travelled = 0;
    for (let index = 0; index < this.starCount; index++) {
      this.starSpawns.setZ(index, this.starSpawns.getZ(index) - offset);
      this.starDeathDistances[index]! -= offset;
    }
    this.starSpawns.clearUpdateRanges();
    this.markStarsForUpload(0, this.starCount);
  }

  handleResize(width: number, height: number) {
    this.canvasWidth = width;
    this.canvasHeight = height;

    this.camera.aspect = this.getCanvasAspectRatio();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);

    const farCorner = new Vector3(1, 1, 1).unproject(this.camera);
    this.uniforms.starFarHalfExtent.value.set(farCorner.x, farCorner.y);
  }

  setSpeed(speed: number) {
    this.speed = speed;
    this.uniforms.starSpeed.value = speed;
  }

  setNumStars(numStars: number) {
    const resultingCount = Math.min(numStars, MAX_STAR_COUNT);
    for (let index = this.starCount; index < resultingCount; index++) {
      this.spawnStarAt(index, this.travelled - Z_LIMIT * Math.random());
    }
    if (resultingCount > this.starCount) {
      this.markStarsForUpload(this.starCount, resultingCount - this.starCount);
    }
    this.starCount = resultingCount;
    this.starGeometry.instanceCount = resultingCount;
  }

  animate() {
    let previousTimestamp: number | undefined;
    const animateMotion = (timestamp: number) => {
      const elapsedMs = Math.min(
        timestamp - (previousTimestamp ?? timestamp),
        MAX_FRAME_ELAPSED_MS,
      );
      previousTimestamp = timestamp;
      this.travelled += (this.speed * elapsedMs) / MS_PER_REFERENCE_FRAME;
      for (let index = 0; index < this.starCount; index++) {
        if (this.starDeathDistances[index]! > this.travelled) {
          continue;
        }
        this.spawnStarAt(index, this.travelled);
        this.markStarsForUpload(index, 1);
      }
      if (this.travelled >= REBASE_DISTANCE) {
        this.rebaseDistances();
      }
      this.render();

      requestAnimationFrame(animateMotion);
    };

    requestAnimationFrame(animateMotion);
  }
}

type MessageData = {
  canvas?: HTMLCanvasElement;
  canvasWidth: number;
  canvasHeight: number;
  numStars?: number;
  speed?: number;
};

let starfield: StarfieldAnimation | undefined;
addEventListener('message', (msg) => {
  const { canvas, canvasWidth, canvasHeight, numStars, speed } =
    msg.data as MessageData;

  if (canvas && canvasWidth != null && canvasHeight != null) {
    starfield = new StarfieldAnimation(canvas, canvasWidth, canvasHeight);
    starfield.animate();
  }
  if (canvasWidth != null && canvasHeight != null) {
    starfield?.handleResize(canvasWidth, canvasHeight);
  }
  if (speed != null) {
    starfield?.setSpeed(speed);
  }
  if (numStars != null) {
    starfield?.setNumStars(numStars);
  }
});
