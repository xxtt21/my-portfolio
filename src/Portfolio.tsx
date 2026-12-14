import { useEffect, useMemo, useState } from 'react'
import { Theme } from '@astryxdesign/core/theme'
import { VStack, HStack, Layout, LayoutHeader, LayoutContent } from '@astryxdesign/core/Layout'
import { Text, Heading } from '@astryxdesign/core/Text'
import { Button } from '@astryxdesign/core/Button'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { Grid } from '@astryxdesign/core/Grid'
import { Card } from '@astryxdesign/core/Card'
import { Section } from '@astryxdesign/core/Section'
import { Token } from '@astryxdesign/core/Token'
import { Link } from '@astryxdesign/core/Link'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav'
import { Banner } from '@astryxdesign/core/Banner'
import { HeroBadge } from './HeroBadge'
import { Works } from './Works'
import { monogramOf, type SiteData, type SiteStyle } from './siteData'
import { OWNER_LOOK, type BadgeLook } from './badgeArt'
import { accentPalette, isHexColor } from './accent'
import { accentTheme } from './themes/rtpmn/accentTheme'
import {
  ArrowDownTrayIcon,
  EnvelopeIcon,
  MapPinIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline'

const NAV = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'works', label: 'Works' },
  { id: 'contact', label: 'Contact' },
]

// ─── Sections ───────────────────────────────────────────────────────────────

function SectionTitle({ id, eyebrow, title }: { id: string; eyebrow: string; title: string }) {
  return (
    <VStack gap={1}>
      <Text type="supporting" color="chrome" weight="semibold" id={id}>
        {eyebrow}
      </Text>
      <Heading level={2}>
        {title}
      </Heading>
    </VStack>
  )
}

function Hero({ data, look }: { data: SiteData; look: BadgeLook }) {
  const { profile, badge } = data
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6}>
      <Grid columns={{ minWidth: 360, max: 2, repeat: 'fit' }} gap={8} align="center">
        {/* Left: intro + actions */}
        <VStack gap={6}>
          <VStack gap={3}>
            <Text type="supporting" color="chrome" weight="semibold">
              {profile.handle}
            </Text>
            <Heading level={1} type="display-1">
              {profile.name || 'Your Name'}
            </Heading>
            <Text type="large" color="secondary">
              {profile.tagline}
            </Text>
          </VStack>

          {profile.cvUrl && (<HStack gap={3} wrap="wrap">
            <Button
              label="Download CV"
              variant="chrome"
              size="lg"
              icon={<Icon icon={ArrowDownTrayIcon} />}
              href={profile.cvUrl}
              target="_blank"
            />
          </HStack>)}

          {profile.location && <HStack gap={2} vAlign="center">
            <Icon icon={MapPinIcon} color="secondary" size="sm" />
            <Text type="supporting" color="secondary">
              {profile.location}
            </Text>
          </HStack>}
        </VStack>

        {/* Right: badge (3D on desktop, still image on phones / reduced motion) */}
        <HeroBadge
          name={(badge.name || profile.name || 'YOUR NAME').toUpperCase()}
          role={(badge.role || 'DESIGNER').toUpperCase()}
          photo={badge.photo}
          monogram={monogramOf(badge.name || profile.name)}
          look={look}
        />
      </Grid>
    </Section>
  )
}

function About({ about }: { about: string[] }) {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <VStack gap={4}>
        <SectionTitle id="about" eyebrow="ABOUT ME" title="A little about me" />
        {about.map(p => (
          <Text key={p} as="p" color="secondary">
            {p}
          </Text>
        ))}
      </VStack>
    </Section>
  )
}

function Skills({ skills }: { skills: SiteData['skills'] }) {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <VStack gap={6}>
        <SectionTitle id="skills" eyebrow="SKILLS" title="What I work with" />
        <Grid columns={{ minWidth: 260, max: 3, repeat: 'fit' }} gap={6}>
          {skills.map(group => (
            <VStack key={group.group} gap={3}>
              <Heading level={3}>{group.group}</Heading>
              <HStack gap={2} wrap="wrap">
                {group.items.map(item => (
                  <Token key={item} label={item} />
                ))}
              </HStack>
            </VStack>
          ))}
        </Grid>
      </VStack>
    </Section>
  )
}

