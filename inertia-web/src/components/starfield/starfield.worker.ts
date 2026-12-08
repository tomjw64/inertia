import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { PixelSize, StarfieldMessage } from './starfield-message';

const Z_LIMIT = 1000;
const CAMERA_NEAR = 50;

const STAR_COLOR = 0xffffff;
const BACKGROUND_COLOR = 0x373b55;
const FOG_DENSITY = 0.0025;

const STAR_QUAD_GEOMETRY = new PlaneGeometry(1, 2).translate(0.5, 0, 0);
const MAX_STAR_COUNT = 10_000;
const REBASE_DISTANCE = 10_000;
const REFERENCE_FPS = 60;
const MS_PER_REFERENCE_FRAME = 1000 / REFERENCE_FPS;
const MAX_FRAME_ELAPSED_MS = 100;

const STAR_SPAWN_ITEM_SIZE = 3;

const STAR_VERTEX_SHADER = `
attribute vec3 starSpawn;
uniform vec2 starFarHalfExtent;
uniform float starTravelled;
uniform float starSpeed;
uniform vec2 viewportSize;
varying vec2 frontPixel;
varying vec2 backPixel;
varying float frontRadius;
varying float backRadius;
varying float frontInverseDepth;
varying float backInverseDepth;

vec4 projectToPixel(vec3 position) {
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  viewPosition.z = clamp(viewPosition.z, -${Z_LIMIT.toFixed(1)}, -${CAMERA_NEAR.toFixed(1)});
  vec4 clipPosition = projectionMatrix * viewPosition;
  vec2 pixel = (clipPosition.xy / clipPosition.w * 0.5 + 0.5) * viewportSize;
  float pixelsPerUnit = projectionMatrix[1][1] * 0.5 * viewportSize.y / clipPosition.w;
  return vec4(pixel, pixelsPerUnit, 1.0 / clipPosition.w);
}

void main() {
  vec3 center = vec3(
    starSpawn.xy * starFarHalfExtent,
    starTravelled - starSpawn.z - ${Z_LIMIT.toFixed(1)}
  );
  vec3 halfLength = vec3(0.0, 0.0, 0.5 * starSpeed);
  vec4 front = projectToPixel(center + halfLength);
  vec4 back = projectToPixel(center - halfLength);
  frontPixel = front.xy;
  backPixel = back.xy;
  frontRadius = front.z;
  backRadius = back.z;
  frontInverseDepth = front.w;
  backInverseDepth = back.w;

  vec2 axis = frontPixel - backPixel;
  vec2 along = length(axis) > 1e-3 ? normalize(axis) : vec2(1.0, 0.0);
  vec2 across = vec2(-along.y, along.x);
  float paddedRadius = mix(backRadius, frontRadius, position.x) + 1.0;
  vec2 pixel = mix(backPixel, frontPixel, position.x)
    + along * (position.x * 2.0 - 1.0) * paddedRadius
    + across * position.y * paddedRadius;
  gl_Position = vec4(pixel / viewportSize * 2.0 - 1.0, 0.0, 1.0);
}
`;

