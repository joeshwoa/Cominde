"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Float,
  Text,
} from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import * as THREE from "three";

/** Viewport-aware stage fit — phone/narrow only; desktop (≥700) values stay fixed */
function useHeroStageFit() {
  const { size } = useThree();
  const w = size.width;
  const h = size.height;
  const narrow = w < 700;
  const phone = w < 480;
  const short = h < 720;

  // Desktop / full-width canvas — do not change (PC composition is locked)
  if (!narrow) {
    return {
      camZ: w < 1100 ? 5.85 : 5.5,
      emblemScale: 1,
      emblemY: 0.12,
      emblemX: 0,
      narrow,
      phone,
    };
  }

  // Phone (~390): larger emblem, slightly closer camera, lifted above copy band
  if (phone) {
    return {
      camZ: short ? 7.45 : 6.85,
      emblemScale: short ? 0.7 : 0.76,
      emblemY: short ? 0.92 : 0.72,
      emblemX: 0,
      narrow,
      phone,
    };
  }

  // Narrow tablet / large phone — light bump only
  return {
    camZ: short ? 6.45 : 6.05,
    emblemScale: 0.9,
    emblemY: 0.28,
    emblemX: 0,
    narrow,
    phone,
  };
}

export type SceneProgress = {
  scroll: number;
  chapter: number;
  pointer: { x: number; y: number };
  /** 0–1 when pointer is over the hero stage */
  hover: number;
};

/** Logo-accurate stack: deep teal → cyan → royal blue */
const PANE_COLORS = [
  new THREE.Color("#0f6b5c"),
  new THREE.Color("#1ec8b8"),
  new THREE.Color("#2f6fe0"),
];

const CHAPTER_TINTS = [
  new THREE.Color("#1ec8b8"),
  new THREE.Color("#4ad4c4"),
  new THREE.Color("#6b9ef5"),
  new THREE.Color("#2f6fe0"),
  new THREE.Color("#1ec8b8"),
];

/** Soft corner radius matching cominde-mark (~18% of half-width) */
const PANE_CORNER_RADIUS = 0.34;
const METAL = "#c8d4d2";

type Quality = "full" | "lite";

/**
 * Rounded parallelogram matching the Cominde mark:
 * skewed soft rectangles with filleted corners (not sharp cubes).
 */
function makeRoundedSkewShape(
  width: number,
  height: number,
  skew: number,
  radius: number,
) {
  const hw = width / 2;
  const hh = height / 2;
  const corners = [
    { x: -hw + skew, y: -hh },
    { x: hw + skew, y: -hh },
    { x: hw - skew, y: hh },
    { x: -hw - skew, y: hh },
  ];

  const edgeMin = Math.min(
    Math.hypot(corners[1].x - corners[0].x, corners[1].y - corners[0].y),
    Math.hypot(corners[2].x - corners[1].x, corners[2].y - corners[1].y),
  );
  const r = Math.min(radius, edgeMin * 0.42);

  const shape = new THREE.Shape();
  const n = corners.length;

  for (let i = 0; i < n; i++) {
    const prev = corners[(i + n - 1) % n];
    const curr = corners[i];
    const next = corners[(i + 1) % n];

    const toPrev = new THREE.Vector2(prev.x - curr.x, prev.y - curr.y).normalize();
    const toNext = new THREE.Vector2(next.x - curr.x, next.y - curr.y).normalize();

    const p1x = curr.x + toPrev.x * r;
    const p1y = curr.y + toPrev.y * r;
    const p2x = curr.x + toNext.x * r;
    const p2y = curr.y + toNext.y * r;

    if (i === 0) shape.moveTo(p1x, p1y);
    else shape.lineTo(p1x, p1y);

    shape.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
  }

  shape.closePath();
  return shape;
}

function makePaneGeometry(
  width: number,
  height: number,
  skew: number,
  depth: number,
  bevel: boolean,
  radius = PANE_CORNER_RADIUS,
  curveSegments?: number,
) {
  const shape = makeRoundedSkewShape(width, height, skew, radius);
  const curves = curveSegments ?? (bevel ? 12 : 6);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.038 : 0.012,
    bevelSize: bevel ? 0.03 : 0.01,
    bevelOffset: bevel ? -0.004 : 0,
    bevelSegments: bevel ? 6 : 2,
    curveSegments: curves,
  });
}

function makeFrameGeometry(
  width: number,
  height: number,
  skew: number,
  depth: number,
  inset = 0.055,
  radius = PANE_CORNER_RADIUS,
) {
  const outer = makeRoundedSkewShape(width, height, skew, radius);
  const hole = makeRoundedSkewShape(
    width - inset * 2,
    height - inset * 2,
    skew * 0.9,
    Math.max(0.08, radius - inset * 0.55),
  );
  const holePath = new THREE.Path();
  const pts = hole.getPoints(48);
  holePath.setFromPoints(pts);
  outer.holes.push(holePath);

  return new THREE.ExtrudeGeometry(outer, {
    depth: depth * 0.48,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 10,
  });
}

