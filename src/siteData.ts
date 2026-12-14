/**
 * Everything personal on a portfolio page lives in one SiteData object.
 * DEFAULT_SITE is the owner's own page (served at /).
 * Portfolios made at /create are stored as SiteData JSON and shown at /u/<slug>.
 */

export type CategoryId = 'branding' | 'posters' | 'apparel' | '3d' | 'video' | 'other'

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  branding: 'Branding',
  posters: 'Posters & Ads',
  apparel: 'Apparel & Graphics',
  '3d': '3D Models',
  video: 'Motion & Video',
  other: 'Other',
}

export type WorkCategory = { id: string; label: string }

/** The categories a page starts with; its owner can rename, add or remove them. */
export const DEFAULT_CATEGORIES: WorkCategory[] = (Object.keys(CATEGORY_LABELS) as CategoryId[]).map(id => ({
  id,
  label: CATEGORY_LABELS[id],
}))

export const MAX_CATEGORIES = 8

/** How a page looks, beyond its content. Everything is optional; the RTPMN look is the default. */
export type SiteStyle = {
  /** Theme colour '#rrggbb' in place of the iridescent chrome. */
  accent?: string
  /** 'glow' is the animated RTPMN background. */
  background?: 'glow' | 'plain' | 'image'
  backgroundImage?: string
  /** Opening screen: none, the page's name (and logo), or the owner's own picture or video. */
  intro?: 'none' | 'name' | 'media'
  introMedia?: string
  introMediaType?: 'image' | 'video'
}

export type WorkImage = {
  /** Full-size image URL. */
  src: string
  /** Smaller image for the card; falls back to src. */
  thumb?: string
  alt: string
}

export type Work = {
  id: string
  title: string
  description: string
  /** id of one of the page's categories. */
  category: string
  tags: string[]
  images: WorkImage[]
  /** 'contain' shows the whole image (logos, 3D props); 'cover' fills the card. */
  fit?: 'cover' | 'contain'
}

export type SiteData = {
  profile: {
    name: string
    handle: string
    tagline: string
    location: string
    email: string
    cvUrl?: string
  }
  badge: {
    /** Printed on the badge in capitals. */
    name: string
    role: string
    photo?: string
  }
  about: string[]
  skills: { group: string; items: string[] }[]
  works: Work[]
  /** Category tabs over the works. Without it, DEFAULT_CATEGORIES. */
  categories?: WorkCategory[]
  /** Heading of the works section. Without it, "Selected work". */
  worksTitle?: string
  style?: SiteStyle
  /** Wordmark image in the top bar. Without one, the name is shown as text. */
  logo?: string
  /**
   * Web3Forms key for the contact form. Without one, the form opens the
   * visitor's email app with the message filled in.
   */
  contactKey?: string
}

export const MAX_WORKS = 20
export const MAX_IMAGES_PER_WORK = 4

const w = (file: string, alt: string): WorkImage => ({
  src: `/works/${file}.webp`,
  thumb: `/works/${file}-thumb.webp`,
  alt,
})