const STAR_FRAGMENT_SHADER = `
uniform vec3 starColor;
uniform vec3 fogColor;
uniform float fogDensity;
varying vec2 frontPixel;
varying vec2 backPixel;
varying float frontRadius;
varying float backRadius;
varying float frontInverseDepth;
varying float backInverseDepth;

const vec4 SAMPLE_OFFSETS_X = vec4(0.375, 0.875, 0.125, 0.625) - 0.5;
const vec4 SAMPLE_OFFSETS_Y = vec4(0.125, 0.375, 0.625, 0.875) - 0.5;

float starDistance(vec2 pixel) {
  vec2 axis = backPixel - frontPixel;
  vec2 offset = pixel - frontPixel;
  float axisLength = length(axis);
  float taper = (frontRadius - backRadius) / max(axisLength, 1e-6);
  if (abs(taper) >= 1.0) {
    return frontRadius > backRadius
      ? length(offset) - frontRadius
      : length(offset - axis) - backRadius;
  }
  vec2 direction = axis / axisLength;
  vec2 local = vec2(
    abs(dot(offset, vec2(-direction.y, direction.x))),
    dot(offset, direction)
  );
  float sideSlope = sqrt(1.0 - taper * taper);
  float alongSide = dot(local, vec2(-taper, sideSlope));
  if (alongSide < 0.0) return length(local) - frontRadius;
  if (alongSide > sideSlope * axisLength) return length(local - vec2(0.0, axisLength)) - backRadius;
  return dot(local, vec2(sideSlope, taper)) - frontRadius;
}

float nearestSectionPosition(vec2 pixel) {
  vec2 offset = pixel - frontPixel;
  vec2 axis = backPixel - frontPixel;
  float radiusChange = backRadius - frontRadius;
  float c = dot(offset, offset) - frontRadius * frontRadius;
  if (c <= 0.0) return 0.0;
  float a = dot(axis, axis) - radiusChange * radiusChange;
  float b = dot(offset, axis) + frontRadius * radiusChange;
  float discriminant = b * b - a * c;
  if (a <= 1e-6 || discriminant < 0.0) {
    return clamp(dot(offset, axis) / max(dot(axis, axis), 1e-6), 0.0, 1.0);
  }
  return clamp((b - sqrt(discriminant)) / a, 0.0, 1.0);
}

void main() {
  vec2 pixel = gl_FragCoord.xy;
  float coverage = 0.25 * (
    step(starDistance(pixel + vec2(SAMPLE_OFFSETS_X.x, SAMPLE_OFFSETS_Y.x)), 0.0) +
    step(starDistance(pixel + vec2(SAMPLE_OFFSETS_X.y, SAMPLE_OFFSETS_Y.y)), 0.0) +
    step(starDistance(pixel + vec2(SAMPLE_OFFSETS_X.z, SAMPLE_OFFSETS_Y.z)), 0.0) +
    step(starDistance(pixel + vec2(SAMPLE_OFFSETS_X.w, SAMPLE_OFFSETS_Y.w)), 0.0)
  );
  if (coverage <= 0.0) discard;
  float viewDepth = 1.0 / mix(frontInverseDepth, backInverseDepth, nearestSectionPosition(pixel));
  float fogFactor = 1.0 - exp(-fogDensity * fogDensity * viewDepth * viewDepth);
  gl_FragColor = vec4(mix(starColor, fogColor, fogFactor), coverage);
}
`;

const getSRGBColor = (color: number) => new Color(color).convertLinearToSRGB();

const getStarLifetimeDistance = (
  farPlaneFractionX: number,
  farPlaneFractionY: number,
) =>
  Z_LIMIT *
  (1 -
    Math.max(
      Math.abs(farPlaneFractionX),
      Math.abs(farPlaneFractionY),
      CAMERA_NEAR / Z_LIMIT,
    ));

type StarArrays = {
  spawns: Float32Array;
  deathDistances: Float64Array;
};

const createStarArrays = (): StarArrays => ({
  spawns: new Float32Array(MAX_STAR_COUNT * STAR_SPAWN_ITEM_SIZE),
  deathDistances: new Float64Array(MAX_STAR_COUNT),
});

const copyStar = (
  source: StarArrays,
  sourceIndex: number,
  target: StarArrays,
  targetIndex: number,
) => {
  const sourceOffset = sourceIndex * STAR_SPAWN_ITEM_SIZE;
  const targetOffset = targetIndex * STAR_SPAWN_ITEM_SIZE;
  target.spawns[targetOffset] = source.spawns[sourceOffset]!;
  target.spawns[targetOffset + 1] = source.spawns[sourceOffset + 1]!;
  target.spawns[targetOffset + 2] = source.spawns[sourceOffset + 2]!;
  target.deathDistances[targetIndex] = source.deathDistances[sourceIndex]!;
};