function GlassPane({
  color,
  width,
  height,
  skew,
  depth = 0.11,
  quality,
  boostRef,
  children,
}: {
  color: THREE.ColorRepresentation;
  width: number;
  height: number;
  skew: number;
  depth?: number;
  quality: Quality;
  boostRef?: MutableRefObject<number>;
  children?: ReactNode;
}) {
  const full = quality === "full";
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const physicalMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const standardMat = useRef<THREE.MeshStandardMaterial>(null);

  const geometry = useMemo(
    () =>
      makePaneGeometry(
        width,
        height,
        skew,
        depth,
        full,
        PANE_CORNER_RADIUS,
        full ? 12 : 5,
      ),
    [width, height, skew, depth, full],
  );
  const frame = useMemo(
    () => (full ? makeFrameGeometry(width, height, skew, depth) : null),
    [width, height, skew, depth, full],
  );
  const glowGeo = useMemo(
    () =>
      makePaneGeometry(
        width * 0.92,
        height * 0.92,
        skew * 0.92,
        0.002,
        false,
        PANE_CORNER_RADIUS * 0.9,
        4,
      ),
    [width, height, skew],
  );

  useFrame((_, delta) => {
    const emissiveBoost = boostRef?.current ?? 0;
    if (glowMat.current) {
      const target = (full ? 0.3 : 0.34) + emissiveBoost * 0.38;
      glowMat.current.opacity = THREE.MathUtils.damp(
        glowMat.current.opacity,
        target,
        5,
        delta,
      );
    }
    if (full && physicalMat.current) {
      const mat = physicalMat.current;
      const targetClear = 1 + emissiveBoost * 0.15;
      mat.clearcoat = THREE.MathUtils.damp(
        mat.clearcoat,
        Math.min(1, targetClear),
        4,
        delta,
      );
      mat.envMapIntensity = THREE.MathUtils.damp(
        mat.envMapIntensity,
        1.7 + emissiveBoost * 0.55,
        4,
        delta,
      );
    } else if (!full && standardMat.current) {
      const mat = standardMat.current;
      mat.envMapIntensity = THREE.MathUtils.damp(
        mat.envMapIntensity,
        1.05 + emissiveBoost * 0.45,
        4,
        delta,
      );
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        0.24 + emissiveBoost * 0.38,
        4,
        delta,
      );
    }
  });

  return (
    <group>
      <mesh
        geometry={geometry}
        castShadow={full}
        receiveShadow={full}
        position={[0, 0, -depth / 2]}
      >
        {full ? (
          <meshPhysicalMaterial
            ref={physicalMat}
            color={color}
            metalness={0.06}
            roughness={0.045}
            transmission={0.82}
            thickness={0.95}
            ior={1.5}
            transparent
            opacity={0.92}
            envMapIntensity={1.7}
            clearcoat={1}
            clearcoatRoughness={0.06}
            iridescence={0.42}
            iridescenceIOR={1.28}
            iridescenceThicknessRange={[100, 420]}
            attenuationColor={color}
            attenuationDistance={1.15}
            specularIntensity={1.15}
            specularColor="#e8fffb"
          />
        ) : (
          /* Lite only: slightly richer panes — no transmission/iridescence */
          <meshStandardMaterial
            ref={standardMat}
            color={color}
            metalness={0.28}
            roughness={0.16}
            transparent
            opacity={0.92}
            envMapIntensity={1.05}
            emissive={color}
            emissiveIntensity={0.24}
          />
        )}
      </mesh>

      {frame && (
        <mesh geometry={frame} castShadow position={[0, 0, -depth * 0.12]}>
          <meshStandardMaterial
            color={METAL}
            metalness={0.94}
            roughness={0.18}
            envMapIntensity={1.35}
          />
        </mesh>
      )}

      <mesh position={[0, 0, -depth - 0.014]} geometry={glowGeo}>
        <meshBasicMaterial
          ref={glowMat}
          color={color}
          transparent
          opacity={full ? 0.3 : 0.34}
          depthWrite={false}
        />
      </mesh>
      {children}
    </group>
  );
}

function CodeGlyph({
  children,
  position,
  size = 0.42,
  color = "#f6f6f6",
  emissive = "#1ec8b8",
  highlightRef,
  highlightScale = 1,
  quality,
}: {
  children: string;
  position: [number, number, number];
  size?: number;
  color?: string;
  emissive?: string;
  highlightRef?: MutableRefObject<number>;
  highlightScale?: number;
  quality: Quality;
}) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const disc = useRef<THREE.MeshStandardMaterial>(null);
  const group = useRef<THREE.Group>(null);
  const full = quality === "full";

  useFrame((state, delta) => {
    const highlight = (highlightRef?.current ?? 0) * highlightScale;
    const pulse = 0.5 + Math.sin(state.clock.elapsedTime * 2.4) * 0.12;
    const intensity = 0.35 + highlight * 0.85 + pulse * highlight * 0.35;
    if (mat.current) {
      mat.current.emissiveIntensity = THREE.MathUtils.damp(
        mat.current.emissiveIntensity,
        intensity,
        6,
        delta,
      );
    }
    if (disc.current) {
      disc.current.opacity = THREE.MathUtils.damp(
        disc.current.opacity,
        0.45 + highlight * 0.35,
        5,
        delta,
      );
    }
    if (group.current) {
      const s = 1 + highlight * 0.08;
      group.current.scale.setScalar(
        THREE.MathUtils.damp(group.current.scale.x, s, 5, delta),
      );
    }
  });

  return (
    <group ref={group} position={position}>
      {full && (
        <mesh position={[0, 0, -0.016]}>
          <circleGeometry args={[size * 0.52, 16]} />
          <meshStandardMaterial
            ref={disc}
            color="#121212"
            metalness={0.55}
            roughness={0.4}
            transparent
            opacity={0.5}
          />
        </mesh>
      )}
      <Text
        fontSize={size}
        anchorX="center"
        anchorY="middle"
        letterSpacing={-0.05}
        fillOpacity={0.98}
        outlineWidth={0.012}
        outlineColor="#050505"
        outlineOpacity={0.45}
      >
        {children}
        <meshStandardMaterial
          ref={mat}
          color={color}
          emissive={emissive}
          emissiveIntensity={0.4}
          toneMapped={false}
          metalness={0.12}
          roughness={0.32}
        />
      </Text>
    </group>
  );
}

