/**
 * Chooses how to show the badge in the Hero:
 * - desktop + motion allowed → interactive 3D lanyard, loaded lazily once the browser is idle
 *   (the still image shows until then, so there is no empty gap)
 * - phones, or prefers-reduced-motion → still image only; the 3D bundle is never downloaded
 */
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { StaticBadge } from './StaticBadge'

const Lanyard = lazy(() => import('./Lanyard'))

const MOBILE_QUERY = '(max-width: 767px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    onChange => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Becomes true once the browser has finished the more important work of the first load. */
function useBrowserIdle(isEnabled: boolean) {
  const [isIdle, setIdle] = useState(false)
  useEffect(() => {
    if (!isEnabled || isIdle) return
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout: 2000 })
      return () => window.cancelIdleCallback(id)
    }
    const t = setTimeout(() => setIdle(true), 800)
    return () => clearTimeout(t)
  }, [isEnabled, isIdle])
  return isIdle
}

type Props = {
  name: string
  role: string
  photo?: string
  accent?: string
}

export function HeroBadge({ name, role, photo, accent = '#dc2626' }: Props) {
  const isMobile = useMediaQuery(MOBILE_QUERY)
  const prefersReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const canUse3D = !isMobile && !prefersReducedMotion
  const isIdle = useBrowserIdle(canUse3D)

  const monogram = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)

  const height = isMobile ? 380 : 520

  const still = (
    <StaticBadge
      name={name}
      role={role}
      accent={accent}
      photo={photo}
      monogram={monogram}
      height={height}
    />
  )

  return (
    <Card variant="transparent" padding={0} height={height}>
      {canUse3D && isIdle ? (
        <Suspense fallback={still}>
          <Lanyard name={name} role={role} photo={photo} monogram={monogram} accent={accent} />
        </Suspense>
      ) : (
        still
      )}
    </Card>
  )
}