export const DEFAULT_SITE: SiteData = {
  profile: {
    name: 'Rattaphum Manoch',
    handle: 'xxtt',
    tagline:
      'Multimedia and motion designer. I create graphics, animation and video that make ideas easy to see and remember, and I am now taking my work into 3D.',
    location: 'Bangkok, Thailand',
    email: 'rtpmn21@gmail.com',
    cvUrl: '/Rattaphum-Manoch-CV.pdf',
    // GitHub and LinkedIn: add these back once the profiles are ready.
  },
  badge: { name: 'RATTAPHUM MANOCH', role: 'ART', photo: '/me.jpg' },
  about: [
    "I'm studying Computer Animation and Multimedia at Phranakhon Rajabhat University, working across graphic design, motion graphics and video.",
    "I design in Photoshop and Illustrator, animate in After Effects and edit in Premiere Pro. Right now I'm learning 3D with Cinema 4D and Blender.",
  ],
  skills: [
    { group: 'Design', items: ['Photoshop', 'Illustrator'] },
    { group: 'Motion & Video', items: ['After Effects', 'Premiere Pro'] },
    { group: '3D (Beginner)', items: ['Maxon Cinema 4D', 'Blender'] },
  ],
  logo: '/logo.webp',
  /** Public by design: it can only deliver to the owner's inbox. */
  contactKey: 'fa63c06c-f0a7-42a2-b90b-03e007591b9a',
  works: [
    {
      id: 'tiang-wan-logo',
      title: 'Tiang Wan — Logo',
      description:
        'Logo for a rice shop that also runs as a café. A spoon and a straw sit inside the letters to show both.',
      category: 'branding',
      tags: ['Logo'],
      images: [w('tiang-wan-logo', 'Tiang Wan logo in brown dripping letters with a spoon and straw')],
      fit: 'contain',
    },
    {
      id: 'tiang-wan-brand-board',
      title: 'Tiang Wan — Brand board',
      description:
        'Brand guide with the font, colours and concept, plus mockups on a poster, a cup and a staff T-shirt.',
      category: 'branding',
      tags: ['Brand identity', 'Mockup'],
      images: [w('tiang-wan-brand-board', 'Tiang Wan brand board with colours, font and mockups')],
    },
    {
      id: 'tiang-wan-promo',
      title: 'Tiang Wan — Coffee promotion',
      description: 'Social media post for a rice-and-coffee deal, with a 3D cup and floating coffee beans.',
      category: 'posters',
      tags: ['Social post'],
      images: [w('tiang-wan-promo', 'Tiang Wan promotion: order rice and get coffee for 20 baht')],
    },
    {
      id: 'bear-milk',
      title: 'Bear Milk — Cocoa milkshake',
      description: 'Poster for a cocoa milkshake, mixing a product photo with bold hand-drawn type and doodles.',
      category: 'posters',
      tags: ['Poster'],
      images: [w('bear-milk', 'Bear Milk cocoa milkshake poster in blue and brown')],
    },
    {
      id: 'fan-sale',
      title: 'Portable fan — Sale banner',
      description: 'Sale banner for portable fans, with a bright room scene, flying leaves and price tags.',
      category: 'posters',
      tags: ['Banner'],
      images: [w('fan-sale', 'Portable fan sale banner with 50% off tags')],
    },
    {
      id: 'council-authority',
      title: 'Council Authority',
      description: 'Streetwear graphic: Lady Justice in gold over white graffiti lettering on black.',
      category: 'apparel',
      tags: ['T-shirt graphic'],
      images: [w('council-authority', 'Gold Lady Justice statue over white graffiti text')],
    },
    {
      id: 'twenty-nine-logo',
      title: 'Twenty Nine — Wordmark',
      description: 'Graffiti-style wordmark with drips, spray texture and hand-drawn tags.',
      category: 'apparel',
      tags: ['Wordmark'],
      images: [w('twenty-nine-logo', 'Twenty Nine graffiti wordmark in white on black')],
    },
    {
      id: 'twenty-nine-hoodie',
      title: 'Twenty Nine — Hoodie',
      description: 'Hoodie with a small 29 on the chest, a large emblem on the back and text down the sleeve.',
      category: 'apparel',
      tags: ['Apparel'],
      images: [
        w('twenty-nine-hoodie-back', 'Black Twenty Nine hoodie, back view with emblem'),
        w('twenty-nine-hoodie-front', 'Black Twenty Nine hoodie, front view'),
      ],
    },
    {
      id: 'zeta-polo',
      title: 'Zeta — Polo shirt',
      description: 'Cream polo with a black collar, a small chest logo, sleeve text and a large emblem on the back.',
      category: 'apparel',
      tags: ['Apparel'],
      images: [
        w('zeta-polo-back', 'Zeta polo shirt, back view with large emblem'),
        w('zeta-polo-front', 'Zeta polo shirt, front view'),
      ],
    },
    {
      id: 'blender-camera',
      title: 'Camera',
      description: 'Low-poly camera prop with a glass lens.',
      category: '3d',
      tags: ['Blender'],
      images: [w('blender-camera', 'Low-poly camera model in Blender')],
      fit: 'contain',
    },
    {
      id: 'blender-rosary',
      title: 'Rosary',
      description: 'Wooden prayer beads with a coloured tassel.',
      category: '3d',
      tags: ['Blender'],
      images: [w('blender-rosary', 'Wooden rosary bead model in Blender')],
      fit: 'contain',
    },
    {
      id: 'blender-flashlight',
      title: 'Flashlight',
      description: 'Low-poly flashlight with a glowing lens.',
      category: '3d',
      tags: ['Blender'],
      images: [w('blender-flashlight', 'Low-poly flashlight model in Blender')],
      fit: 'contain',
    },
    {
      id: 'blender-baseball-bat',
      title: 'Baseball bat',
      description: 'Wooden bat with a wrapped grip.',
      category: '3d',
      tags: ['Blender'],
      images: [w('blender-baseball-bat', 'Baseball bat model in Blender')],
      fit: 'contain',
    },
  ],
}

/** A blank page for someone starting at /create. */
export function emptySite(): SiteData {
  return {
    profile: { name: '', handle: '', tagline: '', location: '', email: '' },
    badge: { name: '', role: 'DESIGNER' },
    about: [''],
    skills: [{ group: 'Tools', items: [] }],
    works: [],
    categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
    style: {},
  }
}

/** Initials for the strap logo and avatar fallbacks. */
export function monogramOf(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .map(word => word[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ME'
  )
}