function NodeConstellation({
  progress,
  quality,
}: {
  progress: MutableRefObject<SceneProgress>;
  quality: Quality;
}) {
  const group = useRef<THREE.Group>(null);
  const line = useRef<THREE.LineSegments>(null);
  const full = quality === "full";

  const nodes = useMemo(
    () =>
      (
        full
          ? [
              [-1.55, 0.95, -0.35],
              [-0.15, 1.38, 0.18],
              [1.48, 0.78, -0.12],
              [1.62, -0.48, 0.32],
              [0.12, -1.28, 0.08],
              [-1.4, -0.72, 0.22],
            ]
          : [
              [-1.35, 0.85, -0.2],
              [1.3, 0.7, -0.1],
              [1.2, -0.55, 0.2],
              [-1.2, -0.65, 0.15],
            ]
      ) as [number, number, number][],
    [full],
  );

  const positions = useMemo(() => {
    const pts: number[] = [];
    const edges: [number, number][] = full
      ? [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4],
          [4, 5],
          [5, 0],
          [1, 4],
          [2, 5],
        ]
      : [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ];
    for (const [a, b] of edges) {
      pts.push(...nodes[a], ...nodes[b]);
    }
    return new Float32Array(pts);
  }, [nodes, full]);

  useFrame((state) => {
    if (!line.current || !group.current) return;
    const mat = line.current.material as THREE.LineBasicMaterial;
    const breathe = Math.sin(state.clock.elapsedTime * 0.9) * 0.06;
    const hover = progress.current.hover;
    mat.opacity =
      0.2 +
      breathe +
      progress.current.scroll * 0.1 +
      Math.abs(progress.current.pointer.x) * 0.05 +
      hover * 0.18;
    group.current.rotation.z =
      progress.current.pointer.x * 0.05 + hover * 0.02;
    group.current.rotation.x =
      progress.current.pointer.y * 0.04 - hover * 0.015;
    group.current.scale.setScalar(1 + hover * 0.04);
  });

  return (
    <group ref={group}>
      <lineSegments ref={line}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          color="#5eead4"
          transparent
          opacity={0.26}
          depthWrite={false}
        />
      </lineSegments>
      {nodes.map((n, i) => (
        <mesh key={i} position={n}>
          <sphereGeometry args={[full ? 0.028 : 0.022, full ? 12 : 8, full ? 12 : 8]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#1ec8b8" : "#2f6fe0"}
            metalness={0.75}
            roughness={0.25}
            emissive={i % 2 === 0 ? "#1ec8b8" : "#2f6fe0"}
            emissiveIntensity={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

function FloatingAccents({
  progress,
}: {
  progress: MutableRefObject<SceneProgress>;
}) {
  const group = useRef<THREE.Group>(null);
  const slabs = useMemo(
    () =>
      [
        {
          pos: [-2.05, 0.4, -0.85] as const,
          rot: 0.32,
          s: [0.5, 0.055, 0.28] as const,
          c: "#0f6b5c",
          radius: 0.04,
        },
        {
          pos: [2.0, -0.18, -0.55] as const,
          rot: -0.26,
          s: [0.42, 0.05, 0.26] as const,
          c: "#2f6fe0",
          radius: 0.035,
        },
        {
          pos: [1.5, 1.12, -1.05] as const,
          rot: 0.48,
          s: [0.34, 0.045, 0.2] as const,
          c: "#1ec8b8",
          radius: 0.03,
        },
      ] as const,
    [],
  );

  const geos = useMemo(
    () =>
      slabs.map((s) =>
        makePaneGeometry(s.s[0], s.s[2], 0.04, s.s[1], true, s.radius),
      ),
    [slabs],
  );

  useFrame((state, delta) => {
    if (!group.current) return;
    const t = progress.current.scroll;
    const hover = progress.current.hover;
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      state.clock.elapsedTime * 0.06 + t * 0.32 + hover * 0.2,
      1.8,
      delta,
    );
    group.current.children.forEach((child, i) => {
      child.position.y =
        slabs[i].pos[1] +
        Math.sin(state.clock.elapsedTime * 0.55 + i * 1.4) * 0.06 +
        t * (i % 2 === 0 ? 0.12 : -0.1) +
        hover * 0.08 * (i - 1);
    });
  });

  return (
    <group ref={group}>
      {slabs.map((s, i) => (
        <mesh
          key={i}
          geometry={geos[i]}
          position={s.pos}
          rotation={[0.18, s.rot, 0.12]}
          castShadow
        >
          <meshPhysicalMaterial
            color={s.c}
            metalness={0.72}
            roughness={0.16}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
            transparent
            opacity={0.64}
            emissive={s.c}
            emissiveIntensity={0.16}
            envMapIntensity={1.15}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Per-chapter morph targets for clearer scroll storytelling */
function chapterMorph(chapter: number, scroll: number) {
  const c = Math.min(4, Math.max(0, chapter));
  const band = scroll * 4;
  const local = THREE.MathUtils.clamp(band - c + 0.5, 0, 1);

  switch (c) {
    case 0:
      return {
        fan: 0.15 + local * 0.1,
        orbit: 0.08,
        depth: 0.2,
        glyph: 0.15,
        leanAmp: 1,
      };
    case 1:
      return {
        fan: 0.55 + local * 0.35,
        orbit: 0.2,
        depth: 0.45,
        glyph: 0.35,
        leanAmp: 1.15,
      };
    case 2:
      return {
        fan: 0.4,
        orbit: 0.75 + local * 0.35,
        depth: 0.55,
        glyph: 0.45,
        leanAmp: 1.25,
      };
    case 3:
      return {
        fan: 0.35,
        orbit: 0.45,
        depth: 0.85 + local * 0.35,
        glyph: 0.55,
        leanAmp: 1.1,
      };
    default:
      return {
        fan: 0.2,
        orbit: 0.25,
        depth: 0.35,
        glyph: 0.95,
        leanAmp: 0.85,
      };
  }
}

function ComindeEmblem({
  progress,
  quality,
}: {
  progress: MutableRefObject<SceneProgress>;
  quality: Quality;
}) {
  const root = useRef<THREE.Group>(null);
  const stack = useRef<THREE.Group>(null);
  const panes = useRef<(THREE.Group | null)[]>([]);
  const target = useRef(new THREE.Vector3());
  const tint = useRef(new THREE.Color(CHAPTER_TINTS[0]));
  const rimLight = useRef<THREE.PointLight>(null);
  const coreLight = useRef<THREE.PointLight>(null);
  const hoverBoost = useRef(0);
  const glyphHighlight = useRef(0);
  const paneBoost0 = useRef(0);
  const paneBoost1 = useRef(0);
  const paneBoost2 = useRef(0);
  const paneBoosts = [paneBoost0, paneBoost1, paneBoost2];
  const fit = useHeroStageFit();

  useFrame((state, delta) => {
    if (!root.current || !stack.current) return;
    const { scroll, chapter, pointer, hover } = progress.current;
    const t = scroll;
    const morph = chapterMorph(chapter, t);
    const unfold = THREE.MathUtils.smoothstep(t, 0.04, 0.82);
    const breathe = Math.sin(state.clock.elapsedTime * 0.72) * 0.035;
    const pulse = 0.5 + Math.sin(state.clock.elapsedTime * 2.1) * 0.5;

    hoverBoost.current = THREE.MathUtils.damp(
      hoverBoost.current,
      hover,
      5.5,
      delta,
    );
    glyphHighlight.current = THREE.MathUtils.damp(
      glyphHighlight.current,
      morph.glyph * 0.55 +
        hoverBoost.current * 0.7 +
        pulse * hoverBoost.current * 0.25,
      4.5,
      delta,
    );

    const leanAmp =
      (quality === "full" ? 1 : 0.55) *
      morph.leanAmp *
      (1 + hoverBoost.current * 0.55);
    const leanX = pointer.x * 0.42 * leanAmp;
    const leanY = pointer.y * 0.26 * leanAmp;

    const para = 0.85 + hoverBoost.current * 0.55;
    target.current.set(
      leanX * 0.85 * para +
        Math.sin(t * Math.PI * 2 + morph.orbit) * 0.1 +
        fit.emblemX,
      leanY * 0.65 * para - t * 0.38 + fit.emblemY + breathe,
      leanX * -0.28 * para - morph.depth * 0.08,
    );
    root.current.position.lerp(target.current, 1 - Math.exp(-delta * 5.5));

    root.current.rotation.x = THREE.MathUtils.damp(
      root.current.rotation.x,
      leanY * 0.48 + t * 0.42 + breathe * 0.4 + hoverBoost.current * 0.08,
      3.8,
      delta,
    );
    root.current.rotation.y = THREE.MathUtils.damp(
      root.current.rotation.y,
      leanX * 0.72 +
        state.clock.elapsedTime * (0.08 + morph.orbit * 0.12) +
        t * 0.75 +
        morph.orbit * 0.55,
      3.4,
      delta,
    );
    root.current.rotation.z = THREE.MathUtils.damp(
      root.current.rotation.z,
      leanX * -0.18 + 0.1 + hoverBoost.current * pointer.x * 0.06,
      3,
      delta,
    );

    const fan = morph.fan + hoverBoost.current * 0.42;
    const depthSep = morph.depth + hoverBoost.current * 0.55;
    const offsets = [
      { x: -0.14, y: 0.2, z: -0.16, rx: -0.09, ry: 0.2 },
      { x: 0, y: 0, z: 0, rx: 0, ry: 0.11 },
      { x: 0.15, y: -0.18, z: 0.18, rx: 0.11, ry: 0.05 },
    ];

    panes.current.forEach((pane, i) => {
      if (!pane) return;
      const o = offsets[i];
      const spread = (unfold * 0.55 + fan) * (0.42 + i * 0.16);
      const tx =
        o.x +
        (i - 1) * spread * 0.72 +
        leanX * 0.05 * i +
        hoverBoost.current * (i - 1) * 0.12;
      const ty =
        o.y +
        (1 - i) * spread * 0.42 +
        leanY * 0.035 +
        breathe * (i - 1) * 0.18;
      const tz =
        o.z +
        (i - 1) * (0.12 + depthSep * 0.48) +
        hoverBoost.current * (i - 1) * 0.14;
      pane.position.x = THREE.MathUtils.damp(pane.position.x, tx, 4.5, delta);
      pane.position.y = THREE.MathUtils.damp(pane.position.y, ty, 4.5, delta);
      pane.position.z = THREE.MathUtils.damp(pane.position.z, tz, 4.5, delta);
      pane.rotation.x = THREE.MathUtils.damp(
        pane.rotation.x,
        o.rx +
          leanY * 0.09 +
          fan * (i - 1) * 0.18 +
          hoverBoost.current * (i - 1) * 0.06,
        3.8,
        delta,
      );
      pane.rotation.y = THREE.MathUtils.damp(
        pane.rotation.y,
        o.ry + leanX * 0.12 + morph.orbit * (i - 1) * 0.08,
        3.8,
        delta,
      );

      paneBoosts[i].current = THREE.MathUtils.damp(
        paneBoosts[i].current,
        hoverBoost.current * (0.55 + Math.abs(pointer.x) * 0.3) +
          morph.glyph * (i === chapter % 3 ? 0.45 : 0.12) +
          pulse * hoverBoost.current * 0.2,
        5,
        delta,
      );
    });

    const scale =
      fit.emblemScale *
      (1 +
        Math.sin(t * Math.PI) * 0.05 +
        chapter * 0.01 +
        breathe * 0.35 +
        hoverBoost.current * 0.045 +
        morph.glyph * 0.03);
    stack.current.scale.setScalar(
      THREE.MathUtils.damp(stack.current.scale.x, scale, 3.6, delta),
    );

    const idx = Math.min(CHAPTER_TINTS.length - 1, Math.max(0, chapter));
    tint.current.lerp(CHAPTER_TINTS[idx], 1 - Math.exp(-delta * 2.4));
    if (rimLight.current) {
      rimLight.current.color.copy(tint.current);
      rimLight.current.intensity =
        1.35 +
        Math.abs(pointer.x) * 0.55 +
        Math.abs(pointer.y) * 0.32 +
        unfold * 0.35 +
        breathe * 2 +
        hoverBoost.current * (0.9 + pulse * 0.55);
    }
    if (coreLight.current) {
      coreLight.current.intensity =
        0.6 +
        unfold * 0.35 +
        Math.abs(breathe) * 3 +
        hoverBoost.current * 0.7 +
        morph.glyph * 0.35;
    }
  });

  const floatProps =
    quality === "full"
      ? { speed: 0.85, rotationIntensity: 0.08, floatIntensity: 0.18 }
      : { speed: 0.55, rotationIntensity: 0.04, floatIntensity: 0.1 };

  return (
    <Float {...floatProps}>
      <group ref={root}>
        <pointLight
          ref={rimLight}
          position={[0.45, 0.65, 1.5]}
          intensity={1.35}
          color="#1ec8b8"
          distance={9}
          decay={2}
        />
        <pointLight
          ref={coreLight}
          position={[-0.3, -0.2, 0.9]}
          intensity={0.65}
          color="#2f6fe0"
          distance={6}
          decay={2}
        />
        <spotLight
          position={[1.8, 2.2, 2.4]}
          angle={0.55}
          penumbra={0.7}
          intensity={quality === "full" ? 0.85 : 0.72}
          color="#e8fffb"
          distance={12}
        />
        <group ref={stack} rotation={[0.16, -0.32, 0.07]}>
          <group
            ref={(el) => {
              panes.current[0] = el;
            }}
          >
            <GlassPane
              color={PANE_COLORS[0]}
              width={2.08}
              height={2.38}
              skew={0.28}
              depth={0.12}
              quality={quality}
              boostRef={paneBoost0}
            >
              {/* Font Suspense per-glyph — panes paint immediately */}
              <Suspense fallback={null}>
                <CodeGlyph
                  position={[-0.52, 0.74, 0.11]}
                  size={0.5}
                  emissive="#0f6b5c"
                  highlightRef={glyphHighlight}
                  quality={quality}
                >
                  C
                </CodeGlyph>
              </Suspense>
            </GlassPane>
          </group>

          <group
            ref={(el) => {
              panes.current[1] = el;
            }}
          >
            <GlassPane
              color={PANE_COLORS[1]}
              width={2.08}
              height={2.38}
              skew={0.28}
              depth={0.12}
              quality={quality}
              boostRef={paneBoost1}
            >
              <Suspense fallback={null}>
                <CodeGlyph
                  position={[-0.18, 0.06, 0.11]}
                  size={0.52}
                  emissive="#1ec8b8"
                  highlightRef={glyphHighlight}
                  quality={quality}
                >
                  {"{"}
                </CodeGlyph>
              </Suspense>
              {quality === "full" && (
                <Suspense fallback={null}>
                  <CodeGlyph
                    position={[0.44, -0.06, 0.11]}
                    size={0.46}
                    color="#e8fffb"
                    emissive="#1ec8b8"
                    highlightRef={glyphHighlight}
                    highlightScale={0.85}
                    quality={quality}
                  >
                    ;
                  </CodeGlyph>
                </Suspense>
              )}
            </GlassPane>
          </group>

          <group
            ref={(el) => {
              panes.current[2] = el;
            }}
          >
            <GlassPane
              color={PANE_COLORS[2]}
              width={2.08}
              height={2.38}
              skew={0.28}
              depth={0.12}
              quality={quality}
              boostRef={paneBoost2}
            >
              <Suspense fallback={null}>
                <CodeGlyph
                  position={[0.56, -0.58, 0.11]}
                  size={0.52}
                  emissive="#2f6fe0"
                  highlightRef={glyphHighlight}
                  quality={quality}
                >
                  {"}"}
                </CodeGlyph>
              </Suspense>
            </GlassPane>
          </group>
        </group>

        {quality === "full" && (
          <NodeConstellation progress={progress} quality={quality} />
        )}
        {quality === "full" && <FloatingAccents progress={progress} />}
      </group>
    </Float>
  );
}

function OrbitDust({
  progress,
}: {
  progress: MutableRefObject<SceneProgress>;
}) {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(80 * 3);
    for (let i = 0; i < 80; i++) {
      const r = 2.1 + Math.random() * 3.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.48;
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!points.current) return;
    points.current.rotation.y += delta * (0.028 + progress.current.hover * 0.04);
    points.current.rotation.x =
      progress.current.scroll * 0.25 + progress.current.pointer.y * 0.05;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.028}
        color="#5eead4"
        transparent
        opacity={0.42}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function CameraRig({
  progress,
}: {
  progress: MutableRefObject<SceneProgress>;
}) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3(0, 0, 0));
  const fit = useHeroStageFit();

  useFrame((_, delta) => {
    const { scroll, pointer, chapter, hover } = progress.current;
    const morph = chapterMorph(chapter, scroll);
    const z =
      fit.camZ -
      scroll * 0.85 -
      chapter * 0.04 -
      morph.depth * 0.35 -
      hover * 0.22;
    const x =
      pointer.x * (0.48 + hover * 0.22) +
      Math.sin(scroll * Math.PI + morph.orbit) * 0.28;
    // Phone / narrow camera height only — desktop stays 0.18
    const y =
      (fit.phone ? 0.48 : fit.narrow ? 0.26 : 0.18) +
      pointer.y * (0.26 + hover * 0.1) -
      scroll * 0.36;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, x, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, y, 3, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 2.6, delta);

    look.current.set(
      pointer.x * -0.32 * (1 + hover * 0.3),
      pointer.y * -0.16 - scroll * 0.15 + (fit.phone ? 0.32 : 0),
      0,
    );
    camera.lookAt(look.current);
  });

  return null;
}

/** Marks ready on first committed frame — also used as secondary signal */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    onReady();
  });
  return null;
}

function PostFX({ quality }: { quality: Quality }) {
  if (quality !== "full") return null;
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={0.34}
        luminanceThreshold={0.68}
        luminanceSmoothing={0.32}
        mipmapBlur
      />
      <Vignette offset={0.28} darkness={0.42} />
    </EffectComposer>
  );
}

function Scene({
  progress,
  quality,
  onReady,
}: {
  progress: MutableRefObject<SceneProgress>;
  quality: Quality;
  onReady: () => void;
}) {
  const full = quality === "full";

  return (
    <>
      <ReadySignal onReady={onReady} />
      <color attach="background" args={["#111111"]} />
      <fog attach="fog" args={["#111111", 7, 16]} />
      {/* SoftShadows removed: drei soft-shadow chunks break on three@0.185
          (unpackRGBAToDepth) and kill MeshPhysical/Standard materials →
          flat panes + constellation wireframe looking like a 2D fallback. */}

      <ambientLight intensity={full ? 0.16 : 0.38} />
      <directionalLight
        position={[4.4, 3.6, 5.2]}
        intensity={full ? 1.55 : 1.4}
        color="#f6f6f6"
        castShadow={full}
        shadow-mapSize={full ? [1024, 1024] : [512, 512]}
        shadow-bias={-0.0002}
      />
      <directionalLight
        position={[-3.4, -0.8, -2.2]}
        intensity={full ? 0.7 : 0.68}
        color="#1ec8b8"
      />
      <directionalLight
        position={[2.2, -2.2, 1.2]}
        intensity={full ? 0.52 : 0.5}
        color="#2f6fe0"
      />
      <pointLight
        position={[0, 2.4, 1.4]}
        intensity={full ? 0.42 : 0.55}
        color="#a5f3e8"
      />
      <hemisphereLight args={["#2a3a42", "#0a0a0a", full ? 0.38 : 0.48]} />

      <ComindeEmblem progress={progress} quality={quality} />
      {full && <OrbitDust progress={progress} />}
      <CameraRig progress={progress} />

      {full && (
        <ContactShadows
          position={[0, -1.85, 0]}
          opacity={0.5}
          scale={12}
          blur={2.6}
          far={4.5}
          color="#000000"
        />
      )}

      {/* HDRI / post only on full — never block the emblem */}
      {full && (
        <Suspense fallback={null}>
          <Environment preset="studio" environmentIntensity={0.62} />
          <PostFX quality={quality} />
        </Suspense>
      )}
    </>
  );
}

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}

function detectWeakGpu(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl || !(gl instanceof WebGLRenderingContext)) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = (
      ext
        ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER)
    ) as string;
    const r = (renderer || "").toLowerCase();
    return (
      r.includes("swiftshader") ||
      r.includes("llvmpipe") ||
      r.includes("software") ||
      r.includes("mali-4") ||
      r.includes("mali-t") ||
      r.includes("adreno 3") ||
      r.includes("adreno 4") ||
      r.includes("adreno 5") ||
      r.includes("powervr") ||
      r.includes("intel hd") ||
      r.includes("intel(r) hd")
    );
  } catch {
    return false;
  }
}

