/**
 * Portfolio gallery: works grouped by category, filterable with tabs.
 * Click a card to open its images full screen in a Lightbox.
 * The works come from the page's SiteData; only categories in use get a tab.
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
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { DEFAULT_CATEGORIES, type Work, type WorkCategory } from './siteData'

const ALL = 'all'

export function Works({ works, categories = DEFAULT_CATEGORIES }: { works: Work[]; categories?: WorkCategory[] }) {
  const [category, setCategory] = useState<string>(ALL)
  const [open, setOpen] = useState<Work | null>(null)
  const [index, setIndex] = useState(0)

  const shown = works.filter(w => w.images.length > 0)
  // Only categories that have works get a tab; works in a removed category show under All.
  const used = categories.filter(c => c.label.trim() && shown.some(w => w.category === c.id))
  const tabs = [{ id: ALL, label: 'All' }, ...used]
  const active = category === ALL || used.some(c => c.id === category) ? category : ALL
  const visible = active === ALL ? shown : shown.filter(w => w.category === active)

  if (shown.length === 0) {
    return <EmptyState title="No work yet" description="Works you add will show up here." />
  }

  return (
    <VStack gap={6}>
      {used.length > 1 && (
        <TabList value={active} onChange={setCategory} hasDivider overflow="auto">
          {tabs.map(c => (
            <Tab key={c.id} value={c.id} label={c.label} />
          ))}
        </TabList>
      )}

      <Grid columns={{ minWidth: 240, max: 3, repeat: 'fill' }} gap={4}>
        {visible.map(work => (
          <ClickableCard
            key={work.id}
            label={`Open ${work.title || 'work'}`}
            padding={0}
            onClick={() => {
              setIndex(0)
              setOpen(work)
            }}>
            <VStack gap={0}>
              <AspectRatio ratio={4 / 5} fit={work.fit ?? 'cover'}>
                <img
                  src={work.images[0].thumb ?? work.images[0].src}
                  alt={work.images[0].alt}
                  loading="lazy"
                />
              </AspectRatio>
              <VStack gap={2} padding={4}>
                {work.title && <Heading level={3}>{work.title}</Heading>}
                {work.description && (
                  <Text type="supporting" color="secondary">
                    {work.description}
                  </Text>
                )}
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
          src: img.src,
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
