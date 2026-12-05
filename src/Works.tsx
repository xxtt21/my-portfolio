/**
 * Portfolio gallery: works grouped by category, filterable with tabs.
 * Click a card to open its images full screen in a Lightbox.
 * Images live in public/works/<file>.webp with a <file>-thumb.webp beside it.
 */
import { useState } from 'react'
import { VStack, HStack } from '@astryxdesign/core/Layout'
import { Text, Heading } from '@astryxdesign/core/Text'
import { Grid } from '@astryxdesign/core/Grid'
import { Token } from '@astryxdesign/core/Token'
import { TabList, Tab } from '@astryxdesign/core/TabList'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { AspectRatio } from '@astryxdesign/core/AspectRatio'
import { Lightbox } from '@astryxdesign/core/Lightbox'

type Category = 'branding' | 'posters' | 'apparel' | '3d'

type Work = {
  title: string
  description: string
  category: Category
  tags: string[]
  /** File names in public/works, without extension. The first is the card image. */
  images: { file: string; alt: string }[]
  /** 'contain' shows the whole image (logos, 3D props); 'cover' fills the card. */
  fit?: 'cover' | 'contain'
}

const CATEGORIES: { id: 'all' | Category; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'branding', label: 'Branding' },
  { id: 'posters', label: 'Posters & Ads' },
  { id: 'apparel', label: 'Apparel & Graphics' },
  { id: '3d', label: '3D Models' },
]

const WORKS: Work[] = [
  // Branding
  {
    title: 'Tiang Wan — Logo',
    description:
      'Logo for a rice shop that also runs as a café. A spoon and a straw sit inside the letters to show both.',
    category: 'branding',
    tags: ['Logo'],
    images: [{ file: 'tiang-wan-logo', alt: 'Tiang Wan logo in brown dripping letters with a spoon and straw' }],
    fit: 'contain',
  },
  {
    title: 'Tiang Wan — Brand board',
    description:
      'Brand guide with the font, colours and concept, plus mockups on a poster, a cup and a staff T-shirt.',
    category: 'branding',
    tags: ['Brand identity', 'Mockup'],
    images: [{ file: 'tiang-wan-brand-board', alt: 'Tiang Wan brand board with colours, font and mockups' }],
  },
  // Posters & ads
  {
    title: 'Tiang Wan — Coffee promotion',
    description: 'Social media post for a rice-and-coffee deal, with a 3D cup and floating coffee beans.',
    category: 'posters',
    tags: ['Social post'],
    images: [{ file: 'tiang-wan-promo', alt: 'Tiang Wan promotion: order rice and get coffee for 20 baht' }],
  },
  {
    title: 'Bear Milk — Cocoa milkshake',
    description: 'Poster for a cocoa milkshake, mixing a product photo with bold hand-drawn type and doodles.',
    category: 'posters',
    tags: ['Poster'],
    images: [{ file: 'bear-milk', alt: 'Bear Milk cocoa milkshake poster in blue and brown' }],
  },
  {
    title: 'Portable fan — Sale banner',
    description: 'Sale banner for portable fans, with a bright room scene, flying leaves and price tags.',
    category: 'posters',
    tags: ['Banner'],
    images: [{ file: 'fan-sale', alt: 'Portable fan sale banner with 50% off tags' }],
  },
  // Apparel & graphics
  {
    title: 'Council Authority',
    description: 'Streetwear graphic: Lady Justice in gold over white graffiti lettering on black.',
    category: 'apparel',
    tags: ['T-shirt graphic'],
    images: [{ file: 'council-authority', alt: 'Gold Lady Justice statue over white graffiti text' }],
  },
  {
    title: 'Twenty Nine — Wordmark',
    description: 'Graffiti-style wordmark with drips, spray texture and hand-drawn tags.',
    category: 'apparel',
    tags: ['Wordmark'],
    images: [{ file: 'twenty-nine-logo', alt: 'Twenty Nine graffiti wordmark in white on black' }],
  },
  {
    title: 'Twenty Nine — Hoodie',
    description: 'Hoodie with a small 29 on the chest, a large emblem on the back and text down the sleeve.',
    category: 'apparel',
    tags: ['Apparel'],
    images: [
      { file: 'twenty-nine-hoodie-back', alt: 'Black Twenty Nine hoodie, back view with emblem' },
      { file: 'twenty-nine-hoodie-front', alt: 'Black Twenty Nine hoodie, front view' },
    ],
  },
  {
    title: 'Zeta — Polo shirt',
    description: 'Cream polo with a black collar, a small chest logo, sleeve text and a large emblem on the back.',
    category: 'apparel',
    tags: ['Apparel'],
    images: [
      { file: 'zeta-polo-back', alt: 'Zeta polo shirt, back view with large emblem' },
      { file: 'zeta-polo-front', alt: 'Zeta polo shirt, front view' },
    ],
  },
  // 3D
  {
    title: 'Camera',
    description: 'Low-poly camera prop with a glass lens.',
    category: '3d',
    tags: ['Blender'],
    images: [{ file: 'blender-camera', alt: 'Low-poly camera model in Blender' }],
    fit: 'contain',
  },
  {
    title: 'Rosary',
    description: 'Wooden prayer beads with a coloured tassel.',
    category: '3d',
    tags: ['Blender'],
    images: [{ file: 'blender-rosary', alt: 'Wooden rosary bead model in Blender' }],
    fit: 'contain',
  },
  {
    title: 'Flashlight',
    description: 'Low-poly flashlight with a glowing lens.',
    category: '3d',
    tags: ['Blender'],
    images: [{ file: 'blender-flashlight', alt: 'Low-poly flashlight model in Blender' }],
    fit: 'contain',
  },
  {
    title: 'Baseball bat',
    description: 'Wooden bat with a wrapped grip.',
    category: '3d',
    tags: ['Blender'],
    images: [{ file: 'blender-baseball-bat', alt: 'Baseball bat model in Blender' }],
    fit: 'contain',
  },
]