/**
 * Quality policy:
 * - Static mark ONLY for reduced-motion, save-data, or WebGL failure
 * - Mobile / weak CPU/GPU/memory → lite WebGL
 * - Desktop → full WebGL
 */
function pickHeroMode(): {
  mode: "webgl" | "fallback";
  quality: Quality;
  dpr: [number, number] | number;
} {
  const w = window.innerWidth;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conn = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  const saveData = Boolean(conn?.saveData);
  const slowNet =
    conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g";

  if (reduced || saveData || slowNet || !supportsWebGL()) {
    return { mode: "fallback", quality: "lite", dpr: 1 };
  }

  const cores = navigator.hardwareConcurrency || 8;
  const lowCpu = cores > 0 && cores <= 4;
  const deviceMemory =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const lowMem = deviceMemory <= 4;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const mobileUA =
    /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry/i.test(
      navigator.userAgent,
    );
  const weakGpu = detectWeakGpu();
  const preferLite =
    w < 1024 || coarse || mobileUA || lowCpu || lowMem || weakGpu;

  if (preferLite) {
    const cap = weakGpu || lowMem || cores <= 2 ? 1 : 1.25;
    return {
      mode: "webgl",
      quality: "lite",
      dpr: [1, Math.min(window.devicePixelRatio || 1, cap)],
    };
  }

  const cap = w >= 1800 ? 1.75 : 1.5;
  return {
    mode: "webgl",
    quality: "full",
    dpr: [1, Math.min(window.devicePixelRatio || 1, cap)],
  };
}

