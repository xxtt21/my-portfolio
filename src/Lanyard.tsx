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
import { CARD_H, CARD_W, drawCardFace, useImage } from './badgeArt'

extend({ MeshLineGeometry, MeshLineMaterial })

declare module '@react-three/fiber' {
  interface ThreeElements {
    meshLineGeometry: ThreeElement<typeof MeshLineGeometry>
    meshLineMaterial: ThreeElement<typeof MeshLineMaterial>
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
  /** Main color of the card and strap. */
  accent?: string
}

// ─── Textures drawn on a 2D canvas ──────────────────────────────────────────

function useCardTexture(name: string, role: string, accent: string, photo?: string) {
  const img = useImage(photo)
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = CARD_W
    c.height = CARD_H
    drawCardFace(c.getContext('2d')!, { name, role, accent }, img)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 16
    return tex
  }, [name, role, accent, img])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function useStrapTexture(text: string, monogram: string, accent: string) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 64
    const ctx = c.getContext('2d')!
    const mid = c.height / 2

    // red strap with darker woven edges
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = '#00000040'
    ctx.fillRect(0, 0, c.width, 5)
    ctx.fillRect(0, c.height - 5, c.width, 5)

    // logo mark: white circle with initials, then the name
    const drawLogo = (x: number) => {
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(x + 22, mid, 20, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = accent
      ctx.font = '900 20px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(monogram.toUpperCase(), x + 22, mid + 1)
      ctx.fillStyle = '#ffffff'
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
  }, [text, monogram, accent])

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
  accent,
  maxSpeed = 50,
  minSpeed = 10,
}: Required<LanyardProps> & { maxSpeed?: number; minSpeed?: number }) {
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

  const { size } = useThree()
  const cardTexture = useCardTexture(name, role, accent, photo)
  const strapTexture = useStrapTexture(strapText, monogram, accent)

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
      body.lerped.lerp(t, delta * (minSpeed + dist * (maxSpeed - minSpeed)))
    })

    const p3 = j3.current.translation()
    const p0 = fixed.current.translation()
    curve.points[0].set(p3.x, p3.y, p3.z)
    curve.points[1].copy(j2.current.lerped!)
    curve.points[2].copy(j1.current.lerped!)
    curve.points[3].set(p0.x, p0.y, p0.z)
    band.current.geometry.setPoints(curve.getPoints(32))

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
                color="#18181b"
                clearcoat={1}
                clearcoatRoughness={0.15}
                roughness={0.4}
                metalness={0.3}
              />
            </RoundedBox>
            {/* printed front & back */}
            <mesh position={[0, 0, 0.016]}>
              <planeGeometry args={[1.5, 2.15]} />
              <meshPhysicalMaterial map={cardTexture} clearcoat={1} clearcoatRoughness={0.15} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, -0.016]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[1.5, 2.15]} />
              <meshPhysicalMaterial map={cardTexture} clearcoat={1} clearcoatRoughness={0.15} roughness={0.5} />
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
      <mesh ref={band}>
        <meshLineGeometry />
        <meshLineMaterial
          args={[{ resolution: new THREE.Vector2(size.width, size.height) }]}
          color="white"
          depthTest={false}
          resolution={new THREE.Vector2(size.width, size.height)}
          useMap={1}
          map={strapTexture}
          repeat={new THREE.Vector2(-3, 1)}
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
  photo = '/me.jpg',
  monogram = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2),
  strapText = name,
  accent = '#dc2626',
}: LanyardProps) {
  return (
    <Canvas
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
          accent={accent}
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