function Projects({ data }: { data: SiteData }) {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <VStack gap={6}>
        <SectionTitle id="works" eyebrow="WORKS" title={data.worksTitle?.trim() || 'Selected work'} />
        <Works works={data.works} categories={data.categories} />
      </VStack>
    </Section>
  )
}

function Contact({ email: ownerEmail, contactKey, isPreview }: { email: string; contactKey?: string; isPreview?: boolean }) {
  const to = ownerEmail
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const canSend = name.trim() !== '' && isEmailValid && message.trim() !== ''

  const send = async () => {
    if (!canSend || status === 'sending' || isPreview) return
    if (!contactKey) {
      // No form service for this page: open the visitor's email app with the message filled in.
      const subject = encodeURIComponent(`Portfolio message from ${name.trim()}`)
      const body = encodeURIComponent(`${message.trim()}\n\n— ${name.trim()} (${email.trim()})`)
      window.location.href = `mailto:${to}?subject=${subject}&body=${body}`
      return
    }
    setStatus('sending')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: contactKey,
          subject: `Portfolio message from ${name.trim()}`,
          from_name: 'RTPMN Portfolio',
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) throw new Error(data?.message ?? 'Send failed')
      setStatus('sent')
      setName('')
      setEmail('')
      setMessage('')
    } catch {
      setStatus('error')
    }
  }

  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <Grid columns={{ minWidth: 320, max: 2, repeat: 'fit' }} gap={8}>
        <VStack gap={4}>
          <SectionTitle id="contact" eyebrow="CONTACT" title="Let's work together" />
          <Text color="secondary">
            Have a project in mind or just want to say hi? Send me a message here and it goes
            straight to my inbox.
          </Text>
          <HStack gap={2} vAlign="center">
            <Icon icon={EnvelopeIcon} color="secondary" size="sm" />
            <Link href={`mailto:${ownerEmail}`}>{ownerEmail}</Link>
          </HStack>
        </VStack>
        <Card padding={5}>
          <VStack gap={4}>
            {status === 'sent' && (
              <Banner
                status="success"
                title="Message sent"
                description="Thanks! I'll get back to you soon."
                isDismissable
                onDismiss={() => setStatus('idle')}
              />
            )}
            {status === 'error' && (
              <Banner
                status="error"
                title="Couldn't send your message"
                description={`Please try again, or email me at ${ownerEmail}.`}
                isDismissable
                onDismiss={() => setStatus('idle')}
              />
            )}
            <TextInput label="Name" value={name} onChange={setName} autoComplete="name" />
            <TextInput
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
            />
            <TextArea label="Message" value={message} onChange={setMessage} rows={5} />
            <Button
              label={contactKey ? 'Send message' : 'Send by email'}
              variant="primary"
              onClick={send}
              isLoading={status === 'sending'}
              isDisabled={!canSend}
            />
          </VStack>
        </Card>
      </Grid>
    </Section>
  )
}

function Footer({ data, isMadeWithBuilder }: { data: SiteData; isMadeWithBuilder?: boolean }) {
  return (
    <Section variant="transparent" paddingBlock={6} paddingInline={6} dividers={['top']}>
      <HStack gap={4} vAlign="center" justify="between" wrap="wrap">
        <HStack gap={2} vAlign="center">
          {!isMadeWithBuilder && <img src="/logo-mark.webp" alt="" height={28} width={28} />}
          <Text type="supporting" color="secondary">
            © {new Date().getFullYear()} {data.profile.name || 'Your Name'}.{' '}
            {isMadeWithBuilder ? (
              <Link href="/create" type="supporting">
                Made with RTPMN Portfolio (Beta)
              </Link>
            ) : (
              'Built with Astryx.'
            )}
          </Text>
        </HStack>
        <HStack gap={4}>
          <Link href={`mailto:${data.profile.email}`} type="supporting" color="secondary">
            Email
          </Link>
        </HStack>
      </HStack>
    </Section>
  )
}

// ─── Page ───────────────────────────────────────────────────────────────────