const spawnStar = (
  target: StarArrays,
  index: number,
  spawnDistance: number,
) => {
  const farPlaneFractionX = Math.random() * 2 - 1;
  const farPlaneFractionY = Math.random() * 2 - 1;
  const offset = index * STAR_SPAWN_ITEM_SIZE;
  target.spawns[offset] = farPlaneFractionX;
  target.spawns[offset + 1] = farPlaneFractionY;
  target.spawns[offset + 2] = spawnDistance;
  target.deathDistances[index] =
    spawnDistance +
    getStarLifetimeDistance(farPlaneFractionX, farPlaneFractionY);
};

class StarfieldAnimation {
  private starCount = 0;
  private travelled = 0;
  private stars = createStarArrays();
  private scratchStars = createStarArrays();
  private starSpawns = new InstancedBufferAttribute(
    this.stars.spawns,
    STAR_SPAWN_ITEM_SIZE,
  ).setUsage(DynamicDrawUsage);
  private isPaused = false;
  private frameRequest: number | undefined;
  private previousTimestamp: number | undefined;
  private uniforms = {
    starFarHalfExtent: { value: new Vector2() },
    starTravelled: { value: 0 },
    starSpeed: { value: 0 },
    viewportSize: { value: new Vector2() },
  };

  private starGeometry: InstancedBufferGeometry;

  private camera: PerspectiveCamera;
  private scene: Scene;
  private renderer: WebGLRenderer;

  constructor(
    private canvas: OffscreenCanvas,
    size: PixelSize,
  ) {
    this.starGeometry = this.createStarGeometry();

    this.camera = this.createCamera();
    this.scene = this.createScene();
    this.renderer = this.createRenderer();

    const starMesh = new Mesh(this.starGeometry, this.createStarMaterial());
    starMesh.frustumCulled = false;
    this.scene.add(starMesh);

    this.handleResize(size);
  }

  private createStarGeometry() {
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(STAR_QUAD_GEOMETRY.getIndex());
    geometry.setAttribute(
      'position',
      STAR_QUAD_GEOMETRY.getAttribute('position'),
    );
    geometry.setAttribute('starSpawn', this.starSpawns);
    geometry.instanceCount = 0;
    return geometry;
  }