/**
 * Brief depth-matched placeholder — only visible for a few hundred ms max.
 * Prefer real WebGL; this is a near-identical stack silhouette, not a long boot UI.
 */
function HeroAtmosphere() {
  return (
    <div className="hero-atmosphere" aria-hidden>
      <div className="hero-atmosphere__glow hero-atmosphere__glow--teal" />
      <div className="hero-atmosphere__glow hero-atmosphere__glow--cyan" />
      <div className="hero-atmosphere__glow hero-atmosphere__glow--blue" />
      <div className="hero-atmosphere__stack">
        <span className="hero-atmosphere__pane hero-atmosphere__pane--teal" />
        <span className="hero-atmosphere__pane hero-atmosphere__pane--cyan" />
        <span className="hero-atmosphere__pane hero-atmosphere__pane--blue" />
      </div>
    </div>
  );
}

function BrandMarkFallback() {
  return (
    <div className="hero-fallback" aria-hidden>
      <div className="hero-fallback__glow hero-fallback__glow--teal" />
      <div className="hero-fallback__glow hero-fallback__glow--cyan" />
      <div className="hero-fallback__glow hero-fallback__glow--blue" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="hero-fallback__mark"
        src="/brand/cominde-mark.png"
        alt=""
        width={280}
        height={280}
      />
    </div>
  );
}

