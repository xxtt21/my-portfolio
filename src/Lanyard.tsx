/**
 * Interactive 3D lanyard badge.
 * Technique from Vercel's "Building an interactive 3D event badge with React Three Fiber":
 * a chain of Rapier rigid bodies joined by rope joints, a card on a spherical joint,
 * and a MeshLine strap drawn along a smoothed curve through the joints.
 * The card and strap are generated in code (no .glb / .png assets needed).
 */
import * as THREE from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, extend, useFrame, useThree, type ThreeElement, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useRopeJoint,
  useSphericalJoint,
  type RapierRigidBody,
  type RigidBodyProps,
} from '@react-three/rapier'
import { MeshLineGeometry, MeshLineMaterial } from 'meshline'
import { CARD_H, CARD_W, OWNER_LOOK, chrome, drawCardFace, drawMark, useImage, type BadgeLook } from './badgeArt'

/**
 * meshline's shader spots a line's first and last point with an exact ==
 * between two positions computed in slightly different ways. Float rounding
 * makes that test fail at random, so the strap end gets a garbage direction:
 * it pinched to a point and flickered. Compare with a small tolerance instead.
 */
class StrapLineMaterial extends MeshLineMaterial {
  constructor(parameters: ConstructorParameters<typeof MeshLineMaterial>[0]) {
    super(parameters)
    this.vertexShader = this.vertexShader
      .replace('if (nextP == currentP)', 'if (distance(nextP, currentP) < 1e-5)')
      .replace('else if (prevP == currentP)', 'else if (distance(prevP, currentP) < 1e-5)')
  }
}

extend({ MeshLineGeometry, MeshLineMaterial, StrapLineMaterial })

declare module '@react-three/fiber' {
  interface ThreeElements {
    meshLineGeometry: ThreeElement<typeof MeshLineGeometry>
    meshLineMaterial: ThreeElement<typeof MeshLineMaterial>
    strapLineMaterial: ThreeElement<typeof StrapLineMaterial>
  }
}

type LerpedBody = RapierRigidBody & { lerped?: THREE.Vector3 }

export type LanyardProps = {
  name: string
  role: string
  /** Photo shown on the card face (path under public/). */
  photo?: string
  /** Short mark drawn on the strap, e.g. initials. */
  monogram?: string
  /** Text repeated on the strap. */
  strapText?: string
  /** Logo, strap mark and chrome colours. */
  look?: BadgeLook
}

// ─── Textures drawn on a 2D canvas ──────────────────────────────────────────

function useCardTexture(name: string, role: string, photo: string | undefined, look: BadgeLook) {
  const img = useImage(photo)
  const logo = useImage(look.logo)
  const stops = look.stops
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = CARD_W
    c.height = CARD_H
    drawCardFace(c.getContext('2d')!, { name, role }, img, logo, stops)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 16
    return tex
  }, [name, role, img, logo, stops])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function useStrapTexture(text: string, monogram: string, look: BadgeLook) {
  const mark = useImage(look.mark)
  const stops = look.stops
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 64
    const ctx = c.getContext('2d')!
    const mid = c.height / 2

    // iridescent chrome strap with darker woven edges
    ctx.fillStyle = chrome(ctx, 0, 0, c.width / 2, 0, stops)
    ctx.fillRect(0, 0, c.width / 2, c.height)
    ctx.fillStyle = chrome(ctx, c.width / 2, 0, c.width, 0, stops)
    ctx.fillRect(c.width / 2, 0, c.width / 2, c.height)
    ctx.fillStyle = '#00000040'
    ctx.fillRect(0, 0, c.width, 5)
    ctx.fillRect(0, c.height - 5, c.width, 5)

    // logo mark ("a" in a dark disc), then the name
    const drawLogo = (x: number) => {
      drawMark(ctx, mark, x + 22, mid, 24, monogram)
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#18181b'
      ctx.font = '800 26px system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(text.toUpperCase(), x + 54, mid + 1)
    }
    drawLogo(24)
    drawLogo(c.width / 2 + 24)

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.anisotropy = 16
    return tex
  }, [text, monogram, mark, stops])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

// ─── Physics band + card ────────────────────────────────────────────────────

const segmentProps: RigidBodyProps = {
  type: 'dynamic',
  canSleep: true,
  colliders: false,
  angularDamping: 4,
  linearDamping: 4,
}