  private createStarMaterial() {
    return new ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: {
        ...this.uniforms,
        starColor: { value: getSRGBColor(STAR_COLOR) },
        fogColor: { value: getSRGBColor(BACKGROUND_COLOR) },
        fogDensity: { value: FOG_DENSITY },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
  }

  private getCanvasAspectRatio() {
    return this.canvas.width / this.canvas.height;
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
    scene.background = new Color(BACKGROUND_COLOR);
    return scene;
  }

  private createRenderer() {
    return new WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      depth: false,
    });
  }

  private render() {
    this.renderer.render(this.scene, this.camera);
  }

  private markStarsForUpload() {
    this.starSpawns.clearUpdateRanges();
    this.starSpawns.addUpdateRange(0, this.starCount * STAR_SPAWN_ITEM_SIZE);
    this.starSpawns.needsUpdate = true;
  }

  private commitScratchStars() {
    const spawnCount = this.starCount * STAR_SPAWN_ITEM_SIZE;
    this.stars.spawns.set(this.scratchStars.spawns.subarray(0, spawnCount));
    this.stars.deathDistances.set(
      this.scratchStars.deathDistances.subarray(0, this.starCount),
    );
    this.markStarsForUpload();
  }

  // Stars blend without a depth buffer, so they are kept ordered from far to near.
  private sortStarsFarToNear() {
    const spawnDistance = (index: number) =>
      this.stars.spawns[index * STAR_SPAWN_ITEM_SIZE + 2]!;
    Array.from({ length: this.starCount }, (_, index) => index)
      .sort((a, b) => spawnDistance(b) - spawnDistance(a))
      .forEach((sourceIndex, targetIndex) =>
        copyStar(this.stars, sourceIndex, this.scratchStars, targetIndex),
      );
    this.commitScratchStars();
  }

  private isStarDead(index: number) {
    return this.stars.deathDistances[index]! <= this.travelled;
  }

  private countDeadStars() {
    let deadCount = 0;
    for (let index = 0; index < this.starCount; index++) {
      if (this.isStarDead(index)) {
        deadCount++;
      }
    }
    return deadCount;
  }

  // Every star moves at the same speed and a respawned star is the farthest,
  // so moving respawned stars to the front keeps the far to near order.
  private respawnDeadStars() {
    const deadCount = this.countDeadStars();
    if (deadCount === 0) {
      return;
    }
    let respawnedCount = 0;
    let survivorCount = 0;
    for (let index = 0; index < this.starCount; index++) {
      if (this.isStarDead(index)) {
        spawnStar(this.scratchStars, respawnedCount++, this.travelled);
      } else {
        copyStar(
          this.stars,
          index,
          this.scratchStars,
          deadCount + survivorCount++,
        );
      }
    }
    this.commitScratchStars();
  }

  private rebaseDistances() {
    const offset = this.travelled;
    this.travelled = 0;
    for (let index = 0; index < this.starCount; index++) {
      this.stars.spawns[index * STAR_SPAWN_ITEM_SIZE + 2]! -= offset;
      this.stars.deathDistances[index]! -= offset;
    }
    this.markStarsForUpload();
  }

  handleResize({ width, height }: PixelSize) {
    this.renderer.setSize(width, height, false);
    this.uniforms.viewportSize.value.set(width, height);
    this.camera.aspect = this.getCanvasAspectRatio();
    this.camera.updateProjectionMatrix();

    const farCorner = new Vector3(1, 1, 1).unproject(this.camera);
    this.uniforms.starFarHalfExtent.value.set(farCorner.x, farCorner.y);
  }

  setSpeed(speed: number) {
    this.uniforms.starSpeed.value = speed;
  }

  setPaused(isPaused: boolean) {
    this.isPaused = isPaused;
  }

  setNumStars(numStars: number) {
    const resultingCount = Math.min(numStars, MAX_STAR_COUNT);
    for (let index = this.starCount; index < resultingCount; index++) {
      spawnStar(this.stars, index, this.travelled - Z_LIMIT * Math.random());
    }
    const hasNewStars = resultingCount > this.starCount;
    this.starCount = resultingCount;
    this.starGeometry.instanceCount = resultingCount;
    if (hasNewStars) {
      this.sortStarsFarToNear();
    }
  }

  requestFrame() {
    if (this.frameRequest !== undefined) {
      return;
    }
    this.frameRequest = requestAnimationFrame(this.drawFrame);
  }

  private drawFrame = (timestamp: number) => {
    this.frameRequest = undefined;
    const speed = this.uniforms.starSpeed.value;
    if (this.isPaused || speed <= 0) {
      this.previousTimestamp = undefined;
      this.render();
      return;
    }
    const elapsedMs = Math.min(
      timestamp - (this.previousTimestamp ?? timestamp),
      MAX_FRAME_ELAPSED_MS,
    );
    this.moveStars((speed * elapsedMs) / MS_PER_REFERENCE_FRAME);
    this.previousTimestamp = timestamp;
    this.requestFrame();
    this.render();
  };

  private moveStars(distance: number) {
    this.travelled += distance;
    this.respawnDeadStars();
    if (this.travelled >= REBASE_DISTANCE) {
      this.rebaseDistances();
    }
    this.uniforms.starTravelled.value = this.travelled;
  }
}

let starfield: StarfieldAnimation | undefined;

const handleMessage = (message: StarfieldMessage) => {
  switch (message.type) {
    case 'init':
      starfield = new StarfieldAnimation(message.canvas, message.size);
      break;
    case 'resize':
      starfield?.handleResize(message.size);
      break;
    case 'configure':
      starfield?.setSpeed(message.speed);
      starfield?.setNumStars(message.numStars);
      starfield?.setPaused(message.isPaused);
      break;
  }
  starfield?.requestFrame();
};

addEventListener('message', (event: MessageEvent<StarfieldMessage>) => {
  handleMessage(event.data);
});
