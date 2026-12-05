import { useState } from 'react'
import { VStack, HStack, Layout, LayoutHeader, LayoutContent } from '@astryxdesign/core/Layout'
import { Text, Heading } from '@astryxdesign/core/Text'
import { Button } from '@astryxdesign/core/Button'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { Grid } from '@astryxdesign/core/Grid'
import { Card } from '@astryxdesign/core/Card'
import { Section } from '@astryxdesign/core/Section'
import { Divider } from '@astryxdesign/core/Divider'
import { Token } from '@astryxdesign/core/Token'
import { Link } from '@astryxdesign/core/Link'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav'
import { HeroBadge } from './HeroBadge'
import {
  ArrowDownTrayIcon,
  CodeBracketIcon,
  BriefcaseIcon,
  EnvelopeIcon,
  MapPinIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline'

// ─── Your details: edit these ───────────────────────────────────────────────

const PROFILE = {
  name: 'Your Name',
  role: 'Frontend Developer',
  tagline:
    'I build fast, accessible web apps with React and TypeScript, and I care about the small details that make products feel good to use.',
  location: 'Bangkok, Thailand',
  email: 'you@example.com',
  cvUrl: '/cv.pdf',
  githubUrl: 'https://github.com/your-username',
  linkedinUrl: 'https://www.linkedin.com/in/your-username',
}

const ABOUT = [
  'Write a short introduction here: who you are, what you do, and what kind of work you enjoy most.',
  'Add a second paragraph about your background, education, or what you are learning right now.',
]

const STATS = [
  { value: '3+', label: 'Years experience' },
  { value: '20+', label: 'Projects shipped' },
  { value: '10+', label: 'Happy clients' },
]

const SKILLS: { group: string; items: string[] }[] = [
  { group: 'Frontend', items: ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Vite'] },
  { group: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'PostgreSQL'] },
  { group: 'Tools', items: ['Git', 'GitHub Actions', 'Figma', 'Docker'] },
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
      <Text type="supporting" color="accent" weight="semibold" id={id}>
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
            <Text type="supporting" color="secondary" weight="semibold">
              {PROFILE.role.toUpperCase()}
            </Text>
            <Heading level={1} type="display-1">
              Hi, I'm {PROFILE.name}
            </Heading>
            <Text type="large" color="secondary">
              {PROFILE.tagline}
            </Text>
          </VStack>

          <HStack gap={3} wrap="wrap">
            <Button
              label="Download CV"
              variant="primary"
              size="lg"
              icon={<Icon icon={ArrowDownTrayIcon} />}
              href={PROFILE.cvUrl}
              target="_blank"
            />
            <Button
              label="GitHub"
              size="lg"
              icon={<Icon icon={CodeBracketIcon} />}
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
            />
            <Button
              label="LinkedIn"
              size="lg"
              icon={<Icon icon={BriefcaseIcon} />}
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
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
        <HeroBadge name="RATTAPHUM MANOCH" role="FREELANCE" photo="/me.jpg" accent="#dc2626" />
      </Grid>
    </Section>
  )
}

function About() {
  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <Grid columns={{ minWidth: 320, max: 2, repeat: 'fit' }} gap={8}>
        <VStack gap={4}>
          <SectionTitle id="about" eyebrow="ABOUT ME" title="A little about me" />
          {ABOUT.map(p => (
            <Text key={p} as="p" color="secondary">
              {p}
            </Text>
          ))}
        </VStack>
        <VStack gap={4} vAlign="end">
          <Divider />
          <HStack gap={8} wrap="wrap">
            {STATS.map(s => (
              <VStack key={s.label} gap={0}>
                <Text type="display-3" weight="bold">
                  {s.value}
                </Text>
                <Text type="supporting" color="secondary">
                  {s.label}
                </Text>
              </VStack>
            ))}
          </HStack>
        </VStack>
      </Grid>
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
                    <Token key={t} label={t} size="sm" color="blue" />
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

  const send = () => {
    const subject = encodeURIComponent(`Hello from ${name || 'your portfolio'}`)
    const body = encodeURIComponent(`${message}\n\n${name}\n${email}`)
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`
  }

  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6} dividers={['top']}>
      <Grid columns={{ minWidth: 320, max: 2, repeat: 'fit' }} gap={8}>
        <VStack gap={4}>
          <SectionTitle id="contact" eyebrow="CONTACT" title="Let's work together" />
          <Text color="secondary">
            Have a project in mind or just want to say hi? Send me a message and I'll get back to
            you soon.
          </Text>
          <HStack gap={2} vAlign="center">
            <Icon icon={EnvelopeIcon} color="secondary" size="sm" />
            <Link href={`mailto:${PROFILE.email}`}>{PROFILE.email}</Link>
          </HStack>
        </VStack>
        <Card padding={5}>
          <VStack gap={4}>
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
              isDisabled={!message.trim()}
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
          <Link href={PROFILE.githubUrl} isExternalLink type="supporting" color="secondary">
            GitHub
          </Link>
          <Link href={PROFILE.linkedinUrl} isExternalLink type="supporting" color="secondary">
            LinkedIn
          </Link>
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