export function HeroCanvas({
  progress,
}: {
  progress: MutableRefObject<SceneProgress>;
}) {
  // Optimistic webgl+lite so Canvas mounts on first paint (no "pending" gate).
  // Refined in useEffect after hydration (full / fallback).
  const [mode, setMode] = useState<"webgl" | "fallback">("webgl");
  const [quality, setQuality] = useState<Quality>("lite");
  const [dpr, setDpr] = useState<[number, number] | number>(1);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const stageHover = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const invalidateRef = useRef<(() => void) | null>(null);

  const onReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const active = inView && tabVisible;
  const frameloop = active ? "always" : "never";

  useLayoutEffect(() => {
    const next = pickHeroMode();
    setMode(next.mode);
    setQuality(next.quality);
    setDpr(next.dpr);
    if (next.mode === "fallback") {
      setSceneReady(true);
    }
  }, []);

  useEffect(() => {
    const onResize = () => {
      const next = pickHeroMode();
      // DPR only — never flip quality after first pick (avoids remounting materials mid-session)
      setDpr(next.dpr);
      if (next.mode === "fallback") {
        setMode("fallback");
        setSceneReady(true);
      }
    };
    window.addEventListener("resize", onResize, { passive: true });

    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => {
      const next = pickHeroMode();
      if (next.mode === "fallback") {
        setMode("fallback");
        setQuality(next.quality);
        setDpr(next.dpr);
        setSceneReady(true);
      }
    };
    mqReduce.addEventListener("change", onMq);

    const dampHover = () => {
      const target = stageHover.current ? 1 : 0;
      progress.current.hover += (target - progress.current.hover) * 0.18;
    };
    const hoverRaf = window.setInterval(dampHover, 32);

    const onMove = (e: PointerEvent) => {
      if (window.matchMedia("(pointer: coarse)").matches) {
        progress.current.pointer.x = 0;
        progress.current.pointer.y = 0;
        return;
      }
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -((e.clientY / window.innerHeight) * 2 - 1);
      progress.current.pointer.x = x;
      progress.current.pointer.y = y;

      const stage = document.querySelector(".home-stage");
      if (stage) {
        const r = stage.getBoundingClientRect();
        stageHover.current =
          e.clientX >= r.left &&
          e.clientX <= r.right &&
          e.clientY >= r.top &&
          e.clientY <= r.bottom;
      }
    };
    const onLeave = () => {
      stageHover.current = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    // Resume after tab return — classic rAF stall fix
    const onVisibility = () => {
      const visible = !document.hidden;
      setTabVisible(visible);
      if (visible) {
        // Keep stage active; some browsers report IO=0 while hidden
        setInView(true);
        invalidateRef.current?.();
      }
    };
    setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    // Pause WebGL when hero stage leaves the viewport (battery); run ASAP when in view
    const stage = rootRef.current?.closest(".home-stage") ?? rootRef.current;
    let io: IntersectionObserver | null = null;
    if (stage) {
      io = new IntersectionObserver(
        ([entry]) => {
          // Ignore false-negatives while the document is hidden
          if (document.hidden) return;
          const nowInView = entry.isIntersecting && entry.intersectionRatio > 0;
          setInView(nowInView);
          if (nowInView) {
            invalidateRef.current?.();
          }
        },
        { threshold: [0, 0.01, 0.05], rootMargin: "20% 0px" },
      );
      io.observe(stage);
    }

    // Hard fail → static mark only; do not leave user on 2D atmosphere forever
    const failSafe = window.setTimeout(() => {
      setSceneReady((ready) => {
        if (!ready) {
          setWebglFailed(true);
          setMode("fallback");
          return true;
        }
        return ready;
      });
    }, 8000);

    // Micro-placeholder: force-hide atmosphere even if first frame is slow
    const bootCap = window.setTimeout(() => {
      setSceneReady(true);
    }, 480);

    return () => {
      mqReduce.removeEventListener("change", onMq);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
      window.clearTimeout(failSafe);
      window.clearTimeout(bootCap);
      window.clearInterval(hoverRaf);
    };
  }, [progress]);

  // Kick a frame when becoming active again
  useEffect(() => {
    if (active) invalidateRef.current?.();
  }, [active]);

  const showFallback = mode === "fallback" || webglFailed;
  const showCanvas = mode === "webgl" && !webglFailed;
  // Atmosphere only until GL is up — capped ~320ms via bootCap
  const showAtmosphere = showCanvas && !sceneReady;

  if (showFallback && sceneReady) {
    return <BrandMarkFallback />;
  }

  return (
    <div
      ref={rootRef}
      className="hero-canvas"
      aria-hidden
      data-quality={quality}
      data-ready={sceneReady ? "true" : "false"}
      data-active={active ? "true" : "false"}
    >
      {showAtmosphere && <HeroAtmosphere />}
      {showCanvas && (
        <div className={`hero-canvas__gl ${sceneReady ? "is-ready" : "is-booting"}`}>
          <Canvas
            dpr={dpr}
            shadows={quality === "full"}
            frameloop={frameloop}
            camera={{ position: [0, 0.2, 5.5], fov: 40, near: 0.1, far: 40 }}
            gl={{
              antialias: quality === "full",
              alpha: false,
              powerPreference:
                quality === "full" ? "high-performance" : "low-power",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
              failIfMajorPerformanceCaveat: false,
              stencil: false,
              depth: true,
            }}
            onCreated={({ gl, invalidate }) => {
              gl.setClearColor("#111111");
              gl.shadowMap.type = THREE.PCFShadowMap;
              invalidateRef.current = invalidate;
              // Sync ready — do NOT wait on rAF (stalls when tab was backgrounded)
              setSceneReady(true);
              invalidate();

              const canvas = gl.domElement;
              const onContextLost = (e: Event) => {
                e.preventDefault();
                setWebglFailed(true);
                setMode("fallback");
                setSceneReady(true);
              };
              canvas.addEventListener("webglcontextlost", onContextLost, {
                once: true,
              });
            }}
          >
            <Scene
              progress={progress}
              quality={quality}
              onReady={onReady}
            />
          </Canvas>
        </div>
      )}
    </div>
  );
}
