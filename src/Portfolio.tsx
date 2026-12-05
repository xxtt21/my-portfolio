import { useState } from 'react'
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
import {
  ArrowDownTrayIcon,
  CodeBracketIcon,
  EnvelopeIcon,
  MapPinIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline'

// ─── Your details: edit these ───────────────────────────────────────────────

const PROFILE = {
  name: 'Rattaphum Manoch',
  handle: 'xxtt',
  tagline:
    'Multimedia and motion designer. I create graphics, animation and video that make ideas easy to see and remember, and I am now taking my work into 3D.',
  location: 'Bangkok, Thailand',
  email: 'rtpmn21@gmail.com',
  cvUrl: '/cv.pdf',
  // GitHub and LinkedIn: add these back once the profiles are ready.
}

const ABOUT = [
  "I'm studying Computer Animation and Multimedia at Phranakhon Rajabhat University, working across graphic design, motion graphics and video.",
  "I design in Photoshop and Illustrator, animate in After Effects and edit in Premiere Pro. Right now I'm learning 3D with Cinema 4D and Blender.",
]

const SKILLS: { group: string; items: string[] }[] = [
  { group: 'Design', items: ['Photoshop', 'Illustrator'] },
  { group: 'Motion & Video', items: ['After Effects', 'Premiere Pro'] },
  { group: '3D (Beginner)', items: ['Maxon Cinema 4D', 'Blender'] },
]

const PROJECTS: {
  title: string
  description: string
  tech: string[]
  demoUrl?: string
  codeUrl?: string
}[] = [
  {
    title: 'Project One',
    description: 'A short description of what this project does and the problem it solves.',
    tech: ['React', 'TypeScript'],
    demoUrl: '#',
    codeUrl: '#',
  },
  {
    title: 'Project Two',
    description: 'Describe your role, the main features, and anything you are proud of.',
    tech: ['Node.js', 'PostgreSQL'],
    demoUrl: '#',
    codeUrl: '#',
  },
  {
    title: 'Project Three',
    description: 'Mention a measurable result if you have one, like speed or users.',
    tech: ['Vite', 'Astryx'],
    codeUrl: '#',
  },
]

/**
 * Web3Forms delivers contact-form messages to PROFILE.email.
 * This access key is meant to be public (it can only send to that inbox).
 */
const WEB3FORMS_ACCESS_KEY = 'fa63c06c-f0a7-42a2-b90b-03e007591b9a'

const NAV = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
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

function Hero() {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6}>
      <Grid columns={{ minWidth: 360, max: 2, repeat: 'fit' }} gap={8} align="center">
        {/* Left: intro + actions */}
        <VStack gap={6}>
          <VStack gap={3}>
            <Text type="supporting" color="chrome" weight="semibold">
              {PROFILE.handle}
            </Text>
            <Heading level={1} type="display-1">
              {PROFILE.name}
            </Heading>
            <Text type="large" color="secondary">
              {PROFILE.tagline}
            </Text>
          </VStack>

          <HStack gap={3} wrap="wrap">
            <Button
              label="Download CV"
              variant="chrome"
              size="lg"
              icon={<Icon icon={ArrowDownTrayIcon} />}
              href={PROFILE.cvUrl}
              target="_blank"
            />
          </HStack>

          <HStack gap={2} vAlign="center">
            <Icon icon={MapPinIcon} color="secondary" size="sm" />
            <Text type="supporting" color="secondary">
              {PROFILE.location}
            </Text>
          </HStack>
        </VStack>

        {/* Right: badge (3D on desktop, still image on phones / reduced motion) */}
        <HeroBadge name="RATTAPHUM MANOCH" role="ART" photo="/me.jpg" />
      </Grid>
    </Section>
  )
}

function About() {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <VStack gap={4}>
        <SectionTitle id="about" eyebrow="ABOUT ME" title="A little about me" />
        {ABOUT.map(p => (
          <Text key={p} as="p" color="secondary">
            {p}
          </Text>
        ))}
      </VStack>
    </Section>
  )
}

function Skills() {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <VStack gap={6}>
        <SectionTitle id="skills" eyebrow="SKILLS" title="What I work with" />
        <Grid columns={{ minWidth: 260, max: 3, repeat: 'fit' }} gap={6}>
          {SKILLS.map(group => (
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

function Projects() {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <VStack gap={6}>
        <SectionTitle id="projects" eyebrow="PROJECTS" title="Selected work" />
        <Grid columns={{ minWidth: 280, max: 3, repeat: 'fill' }} gap={4}>
          {PROJECTS.map(project => (
            <Card key={project.title} elevation="low" padding={5}>
              <VStack gap={4} height="100%">
                <VStack gap={2}>
                  <Heading level={3}>{project.title}</Heading>
                  <Text color="secondary">{project.description}</Text>
                </VStack>
                <HStack gap={2} wrap="wrap">
                  {project.tech.map(t => (
                    <Token key={t} label={t} size="sm" color="chrome" />
                  ))}
                </HStack>
                <HStack gap={2}>
                  {project.demoUrl && (
                    <Button label="Live demo" variant="primary" size="sm" href={project.demoUrl} />
                  )}
                  {project.codeUrl && (
                    <Button
                      label="Code"
                      size="sm"
                      icon={<Icon icon={CodeBracketIcon} />}
                      href={project.codeUrl}
                    />
                  )}
                </HStack>
              </VStack>
            </Card>
          ))}
        </Grid>
      </VStack>
    </Section>
  )
}

function Contact() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const canSend = name.trim() !== '' && isEmailValid && message.trim() !== ''

  const send = async () => {
    if (!canSend || status === 'sending') return
    setStatus('sending')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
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
            <Link href={`mailto:${PROFILE.email}`}>{PROFILE.email}</Link>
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
                description={`Please try again, or email me at ${PROFILE.email}.`}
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
              label="Send message"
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

function Footer() {
  return (
    <Section variant="transparent" paddingBlock={6} paddingInline={6} dividers={['top']}>
      <HStack gap={4} vAlign="center" justify="between" wrap="wrap">
        <HStack gap={2} vAlign="center">
          <img src="/logo-mark.webp" alt="" height={28} width={28} />
          <Text type="supporting" color="secondary">
            © {new Date().getFullYear()} {PROFILE.name}. Built with Astryx.
          </Text>
        </HStack>
        <HStack gap={4}>
          <Link href={`mailto:${PROFILE.email}`} type="supporting" color="secondary">
            Email
          </Link>
        </HStack>
      </HStack>
    </Section>
  )
}

// ─── Page ───────────────────────────────────────────────────────────────────

export function Portfolio({ mode, onToggleMode }: { mode: 'light' | 'dark'; onToggleMode: () => void }) {
  const isDark = mode === 'dark'
  return (
    <Section variant="transparent" padding={0} height="100%">
    <Layout
      height="fill"
      contentWidth={1200}
      header={
        <LayoutHeader hasDivider>
          <TopNav
            heading={
              <Link href="#top" aria-label="RTPMN — back to top">
                <img src="/logo.webp" alt="RTPMN" height={36} width={125} />
              </Link>
            }
            endContent={
              <HStack gap={1} vAlign="center">
                {NAV.map(item => (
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
            <Hero />
            <About />
            <Skills />
            <Projects />
            <Contact />
            <Footer />
          </VStack>
        </LayoutContent>
      }
    />
    </Section>
  )
}