const full = (file: string) => `/works/${file}.webp`
const thumb = (file: string) => `/works/${file}-thumb.webp`

export function Works() {
  const [category, setCategory] = useState<string>('all')
  const [open, setOpen] = useState<Work | null>(null)
  const [index, setIndex] = useState(0)

  const visible = category === 'all' ? WORKS : WORKS.filter(w => w.category === category)

  return (
    <VStack gap={6}>
      <TabList value={category} onChange={setCategory} hasDivider overflow="auto">
        {CATEGORIES.map(c => (
          <Tab key={c.id} value={c.id} label={c.label} />
        ))}
      </TabList>

      <Grid columns={{ minWidth: 240, max: 3, repeat: 'fill' }} gap={4}>
        {visible.map(work => (
          <ClickableCard
            key={work.title}
            label={`Open ${work.title}`}
            padding={0}
            onClick={() => {
              setIndex(0)
              setOpen(work)
            }}>
            <VStack gap={0}>
              <AspectRatio ratio={4 / 5} fit={work.fit ?? 'cover'}>
                <img src={thumb(work.images[0].file)} alt={work.images[0].alt} loading="lazy" />
              </AspectRatio>
              <VStack gap={2} padding={4}>
                <Heading level={3}>{work.title}</Heading>
                <Text type="supporting" color="secondary">
                  {work.description}
                </Text>
                <HStack gap={2} wrap="wrap" vAlign="center">
                  {work.tags.map(t => (
                    <Token key={t} label={t} size="sm" color="chrome" />
                  ))}
                  {work.images.length > 1 && (
                    <Text type="supporting" color="secondary">
                      {work.images.length} images
                    </Text>
                  )}
                </HStack>
              </VStack>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>

      <Lightbox
        isOpen={open !== null}
        onOpenChange={isOpen => !isOpen && setOpen(null)}
        media={(open?.images ?? []).map(img => ({
          src: full(img.file),
          alt: img.alt,
          caption: open?.title,
        }))}
        index={index}
        onIndexChange={setIndex}
        hasZoom
      />
    </VStack>
  )
}