function Band({
  name,
  role,
  photo,
  monogram,
  strapText,
  maxSpeed = 50,
  minSpeed = 10,
  look,
}: Required<Omit<LanyardProps, 'photo'>> & { photo?: string; maxSpeed?: number; minSpeed?: number }) {
  const band = useRef<THREE.Mesh<MeshLineGeometry, MeshLineMaterial>>(null!)
  const fixed = useRef<RapierRigidBody>(null!)
  const j1 = useRef<LerpedBody>(null!)
  const j2 = useRef<LerpedBody>(null!)
  const j3 = useRef<RapierRigidBody>(null!)
  const card = useRef<RapierRigidBody>(null!)

  const vec = useMemo(() => new THREE.Vector3(), [])
  const ang = useMemo(() => new THREE.Vector3(), [])
  const rot = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const trim = useMemo(() => new THREE.Vector3(), [])

  const { size } = useThree()
  const cardTexture = useCardTexture(name, role, photo, look)
  const strapTexture = useStrapTexture(strapText, monogram, look)

  const [curve] = useState(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ])
    c.curveType = 'chordal'
    return c
  })
  const [dragged, drag] = useState<THREE.Vector3 | false>(false)
  const [hovered, hover] = useState(false)

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 1])
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 1])
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 1])
  useSphericalJoint(j3, card, [[0, 0, 0], [0, 1.45, 0]])

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = dragged ? 'grabbing' : 'grab'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered, dragged])

  useFrame((state, delta) => {
    if (dragged) {
      vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera)
      dir.copy(vec).sub(state.camera.position).normalize()
      vec.add(dir.multiplyScalar(state.camera.position.length()))
      ;[card, j1, j2, j3, fixed].forEach(ref => ref.current?.wakeUp())
      card.current?.setNextKinematicTranslation({
        x: vec.x - dragged.x,
        y: vec.y - dragged.y,
        z: vec.z - dragged.z,
      })
    }

    if (!fixed.current || !j1.current || !j2.current || !j3.current || !card.current) return

    // Smooth the two middle joints to remove jitter at high speed.
    ;[j1, j2].forEach(ref => {
      const body = ref.current
      const t = body.translation()
      if (!body.lerped) body.lerped = new THREE.Vector3(t.x, t.y, t.z)
      const dist = Math.max(0.1, Math.min(1, body.lerped.distanceTo(t)))
      // Clamp to 1: after a long frame (page busy, tab in the background) the
      // factor can exceed 1, which overshoots and sends the strap flying off.
      const alpha = Math.min(1, delta * (minSpeed + dist * (maxSpeed - minSpeed)))
      body.lerped.lerp(t, alpha)
    })

    const p3 = j3.current.translation()
    const p0 = fixed.current.translation()
    // End the strap at the top of the clip ring rather than its centre, so the
    // ribbon does not fold over the ring.
    curve.points[0].set(p3.x, p3.y, p3.z)
    trim.copy(j2.current.lerped!).sub(curve.points[0])
    if (trim.lengthSq() > 1e-6) curve.points[0].addScaledVector(trim.normalize(), 0.08)
    curve.points[1].copy(j2.current.lerped!)
    curve.points[2].copy(j1.current.lerped!)
    curve.points[3].set(p0.x, p0.y, p0.z)
    // Evenly spaced points: no bunched-up tiny segments at the ends, which made
    // the ribbon pinch and look twisted.
    const points = curve.getSpacedPoints(40)
    // Skip a frame rather than hand the strap invalid points (a NaN here
    // breaks its bounds and the strap stops drawing).
    if (points.every(p => Number.isFinite(p.x + p.y + p.z))) {
      band.current.geometry.setPoints(points)
    }

    // Ease the card back to facing the camera.
    const av = card.current.angvel()
    const r = card.current.rotation()
    ang.set(av.x, av.y, av.z)
    rot.set(r.x, r.y, r.z)
    card.current.setAngvel({ x: ang.x, y: ang.y - rot.y * 0.25, z: ang.z }, true)
  })

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    ;(e.target as Element).setPointerCapture(e.pointerId)
    const t = card.current.translation()
    drag(new THREE.Vector3().copy(e.point).sub(vec.set(t.x, t.y, t.z)))
  }
  const onPointerUp = (e: ThreeEvent<PointerEvent>) => {
    ;(e.target as Element).releasePointerCapture(e.pointerId)
    drag(false)
  }

  return (
    <>
      {/* Anchor above the view; segments start horizontal so the badge drops in on load. */}
      <group position={[0, 4, 0]}>
        <RigidBody ref={fixed} {...segmentProps} type="fixed" />
        <RigidBody position={[0.5, 0, 0]} ref={j1} {...segmentProps}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1, 0, 0]} ref={j2} {...segmentProps}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.5, 0, 0]} ref={j3} {...segmentProps}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[2, 0, 0]}
          ref={card}
          {...segmentProps}
          type={dragged ? 'kinematicPosition' : 'dynamic'}>
          <CuboidCollider args={[0.8, 1.125, 0.01]} />
          <group
            onPointerOver={() => hover(true)}
            onPointerOut={() => hover(false)}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}>
            {/* card body */}
            <RoundedBox args={[1.6, 2.25, 0.03]} radius={0.08} smoothness={4}>
              <meshPhysicalMaterial
                color="#27272a"
                clearcoat={1}
                clearcoatRoughness={0.15}
                roughness={0.3}
                metalness={0.6}
                iridescence={1}
                iridescenceIOR={1.4}
                iridescenceThicknessMinimum={200}
                iridescenceThicknessMaximum={700}
              />
            </RoundedBox>
            {/* printed front & back */}
            <mesh position={[0, 0, 0.016]}>
              <planeGeometry args={[1.5, 2.15]} />
              <meshPhysicalMaterial map={cardTexture} clearcoat={1} clearcoatRoughness={0.15} roughness={0.5} iridescence={0.35} iridescenceIOR={1.3} iridescenceThicknessMinimum={250} iridescenceThicknessMaximum={650} />
            </mesh>
            <mesh position={[0, 0, -0.016]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[1.5, 2.15]} />
              <meshPhysicalMaterial map={cardTexture} clearcoat={1} clearcoatRoughness={0.15} roughness={0.5} iridescence={0.35} iridescenceIOR={1.3} iridescenceThicknessMinimum={250} iridescenceThicknessMaximum={650} />
            </mesh>
            {/* metal clip */}
            <mesh position={[0, 1.24, 0]}>
              <boxGeometry args={[0.32, 0.22, 0.06]} />
              <meshStandardMaterial color="#d4d4d8" metalness={1} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.09, 0.025, 12, 32]} />
              <meshStandardMaterial color="#d4d4d8" metalness={1} roughness={0.25} />
            </mesh>
          </group>
        </RigidBody>
      </group>

      {/* strap */}
      {/* The strap moves every frame, so its bounds go stale: never cull it. */}
      {/* Drawn first and never writes depth, so the clip and ring always sit on
          top of the strap end instead of swapping order from frame to frame. */}
      <mesh ref={band} frustumCulled={false} renderOrder={-1}>
        <meshLineGeometry />
        <strapLineMaterial
          args={[{ resolution: new THREE.Vector2(size.width, size.height) }]}
          color="white"
          depthTest={false}
          depthWrite={false}
          resolution={new THREE.Vector2(size.width, size.height)}
          useMap={1}
          map={strapTexture}
          repeat={new THREE.Vector2(-1.2, 1)}
          lineWidth={1}
        />
      </mesh>
    </>
  )
}

// ─── Canvas wrapper ─────────────────────────────────────────────────────────

export default function Lanyard({
  name,
  role,
  photo,
  monogram = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2),
  strapText = name,
  look = OWNER_LOOK,
}: LanyardProps) {
  return (
    <Canvas
      className="lanyard-canvas"
      camera={{ position: [0, 0, 10.5], fov: 25 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}>
      <ambientLight intensity={Math.PI} />
      <Physics interpolate gravity={[0, -40, 0]} timeStep={1 / 60}>
        <Band
          name={name}
          role={role}
          photo={photo}
          monogram={monogram}
          strapText={strapText}
          look={look}
        />
      </Physics>
      {/* Procedural studio lighting for reflections; no HDR file download. */}
      <Environment resolution={256}>
        <Lightformer intensity={2} color="white" position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={10} color="white" position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
    </Canvas>
  )
}