type PortfolioProps = {
  data: SiteData
  mode: 'light' | 'dark'
  onToggleMode: () => void
  /** Shown inside the /create editor: the contact form does not send. */
  isPreview?: boolean
  /** A page made at /create: the footer links back to the builder. */
  isMadeWithBuilder?: boolean
}

/**
 * Page background chosen at /create, set on the page itself (index.html styles it):
 * the RTPMN glow by default, plain, or the owner's own picture.
 */
function usePageBackground(style: SiteStyle | undefined) {
  const kind = style?.background === 'image' && !style.backgroundImage ? 'glow' : (style?.background ?? 'glow')
  const image = style?.backgroundImage
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('bg-plain', kind === 'plain')
    root.classList.toggle('bg-image', kind === 'image')
    if (kind === 'image' && image) root.style.setProperty('--page-bg', `url("${image}")`)
    return () => {
      root.classList.remove('bg-plain', 'bg-image')
      root.style.removeProperty('--page-bg')
    }
  }, [kind, image])
}

export function Portfolio({ data, mode, onToggleMode, isPreview, isMadeWithBuilder }: PortfolioProps) {
  const accent = isHexColor(data.style?.accent) ? data.style.accent : undefined
  usePageBackground(data.style)
  // Pages made at /create carry their own logo and colour; the owner's page keeps the RTPMN badge.
  const look = useMemo<BadgeLook>(
    () =>
      isMadeWithBuilder
        ? { logo: data.logo, stops: accent ? accentPalette(accent).fill : undefined }
        : OWNER_LOOK,
    [isMadeWithBuilder, data.logo, accent],
  )
  const page = (
    <PortfolioPage data={data} mode={mode} onToggleMode={onToggleMode} isPreview={isPreview} isMadeWithBuilder={isMadeWithBuilder} look={look} />
  )
  return accent ? (
    <Theme theme={accentTheme(accent)} mode={mode}>
      {page}
    </Theme>
  ) : (
    page
  )
}

function PortfolioPage({ data, mode, onToggleMode, isPreview, isMadeWithBuilder, look }: PortfolioProps & { look: BadgeLook }) {
  const isDark = mode === 'dark'
  const about = data.about.filter(p => p.trim() !== '')
  const skills = data.skills.filter(g => g.items.length > 0)
  return (
    <Section variant="transparent" padding={0} height="100%">
    <Layout
      height="fill"
      contentWidth={1200}
      header={
        <LayoutHeader hasDivider>
          <TopNav
            heading={
              <Link href="#top" aria-label={`${data.profile.name || 'Portfolio'} — back to top`}>
                {data.logo ? (
                  // Any logo shape: fixed height, width follows, never wider than a third of the bar.
                  <img
                    src={data.logo}
                    alt={data.profile.name}
                    style={{ height: 'var(--size-element-md)', width: 'auto', maxWidth: '33vw', objectFit: 'contain' }}
                  />
                ) : (
                  <Text weight="bold">{data.profile.handle || data.profile.name || 'Portfolio'}</Text>
                )}
              </Link>
            }
            endContent={
              <HStack gap={1} vAlign="center">
                {NAV.filter(item => (item.id !== 'about' || about.length > 0) && (item.id !== 'skills' || skills.length > 0)).map(item => (
                  <TopNavItem key={item.id} label={item.label} href={`#${item.id}`} />
                ))}
                <IconButton
                  label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  tooltip={isDark ? 'Light mode' : 'Dark mode'}
                  variant="ghost"
                  icon={<Icon icon={isDark ? SunIcon : MoonIcon} />}
                  onClick={onToggleMode}
                />
              </HStack>
            }
          />
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={0} id="top">
            <Hero data={data} look={look} />
            {about.length > 0 && <About about={about} />}
            {skills.length > 0 && <Skills skills={skills} />}
            <Projects data={data} />
            <Contact email={data.profile.email} contactKey={data.contactKey} isPreview={isPreview} />
            <Footer data={data} isMadeWithBuilder={isMadeWithBuilder} />
          </VStack>
        </LayoutContent>
      }
    />
    </Section>
  )
}
