import {
  AnimationStyle,
  AspectRatioKey,
  LutPresetId,
  MotionGraphicVariant,
  SfxKind,
  TemplateCategory,
  TemplateDesignStyle,
  TimelineClip,
  VfxSettings,
  VideoTemplate,
} from '../types/studio';
import { DEFAULT_VFX, LUT_PRESETS } from './presets';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'YouTube & Creators',
  'Reels & Shorts',
  'Cinema & Trailers',
  'Commercial & Ads',
  'Podcast & Interviews',
  'Music & Concerts',
  'News & Sports',
  'Corporate & Pitch',
  'Travel & Drone',
  'Retro & Editorial',
];

export const TEMPLATE_DESIGN_STYLES: TemplateDesignStyle[] = [
  'Cinema Anamorphic',
  'Creator High-Retention',
  'Editorial Minimal',
  'Brutalist Kinetic',
  'Cyber Tokyo',
  'Luxury Atelier',
  'Analog 35mm',
  'Broadcast Pro',
];

interface StyleProfile {
  style: TemplateDesignStyle;
  fontFamily: string;
  uppercase: boolean;
  textColor: string;
  accentPalette: string[];
  bgColor: string;
  lut: LutPresetId;
  animation: AnimationStyle;
  vfxPatch: Partial<VfxSettings>;
}

const STYLE_PROFILES: StyleProfile[] = [
  {
    style: 'Cinema Anamorphic',
    fontFamily: "'Playfair Display', serif",
    uppercase: false,
    textColor: '#FEF9C3',
    accentPalette: ['#F59E0B', '#E2E8F0', '#F97316'],
    bgColor: '#07080B',
    lut: 'kodak-2383',
    animation: 'blur-reveal',
    vfxPatch: { letterbox: 10, grain: 24, halation: 20, vignette: 34 },
  },
  {
    style: 'Creator High-Retention',
    fontFamily: "'Anton', sans-serif",
    uppercase: true,
    textColor: '#FFFFFF',
    accentPalette: ['#F59E0B', '#FDE047', '#10B981'],
    bgColor: '#090A0D',
    lut: 'teal-orange',
    animation: 'pop-bounce',
    vfxPatch: { letterbox: 0, grain: 10, contrast: 18, saturation: 14, vignette: 20 },
  },
  {
    style: 'Editorial Minimal',
    fontFamily: "'Bricolage Grotesque', sans-serif",
    uppercase: false,
    textColor: '#F8FAFC',
    accentPalette: ['#E2E8F0', '#F59E0B', '#38BDF8'],
    bgColor: '#0B0D12',
    lut: 'neutral',
    animation: 'fade-up',
    vfxPatch: { letterbox: 4, grain: 12, contrast: 10, vignette: 22 },
  },
  {
    style: 'Brutalist Kinetic',
    fontFamily: "'Syne', sans-serif",
    uppercase: true,
    textColor: '#FFFFFF',
    accentPalette: ['#FDE047', '#F43F5E', '#F59E0B'],
    bgColor: '#08090C',
    lut: 'bleach-bypass',
    animation: 'slide-mask',
    vfxPatch: { letterbox: 0, grain: 28, contrast: 32, zoomPulse: 20 },
  },
  {
    style: 'Cyber Tokyo',
    fontFamily: "'Oswald', sans-serif",
    uppercase: true,
    textColor: '#E0F2FE',
    accentPalette: ['#38BDF8', '#A855F7', '#F43F5E'],
    bgColor: '#080C16',
    lut: 'tokyo-twilight',
    animation: 'glitch-in',
    vfxPatch: { chromaticAberration: 28, halation: 28, grain: 18, letterbox: 6 },
  },
  {
    style: 'Luxury Atelier',
    fontFamily: "'Playfair Display', serif",
    uppercase: true,
    textColor: '#FFFFFF',
    accentPalette: ['#D4AF37', '#F59E0B', '#E2E8F0'],
    bgColor: '#090807',
    lut: 'golden-hour',
    animation: 'blur-reveal',
    vfxPatch: { letterbox: 9, grain: 16, halation: 26, vignette: 30 },
  },
  {
    style: 'Analog 35mm',
    fontFamily: "'JetBrains Mono', monospace",
    uppercase: true,
    textColor: '#FEF3C7',
    accentPalette: ['#F97316', '#F59E0B', '#EF4444'],
    bgColor: '#0C0A09',
    lut: 'vhs-analog',
    animation: 'typewriter',
    vfxPatch: { grain: 44, scanlines: 42, chromaticAberration: 34, cameraShake: 14, letterbox: 0 },
  },
  {
    style: 'Broadcast Pro',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    uppercase: false,
    textColor: '#F8FAFC',
    accentPalette: ['#EF4444', '#38BDF8', '#10B981'],
    bgColor: '#0A0E16',
    lut: 'teal-orange',
    animation: 'karaoke-word',
    vfxPatch: { letterbox: 0, grain: 8, contrast: 14, vignette: 18 },
  },
];

interface CategoryBlueprint {
  category: TemplateCategory;
  defaultPlates: string[];
  aspectPattern: AspectRatioKey[];
  motionVariants: MotionGraphicVariant[];
  sfxPool: SfxKind[];
  prefixes: string[];
  concepts: {
    name: string;
    headline: string;
    subheadline: string;
    caption: string;
    summary: string;
  }[];
}

const CATEGORY_BLUEPRINTS: CategoryBlueprint[] = [
  {
    category: 'YouTube & Creators',
    defaultPlates: ['studio-creator', 'tokyo-night', 'alpine-drone', 'automotive-motion'],
    aspectPattern: ['16:9', '16:9', '16:9', '16:9', '9:16'],
    motionVariants: ['lower-third', 'callout-box', 'chapter-card', 'social-bar', 'stat-counter'],
    sfxPool: ['whoosh', 'ui-pop', 'chime', 'shutter', 'whip-pan'],
    prefixes: ['Studio', 'Creator', 'Deep Dive', 'Director', 'Masterclass'],
    concepts: [
      {
        name: 'Tech Gear Breakdown',
        headline: 'THE 35MM CINEMA RIG',
        subheadline: 'FULL STUDIO GEAR BREAKDOWN',
        caption: 'Why lens character beats raw megapixel count',
        summary: 'Clean hardware callout layout built for camera and tech reviews.',
      },
      {
        name: 'Video Essay Opener',
        headline: 'HOW COLOR SHAPES STORY',
        subheadline: 'CHAPTER 01 · VISUAL GRAMMAR',
        caption: 'Every palette guides audience emotion before dialogue begins',
        summary: 'Editorial chapter divider and thesis caption package for essay channels.',
      },
      {
        name: 'Desk Setup Tour',
        headline: 'MINIMAL CREATOR DESK',
        subheadline: 'LIGHTING · AUDIO · WORKFLOW',
        caption: 'Designing a distraction-free suite for daily editing',
        summary: 'Warm studio look with callout pointers and clean lower thirds.',
      },
      {
        name: 'Tutorial Step Deck',
        headline: 'COLOR GRADING IN 60 SECONDS',
        subheadline: 'STEP-BY-STEP WORKFLOW',
        caption: 'Balance exposure first before touching creative LUT curves',
        summary: 'Structured instructional package with step badges and karaoke captions.',
      },
      {
        name: 'Documentary Hook Cut',
        headline: 'BEHIND THE MIDNIGHT SHOOT',
        subheadline: '48 HOURS IN TOKYO',
        caption: 'We carried two prime lenses and shot entirely in natural rain',
        summary: 'High-retention intro combining viewfinder HUD and story subtitles.',
      },
      {
        name: 'Channel Trailer Slam',
        headline: 'FILMMAKING REIMAGINED',
        subheadline: 'NEW EPISODES EVERY FRIDAY',
        caption: 'Subscribe for weekly breakdowns, presets, and studio builds',
        summary: 'Fast-paced channel trailer with impact titles and subscribe bar.',
      },
      {
        name: 'Before & After Grade',
        headline: 'RAW LOG TO FILM PRINT',
        subheadline: 'KODAK 2383 COMPARISON',
        caption: 'Watch shadow density lock in with subtle halation bloom',
        summary: 'Side-by-side comparison bar and clean technical title stack.',
      },
      {
        name: 'Productivity Vlog Intro',
        headline: '5AM CREATIVE ROUTINE',
        subheadline: 'STUDIO DIARY · EPISODE 14',
        caption: 'Starting the morning timeline before the city wakes up',
        summary: 'Airy documentary pacing with location lower thirds and ambient captions.',
      },
      {
        name: 'Software Walkthrough',
        headline: 'FASTER TIMELINE EDITING',
        subheadline: '10 KEYBOARD SHORTCUTS',
        caption: 'Cut your assembly time in half with reusable style kits',
        summary: 'Crisp screen-companion title cards and metric counters.',
      },
      {
        name: 'Creator Q&A Highlight',
        headline: 'ANSWERING YOUR QUESTIONS',
        subheadline: 'COMMUNITY EDITION',
        caption: 'Drop your editing workflow questions in the comments below',
        summary: 'Audience prompt quote card paired with clean lower-third tags.',
      },
    ],
  },
  {
    category: 'Reels & Shorts',
    defaultPlates: ['tokyo-night', 'automotive-motion', 'studio-creator', 'alpine-drone'],
    aspectPattern: ['9:16', '9:16', '9:16', '4:5', '9:16'],
    motionVariants: ['progress-bar', 'social-bar', 'stat-counter', 'countdown-timer', 'kinetic-banner'],
    sfxPool: ['whip-pan', 'ui-pop', 'sub-boom', 'glitch-zap', 'shutter'],
    prefixes: ['Viral', 'Vertical', 'Fast Cut', 'Retention', 'Kinetic'],
    concepts: [
      {
        name: '3-Second Hook Reel',
        headline: 'STOP SCROLLING',
        subheadline: 'ONE EDITING TRICK',
        caption: 'This subtle sound riser triples viewer watch-through instantly',
        summary: 'Vertical 9:16 retention opener with word-synced pop captions and progress sweep.',
      },
      {
        name: 'Street Style Lookbook',
        headline: 'TOKYO NIGHT DROP',
        subheadline: 'AUTUMN CAPSULE · 2026',
        caption: 'Tailored silhouettes filmed in rain-soaked twilight',
        summary: 'Vertical fashion reel featuring scrolling marquee ribbon and bold titles.',
      },
      {
        name: '60-Second Tip Short',
        headline: 'BETTER LIGHTING FAST',
        subheadline: 'NO EXPENSIVE GEAR NEEDED',
        caption: 'Move forty-five degrees to a window for instant cinema contrast',
        summary: 'Tight vertical explainer with pop-bounce captions and bookmark reminder.',
      },
      {
        name: 'Automotive Night Edit',
        headline: 'COASTAL BLUE HOUR',
        subheadline: 'ROLLING SHOT · 60FPS',
        caption: 'Feel the turbo spool under twilight coastal mist',
        summary: 'Beat-pulsed vertical car reel with sub-bass boom and HUD telemetry.',
      },
      {
        name: 'Day In The Life',
        headline: 'FILM EDITOR IN LONDON',
        subheadline: '07:00 AM TO MIDNIGHT',
        caption: 'Espresso, color suite reviews, and final sound mix delivery',
        summary: 'Clean vertical storytelling template with timestamp badges and soft grain.',
      },
      {
        name: 'Top 3 Listicle Short',
        headline: '3 FREE VFX SECRETS',
        subheadline: 'SAVE FOR YOUR NEXT CUT',
        caption: 'Number one is subtle film halation around practical lights',
        summary: 'Structured vertical countdown card with high-contrast retention bar.',
      },
      {
        name: 'Motivational Quote Reel',
        headline: 'STAY IN THE FRAME',
        subheadline: 'DAILY CREATIVE NOTE',
        caption: 'Consistency builds visual taste faster than perfection ever will',
        summary: 'Centered vertical editorial quote layout over slow cinematic motion.',
      },
      {
        name: 'Rapid Montage Cut',
        headline: 'FIVE CITIES IN TEN SECONDS',
        subheadline: 'SHOT ON 35MM',
        caption: 'Sync every whip-pan cut to the snare transient',
        summary: 'High-energy whip-pan transition sequence with rapid beat zoom.',
      },
      {
        name: 'Creator Handle Outro',
        headline: 'FOLLOW FOR PART TWO',
        subheadline: 'FULL BREAKDOWN TOMORROW',
        caption: 'Tap follow to grab the complete free template bundle',
        summary: 'Vertical conversion outro featuring animated handle bar and audio chime.',
      },
      {
        name: 'Transformation Reveal',
        headline: 'RAW CLIP VS GRADED',
        subheadline: 'ONE-CLICK STYLE KIT',
        caption: 'Watch flat camera footage come alive with film color science',
        summary: 'Split wipe reveal tailored for short-form social comparisons.',
      },
    ],
  },
  {
    category: 'Cinema & Trailers',
    defaultPlates: ['alpine-drone', 'tokyo-night', 'automotive-motion', 'studio-creator'],
    aspectPattern: ['16:9', '16:9', '16:9', '16:9', '16:9'],
    motionVariants: ['chapter-card', 'rec-frame', 'film-frame', 'split-wipe', 'quote-card'],
    sfxPool: ['braaam', 'sub-boom', 'riser', 'reverse-swell', 'metal-slam'],
    prefixes: ['Theatrical', 'Anamorphic', 'Festival', 'Director', 'Feature'],
    concepts: [
      {
        name: 'Sci-Fi Feature Teaser',
        headline: 'BEYOND THE HORIZON',
        subheadline: 'IN THEATERS THIS WINTER',
        caption: 'Some signals were never meant to be answered',
        summary: 'Wide 2.39:1 cinema trailer package with trailer braaam and optical blur titles.',
      },
      {
        name: 'Festival Short Opener',
        headline: 'RAIN ON COBBLESTONE',
        subheadline: 'OFFICIAL SELECTION · 2026',
        caption: 'A quiet portrait of midnight workers across Tokyo',
        summary: 'A24-inspired monograph serif title with Kodak 2383 grain and letterbox.',
      },
      {
        name: 'Action Thriller Cut',
        headline: 'ZERO VISIBILITY',
        subheadline: 'ONE NIGHT · NO SECOND CHANCE',
        caption: 'Every second on the mountain highway counts',
        summary: 'High-tension riser, metallic slam, and stark condensed impact titles.',
      },
      {
        name: 'Director Showreel Slate',
        headline: 'CINEMATOGRAPHY REEL',
        subheadline: 'COMMERCIAL · NARRATIVE · DOC',
        caption: 'Selected 35mm and digital cinema frames from 2024 to 2026',
        summary: 'Minimalist festival-ready reel header with subtle viewfinder corners.',
      },
      {
        name: 'Noir Mystery Prologue',
        headline: 'THE LAST WITNESS',
        subheadline: 'CHAPTER I · SHADOWS',
        caption: 'The city remembers everything the rain tries to wash away',
        summary: 'High-contrast monochrome film grade with silver halide grain and intertitles.',
      },
      {
        name: 'Alpine Expedition Film',
        headline: 'ABOVE THE CLOUD LINE',
        subheadline: 'FILMED AT 3,400 METERS',
        caption: 'At first light the basalt peaks break through the mist',
        summary: 'Sweeping aerial film title set with golden-hour bloom and theatrical subtitles.',
      },
      {
        name: 'End Credits Sequence',
        headline: 'DIRECTED BY K. SATO',
        subheadline: 'MUSIC BY STUDIO NORTH',
        caption: 'Shot on location with natural practical lighting',
        summary: 'Refined end-slate composition with quiet serif pacing.',
      },
      {
        name: 'Suspense Act Break',
        headline: 'ACT THREE: THE DESCENT',
        subheadline: 'FORTY-EIGHT HOURS EARLIER',
        caption: 'Nothing on the radar explained what came next',
        summary: 'Stark horizontal chapter matte with low sub-bass impact.',
      },
      {
        name: 'Indie Documentary Title',
        headline: 'MAKERS OF SOUND',
        subheadline: 'A FILM ABOUT ANALOG CRAFT',
        caption: 'Inside the workshops preserving mechanical cinema lenses',
        summary: 'Warm documentary opener featuring editorial lower thirds and subtle grain.',
      },
      {
        name: 'Premiere Release Card',
        headline: 'WORLD PREMIERE',
        subheadline: 'STREAMING IN 4K DOLBY VISION',
        caption: 'Experience the director cut starting this Friday',
        summary: 'Bold release date reveal paired with reverse cymbal swell.',
      },
    ],
  },
  {
    category: 'Commercial & Ads',
    defaultPlates: ['automotive-motion', 'studio-creator', 'alpine-drone', 'tokyo-night'],
    aspectPattern: ['16:9', '9:16', '1:1', '4:5', '16:9'],
    motionVariants: ['callout-box', 'kinetic-banner', 'stat-counter', 'ring-gauge', 'marquee-ribbon'],
    sfxPool: ['whoosh', 'sub-boom', 'chime', 'whip-pan', 'metal-slam'],
    prefixes: ['Flagship', 'Commercial', 'Launch', 'Brand', 'Campaign'],
    concepts: [
      {
        name: 'Automotive Launch Spot',
        headline: 'ENGINEERED FOR NIGHT',
        subheadline: '0–100 KM/H IN 2.8 SECONDS',
        caption: 'Precision aerodynamics sculpted for coastal twilight',
        summary: 'High-polish automotive commercial with rolling telemetry and crisp callouts.',
      },
      {
        name: 'Luxury Watch Reveal',
        headline: 'CHRONOGRAPH NO. 09',
        subheadline: 'HAND-ASSEMBLED IN GENEVA',
        caption: 'Brushed titanium meets sapphire optical clarity',
        summary: 'Slow editorial luxury spot with warm gold accents and serif titles.',
      },
      {
        name: 'SaaS Product Promo',
        headline: 'SHIP TWICE AS FAST',
        subheadline: 'BUILT FOR MODERN TEAMS',
        caption: 'Automate review cycles without sacrificing design craft',
        summary: 'Clean geometric commercial with animated KPI counter and crisp UI pop.',
      },
      {
        name: 'Minimalist Coffee Film',
        headline: 'SMALL-BATCH ROAST',
        subheadline: 'SINGLE ORIGIN · KYOTO',
        caption: 'Slow extraction crafted for quiet creative mornings',
        summary: 'Warm golden-hour commercial template with tactile film grain.',
      },
      {
        name: 'Fashion Capsule Drop',
        headline: 'MONOLITH COLLECTION',
        subheadline: 'LIMITED GLOBAL RELEASE',
        caption: 'Architectural outerwear built for urban rain',
        summary: 'Editorial marquee ribbon and stark monochrome typography.',
      },
      {
        name: 'Audio Hardware Spot',
        headline: 'PURE STUDIO REFERENCE',
        subheadline: 'FLAT 20HZ–20KHZ RESPONSE',
        caption: 'Hear every transient with zero acoustic coloration',
        summary: 'Product callout pointers paired with reactive 28-band audio spectrum.',
      },
      {
        name: 'Architectural Showcase',
        headline: 'FORM FOLLOWS LIGHT',
        subheadline: 'ZURICH PAVILION · 2026',
        caption: 'Board-formed concrete meeting expansive alpine glass',
        summary: 'Refined architectural film package with hairline borders and clean captions.',
      },
      {
        name: 'E-Commerce Square Ad',
        headline: 'THE EVERYDAY CAMERA BAG',
        subheadline: 'WEATHERPROOF · MODULAR',
        caption: 'Fits two bodies, three primes, and a sixteen-inch workstation',
        summary: 'High-conversion 1:1 social product ad with feature callout tags.',
      },
      {
        name: 'Performance Metric Ad',
        headline: '98% FASTER RENDERING',
        subheadline: 'BENCHMARKED IN 4K RAW',
        caption: 'Spend more time directing and less time waiting on exports',
        summary: 'Data-driven commercial featuring radial ring gauge and comparison bars.',
      },
      {
        name: 'Seasonal Sale Banner',
        headline: 'STUDIO ARCHIVE EVENT',
        subheadline: 'FORTY-EIGHT HOURS ONLY',
        caption: 'Explore curated essentials with complimentary express shipping',
        summary: 'Clean non-spammy promotional banner with disciplined typography.',
      },
    ],
  },
  {
    category: 'Podcast & Interviews',
    defaultPlates: ['studio-creator', 'tokyo-night', 'studio-creator', 'alpine-drone'],
    aspectPattern: ['9:16', '16:9', '1:1', '9:16', '16:9'],
    motionVariants: ['audio-bars', 'lower-third', 'vu-meter', 'quote-card', 'social-bar'],
    sfxPool: ['ui-pop', 'chime', 'whoosh', 'vinyl-crackle', 'keystroke'],
    prefixes: ['Podcast', 'Interview', 'Fireside', 'Audiogram', 'Roundtable'],
    concepts: [
      {
        name: 'Karaoke Clip Reels',
        headline: 'THE CREATIVE LEAP',
        subheadline: 'EPISODE 84 · HIGHLIGHTS',
        caption: 'Most breakthroughs happen right after you simplify your process',
        summary: 'Vertical podcast clip with active word karaoke boxes and audio bars.',
      },
      {
        name: 'Founder Fireside Cut',
        headline: 'BUILDING WITH TASTE',
        subheadline: 'IN CONVERSATION WITH ELENA',
        caption: 'Design quality compounds faster than paid growth over five years',
        summary: 'Warm documentary interview layout with lower third and subtle VU meter.',
      },
      {
        name: 'Square Audiogram Pack',
        headline: 'SOUND DESIGN SECRETS',
        subheadline: 'THE FRAME RATE PODCAST',
        caption: 'Silence before an impact hits harder than louder volume',
        summary: '1:1 feed audiogram featuring reactive spectrum and clean pull-quote.',
      },
      {
        name: 'Guest Intro Lower Third',
        headline: 'SPECIAL GUEST SPOTLIGHT',
        subheadline: 'AWARD-WINNING COLORIST',
        caption: 'Breaking down how theatrical film stocks inspire digital grading',
        summary: 'Crisp studio speaker identifier with warm amber key lighting grade.',
      },
      {
        name: 'Episode Trailer Opener',
        headline: 'THIS WEEK ON THE SHOW',
        subheadline: 'FULL VIDEO OUT THURSDAY',
        caption: 'Three directors unpack their favorite edits frame by frame',
        summary: 'Dynamic podcast cold-open with chapter slate and subscribe prompt.',
      },
      {
        name: 'Voiceover Essay Strip',
        headline: 'WHY PACING MATTERS',
        subheadline: 'AUDIO NOTEBOOK · 04',
        caption: 'Hold a wide shot two seconds longer than feels comfortable',
        summary: 'Minimalist voiceover frame with broadcast loudness meter and subtitles.',
      },
      {
        name: 'Quote Highlight Card',
        headline: 'KEY INSIGHT',
        subheadline: 'MIN 24:18 · CHAPTER 03',
        caption: 'Great tools disappear so your eye stays on the story',
        summary: 'Editorial quote overlay designed for LinkedIn and X video clips.',
      },
      {
        name: 'Multi-Cam Debate Cut',
        headline: 'FILM VS DIGITAL',
        subheadline: 'LIVE STUDIO PANEL',
        caption: 'Does analog grain still carry emotional weight in 4K streaming?',
        summary: 'Clean panel lower thirds and fast speaker-switch visual cues.',
      },
      {
        name: 'Behind The Mic Diary',
        headline: 'RECORDING EPISODE 100',
        subheadline: 'STUDIO SESSION LOG',
        caption: 'Setting up dual condenser mics and warm tungsten backlights',
        summary: 'Intimate documentary podcast vlog aesthetic with soft halation.',
      },
      {
        name: 'Listener Mailbag Segment',
        headline: 'LISTENER QUESTION',
        subheadline: 'SUBMITTED FROM BERLIN',
        caption: 'How do you pick music tracks that elevate pacing naturally?',
        summary: 'Clean question card paired with animated caption sync.',
      },
    ],
  },
  {
    category: 'Music & Concerts',
    defaultPlates: ['tokyo-night', 'automotive-motion', 'alpine-drone', 'studio-creator'],
    aspectPattern: ['16:9', '9:16', '1:1', '16:9', '9:16'],
    motionVariants: ['audio-bars', 'kinetic-rings', 'vu-meter', 'marquee-ribbon', 'split-wipe'],
    sfxPool: ['sub-boom', 'riser', 'glitch-zap', 'reverse-swell', 'vinyl-crackle'],
    prefixes: ['Sonic', 'Nocturne', 'Beat Sync', 'Tour', 'Visualizer'],
    concepts: [
      {
        name: 'Tokyo Synth Visualizer',
        headline: 'MIDNIGHT FREQUENCY',
        subheadline: 'OFFICIAL AUDIO VISUALIZER',
        caption: 'Drifting through rain and neon reflections at 124 BPM',
        summary: 'Reactive spectrum visualizer with Tokyo twilight grade and chromatic fringe.',
      },
      {
        name: 'Beat-Synced Lyric Cut',
        headline: 'ECHOES IN THE STATIC',
        subheadline: 'NEW SINGLE OUT NOW',
        caption: 'Every word hits clean on the downbeat with kinetic pop',
        summary: 'High-impact lyric video template synced to beat zoom pulse.',
      },
      {
        name: 'World Tour Announcement',
        headline: 'AUTUMN TOUR 2026',
        subheadline: 'TOKYO · LONDON · BERLIN · NYC',
        caption: 'Tickets available Friday at ten in the morning local time',
        summary: 'Scrolling tour date marquee ribbon with bold brutalist display type.',
      },
      {
        name: 'Lo-Fi Tape Session',
        headline: 'RAINY SUNDAY BEATS',
        subheadline: 'SIDE A · ANALOG PRESSING',
        caption: 'Warm vinyl crackle and Rhodes chords for late-night focus',
        summary: 'Analog 35mm film matte paired with warm tape VU level meters.',
      },
      {
        name: 'Live Festival Recap',
        headline: 'MAIN STAGE ENCORE',
        subheadline: 'AFTERMOVIE · 4K 60FPS',
        caption: 'Forty thousand lights under the summer midnight sky',
        summary: 'Energetic concert recap with handheld shake and flash wipe cuts.',
      },
      {
        name: 'Album Release Teaser',
        headline: 'GLASS ARCHITECTURE',
        subheadline: 'TWELVE TRACKS · OUT OCTOBER',
        caption: 'Pre-save the full instrumental album across all platforms',
        summary: 'Square 1:1 album promo with concentric kinetic pulse rings.',
      },
      {
        name: 'DJ Set Tracklist HUD',
        headline: 'ROOFTOP LIVE MIX',
        subheadline: 'TRACK 04 · DEEP HOUSE',
        caption: 'Recorded live at dusk overlooking the coastal bay',
        summary: 'Minimal now-playing bar and subtle stereo peak meter.',
      },
      {
        name: 'Music Video Credit Open',
        headline: 'SILVER RAIN',
        subheadline: 'A VISUAL BY STUDIO K',
        caption: 'Starring natural twilight and anamorphic flares',
        summary: 'Classic cinema music video opener with crisp lower-left credit tag.',
      },
      {
        name: 'Acoustic Session Frame',
        headline: 'UNPLUGGED IN STUDIO B',
        subheadline: 'ONE TAKE · RIBBON MIC',
        caption: 'Stripped-back arrangement captured live to two-inch tape',
        summary: 'Warm intimate editorial framing with serif track credits.',
      },
      {
        name: 'Soundtrack Score Cue',
        headline: 'MAIN THEME SUITE',
        subheadline: 'ORIGINAL MOTION PICTURE SCORE',
        caption: 'Strings, modular brass, and distant alpine wind',
        summary: 'Orchestral visualizer layout with restrained gold hairline rules.',
      },
    ],
  },
  {
    category: 'News & Sports',
    defaultPlates: ['automotive-motion', 'alpine-drone', 'tokyo-night', 'studio-creator'],
    aspectPattern: ['16:9', '9:16', '16:9', '16:9', '9:16'],
    motionVariants: ['lower-third', 'hud-telemetry', 'stat-counter', 'comparison-bar', 'marquee-ribbon'],
    sfxPool: ['metal-slam', 'whoosh', 'sub-boom', 'shutter', 'whip-pan'],
    prefixes: ['Broadcast', 'Live Desk', 'Gameday', 'Telemetry', 'Headline'],
    concepts: [
      {
        name: 'Breaking News Package',
        headline: 'GLOBAL DESIGN REPORT',
        subheadline: 'LIVE FROM STUDIO ONE',
        caption: 'Independent creators are reshaping cinema production worldwide',
        summary: 'Full broadcast newsroom layout with crimson lower third and bottom crawl.',
      },
      {
        name: 'Motorsport Lap Telemetry',
        headline: 'QUALIFYING SECTOR 02',
        subheadline: '248 KM/H · FASTEST LAP',
        caption: 'Late braking into the coastal hairpin shaves two tenths',
        summary: 'Live speed HUD telemetry overlay built for racing and track reels.',
      },
      {
        name: 'Athlete Stat Spotlight',
        headline: 'SEASON HIGH PERFORMANCE',
        subheadline: '34 PTS · 8 AST · 62% FG',
        caption: 'Clutch fourth-quarter execution seals the road victory',
        summary: 'Bold condensed sports stat plate with animated numeric count-up.',
      },
      {
        name: 'Matchup Comparison Graphic',
        headline: 'HEAD-TO-HEAD TALE',
        subheadline: 'FINALS SERIES · GAME 05',
        caption: 'Comparing pace, efficiency, and defensive stops side by side',
        summary: 'Dual horizontal comparison bars with sharp broadcast typography.',
      },
      {
        name: 'Investigative Timeline',
        headline: 'HOW IT UNFOLDED',
        subheadline: 'CHRONOLOGY · 2021–2026',
        caption: 'Tracing five years of rapid open-source creative innovation',
        summary: 'Clean documentary date stamps and monospace location tags.',
      },
      {
        name: 'Post-Game Recap Reel',
        headline: 'FINAL WHISTLE RECAP',
        subheadline: 'HIGHLIGHTS IN 60 SECONDS',
        caption: 'Every decisive play broken down from courtside angles',
        summary: 'Fast vertical sports recap with scoreboard progress sweep.',
      },
      {
        name: 'Weather & Alpine Alert',
        headline: 'HIGH RIDGE CONDITIONS',
        subheadline: 'ELEVATION 3,200M · CLEAR',
        caption: 'Calm sunrise winds open a prime aerial filming window',
        summary: 'Precision telemetry overlay with altitude and compass readouts.',
      },
      {
        name: 'Live Desk Commentary',
        headline: 'HALF-TIME ANALYSIS',
        subheadline: 'BROADCAST PANEL',
        caption: 'Breaking down tactical adjustments ahead of the second half',
        summary: 'Clean live corner bug and studio analyst lower-third bar.',
      },
      {
        name: 'Market & Tech Brief',
        headline: 'MORNING STUDIO BRIEF',
        subheadline: '3 STORIES IN 90 SECONDS',
        caption: 'Everything creative technologists need to know before noon',
        summary: 'Crisp editorial newsroom template with karaoke transcript strip.',
      },
      {
        name: 'Training Camp Montage',
        headline: 'PRE-SEASON GRIND',
        subheadline: 'DAY 12 · HIGH ALTITUDE',
        caption: 'Built in the quiet hours when nobody is watching',
        summary: 'High-contrast bleach-bypass look with metallic impact cues.',
      },
    ],
  },
  {
    category: 'Corporate & Pitch',
    defaultPlates: ['studio-creator', 'alpine-drone', 'automotive-motion', 'tokyo-night'],
    aspectPattern: ['16:9', '16:9', '1:1', '16:9', '4:5'],
    motionVariants: ['ring-gauge', 'comparison-bar', 'stat-counter', 'lower-third', 'chapter-card'],
    sfxPool: ['chime', 'whoosh', 'ui-pop', 'keystroke', 'reverse-swell'],
    prefixes: ['Executive', 'Keynote', 'Enterprise', 'Investor', 'Annual'],
    concepts: [
      {
        name: 'Keynote Opening Film',
        headline: 'THE FUTURE OF WORK',
        subheadline: 'ANNUAL PRODUCT KEYNOTE',
        caption: 'Introducing the next generation of collaborative creative tools',
        summary: 'Polished conference opener with architectural typography and subtle grain.',
      },
      {
        name: 'Quarterly Metrics Recap',
        headline: 'Q4 GROWTH HIGHLIGHTS',
        subheadline: 'YEAR-OVER-YEAR PERFORMANCE',
        caption: 'Ninety-four percent customer retention across global teams',
        summary: 'Executive KPI showcase featuring radial ring gauges and clean tabular numbers.',
      },
      {
        name: 'Startup Pitch Narrative',
        headline: 'PROBLEM TO SCALE',
        subheadline: 'SERIES A OVERVIEW',
        caption: 'Cutting production turnaround from two weeks to twenty minutes',
        summary: 'Crisp investor story template with comparison charts and chapter cards.',
      },
      {
        name: 'Case Study Spotlight',
        headline: 'HOW STUDIO NORTH SCALED',
        subheadline: 'CLIENT IMPACT STORY',
        caption: 'Three times more campaign deliverables with the same lean crew',
        summary: 'Clean interview lower thirds paired with proof metric callouts.',
      },
      {
        name: 'Annual Impact Report',
        headline: 'DESIGNING FOR LONGEVITY',
        subheadline: '2026 SUSTAINABILITY REPORT',
        caption: 'Measuring every milestone with transparent real-world data',
        summary: 'Refined editorial monograph layout for institutional reports.',
      },
      {
        name: 'Hiring & Culture Film',
        headline: 'BUILD WITH US',
        subheadline: 'DESIGN · ENGINEERING · FILM',
        caption: 'Small autonomous teams crafting tools loved by creators',
        summary: 'Warm studio documentary grade with inviting lower thirds.',
      },
      {
        name: 'Product Demo Explainer',
        headline: 'WORKFLOW IN THREE STEPS',
        subheadline: 'IMPORT · STYLE · EXPORT',
        caption: 'From raw timeline clip to finished master in one workspace',
        summary: 'Technical callout pointers and clean step badges.',
      },
      {
        name: 'Summit Speaker Intro',
        headline: 'KEYNOTE SPEAKER',
        subheadline: 'MAIN AUDITORIUM · DAY 01',
        caption: 'Exploring the intersection of motion graphics and live web video',
        summary: 'Stage-ready 16:9 speaker title card with refined accent sweep.',
      },
      {
        name: 'LinkedIn Executive Clip',
        headline: 'LESSONS FROM LAUNCH',
        subheadline: 'FOUNDER PERSPECTIVE',
        caption: 'Ship something people genuinely use every single morning',
        summary: '1:1 and 4:5 business video clip with high-legibility studio captions.',
      },
      {
        name: 'Milestone Celebration',
        headline: 'ONE MILLION PROJECTS',
        subheadline: 'THANK YOU TO OUR COMMUNITY',
        caption: 'Celebrating every film, reel, and story edited this year',
        summary: 'Animated counter centerpiece with warm golden-hour finish.',
      },
    ],
  },
  {
    category: 'Travel & Drone',
    defaultPlates: ['alpine-drone', 'tokyo-night', 'automotive-motion', 'studio-creator'],
    aspectPattern: ['16:9', '9:16', '16:9', '4:5', '16:9'],
    motionVariants: ['hud-telemetry', 'callout-box', 'lower-third', 'chapter-card', 'film-frame'],
    sfxPool: ['whoosh', 'reverse-swell', 'sub-boom', 'shutter', 'whip-pan'],
    prefixes: ['Aerial', 'Expedition', 'Wander', 'Horizon', 'Cinematic'],
    concepts: [
      {
        name: 'Alpine Sunrise Aerial',
        headline: 'DOLOMITES AT DAWN',
        subheadline: '46.5405° N · 3,343M',
        caption: 'Golden light spilling across volcanic spires and low valleys',
        summary: 'Sweeping aerial showcase with elevation pin callout and ARRI-style warmth.',
      },
      {
        name: 'Tokyo Rain Walk',
        headline: 'SHINJUKU AFTER DUSK',
        subheadline: '35MM STREET STUDY',
        caption: 'Warm paper lanterns glowing against wet slate alleyways',
        summary: 'Atmospheric twilight travelogue with subtle viewfinder frame and subtitles.',
      },
      {
        name: 'Coastal Road Trip',
        headline: 'PACIFIC HIGHWAY ONE',
        subheadline: 'MILE 142 · BLUE HOUR',
        caption: 'Winding cliffside asphalt overlooking the dark evening tide',
        summary: 'Smooth coastal driving film with teal-and-orange cinema split tone.',
      },
      {
        name: 'City Guide Chapter',
        headline: '48 HOURS IN KYOTO',
        subheadline: 'MORNING · ARCHITECTURE · TEA',
        caption: 'Quiet temples, wooden alleys, and hidden coffee bars',
        summary: 'Structured travel chapter template with serif location lower thirds.',
      },
      {
        name: 'Drone Flight Telemetry',
        headline: 'RIDGE LINE FLYOVER',
        subheadline: 'ALT 480M · 4K 60FPS',
        caption: 'Gliding silently above the morning inversion layer',
        summary: 'Clean aerial compass HUD overlay paired with smooth wind whoosh.',
      },
      {
        name: 'Expedition Journal Entry',
        headline: 'DAY 04 · BASE CAMP',
        subheadline: 'TEMPERATURE -4°C · CLEAR',
        caption: 'Packing cinema lenses before the final summit push',
        summary: 'Documentary monospace date stamps and warm Kodak print film grade.',
      },
      {
        name: 'Vertical Escape Reel',
        headline: 'WHERE TO NEXT',
        subheadline: 'NORTHERN ALPS · AUTUMN',
        caption: 'Save this ridge viewpoint for your next mountain trip',
        summary: '9:16 travel reel with clean location pin and retention progress bar.',
      },
      {
        name: 'Golden Hour Postcard',
        headline: 'LAST LIGHT OVER THE BAY',
        subheadline: 'SHOT HANDHELD · 50MM',
        caption: 'Pausing five minutes to watch twilight settle over the water',
        summary: 'Minimalist 35mm postcard matte with understated ivory captions.',
      },
      {
        name: 'Island Hopping Montage',
        headline: 'SUMMER PASSAGE',
        subheadline: 'SIX HARBORS · ONE WEEK',
        caption: 'Salt air, morning ferries, and sunlit limestone cliffs',
        summary: 'Upbeat whip-pan montage package with clean white editorial titles.',
      },
      {
        name: 'Night Market Street Film',
        headline: 'LATE NIGHT LANTERNS',
        subheadline: 'STREET SOUND & LIGHT',
        caption: 'Steam, rain, and neon reflections across the quiet alley',
        summary: 'Rich halation bloom and documentary location credit overlay.',
      },
    ],
  },
  {
    category: 'Retro & Editorial',
    defaultPlates: ['tokyo-night', 'studio-creator', 'alpine-drone', 'automotive-motion'],
    aspectPattern: ['4:5', '16:9', '9:16', '1:1', '16:9'],
    motionVariants: ['film-frame', 'rec-frame', 'marquee-ribbon', 'quote-card', 'corner-badge'],
    sfxPool: ['vinyl-crackle', 'tape-rewind', 'shutter', 'keystroke', 'glitch-zap'],
    prefixes: ['Archive', '16mm', 'Analog', 'Monograph', 'VHS 94'],
    concepts: [
      {
        name: '1994 Camcorder Diary',
        headline: 'HOME TAPE · REEL 08',
        subheadline: 'DEC 07 1994 · SP MODE',
        caption: 'Captured on Hi8 magnetic tape with warm analog drift',
        summary: 'Authentic CRT scanlines, chromatic color bleed, and camcorder REC HUD.',
      },
      {
        name: '16mm Contact Sheet',
        headline: 'KODAK VISION3 STUDY',
        subheadline: 'PERFORATION FRAME 042',
        caption: 'Tactile film borders and organic grain for editorial portfolios',
        summary: 'Darkroom contact-sheet matte border with monospace stock edge markings.',
      },
      {
        name: 'Swiss Brutalist Zine',
        headline: 'TYPOGRAPHY IN MOTION',
        subheadline: 'ISSUE 09 · BASEL GRID',
        caption: 'Strict grids, oversized display grotesques, and zero clutter',
        summary: 'High-contrast Swiss design film with crisp horizontal marquee ribbon.',
      },
      {
        name: 'Monochrome Street Essay',
        headline: 'SILVER HALIDE STUDY',
        subheadline: '35MM TRI-X EMULATION',
        caption: 'Stripping color away reveals pure light, geometry, and shadow',
        summary: 'Stark black-and-white cinema grade with heavy film grain and serif titles.',
      },
      {
        name: 'Museum Exhibition Trailer',
        headline: 'LIGHT & ARCHITECTURE',
        subheadline: 'GALLERY PAVILION · NOW OPEN',
        caption: 'An audiovisual retrospective spanning three decades of craft',
        summary: 'Gallery print border matte paired with restrained classical serif type.',
      },
      {
        name: 'Tape Rewind Flashback',
        headline: 'REWIND TO START',
        subheadline: 'MEMORY ARCHIVE · 03',
        caption: 'Spinning the reel backward into the very first frame',
        summary: 'Glitch entrance titles synchronized to synthesized analog tape rewind SFX.',
      },
      {
        name: 'Editorial Fashion Film',
        headline: 'AUTUMN MONOGRAPH',
        subheadline: 'MILAN · PARIS · TOKYO',
        caption: 'Sculptural tailoring photographed under stark studio light',
        summary: '4:5 vertical editorial spread with clean white marquee and blur reveals.',
      },
      {
        name: 'Photojournalism Slide',
        headline: 'FIELD DISPATCH 19',
        subheadline: 'LEICA 35MM · NATURAL LIGHT',
        caption: 'Every shutter click freezes a quiet moment in passing',
        summary: 'Mechanical camera shutter SFX synced with minimalist photo credits.',
      },
      {
        name: 'Typewriter Manifesto',
        headline: 'NOTES ON VISUAL CRAFT',
        subheadline: 'MANUSCRIPT DRAFT 01',
        caption: 'Edit with restraint until only the essential frames remain',
        summary: 'Monospace typewriter reveal with tactile keystroke audio and warm paper tint.',
      },
      {
        name: 'Analog Vinyl Visual',
        headline: 'SIDE B · NOCTURNE',
        subheadline: '33 RPM · STEREO PRESSING',
        caption: 'Dust, warmth, and slow dusk light across the studio desk',
        summary: '1:1 square record-sleeve video template with subtle vinyl crackle bed.',
      },
    ],
  },
];

function buildTemplateClips(params: {
  id: string;
  headline: string;
  subheadline: string;
  captionLine: string;
  fontFamily: string;
  uppercase: boolean;
  textColor: string;
  accentColor: string;
  bgColor: string;
  animation: AnimationStyle;
  motionVariant: MotionGraphicVariant;
  sfxKind: SfxKind;
  aspectRatio: AspectRatioKey;
  duration: number;
}): TimelineClip[] {
  const isVertical = params.aspectRatio === '9:16' || params.aspectRatio === '4:5';
  const titleSize = isVertical ? 54 : 68;
  const captionSize = isVertical ? 38 : 44;

  const titleClip: TimelineClip = {
    id: `${params.id}-title`,
    track: 'text',
    name: 'Hero Title',
    start: 0.25,
    duration: 3.6,
    enabled: true,
    text: params.headline,
    subtext: params.subheadline,
    fontFamily: params.fontFamily,
    fontSize: titleSize,
    fontWeight: 700,
    uppercase: params.uppercase,
    letterSpacing: params.uppercase ? 3 : 0.5,
    color: params.textColor,
    accentColor: params.accentColor,
    bgColor: params.bgColor,
    bgOpacity: 0,
    strokeWidth: params.animation === 'pop-bounce' ? 4 : 0,
    strokeColor: '#090A0D',
    shadowBlur: 20,
    animation: params.animation,
    x: 50,
    y: isVertical ? 40 : 44,
    scale: 1,
    opacity: 1,
  };

  const motionClip: TimelineClip = {
    id: `${params.id}-mg`,
    track: 'motion',
    name: `Motion · ${params.motionVariant}`,
    start: params.motionVariant === 'split-wipe' ? 3.8 : 0.8,
    duration: params.motionVariant === 'split-wipe' ? 1.4 : Math.min(6.0, params.duration - 1.2),
    enabled: true,
    motionVariant: params.motionVariant,
    text: params.motionVariant === 'stat-counter' ? '94%' : params.headline,
    subtext: params.subheadline,
    fontFamily: params.fontFamily,
    fontSize: isVertical ? 24 : 28,
    fontWeight: 700,
    color: params.textColor,
    accentColor: params.accentColor,
    bgColor: params.bgColor,
    bgOpacity: 0.84,
    animation: params.animation,
    x: params.motionVariant === 'lower-third' ? 7 : 50,
    y:
      params.motionVariant === 'lower-third'
        ? 76
        : params.motionVariant === 'progress-bar'
          ? 97
          : params.motionVariant === 'marquee-ribbon'
            ? 92
            : 50,
    scale: 1,
    opacity: 0.94,
  };

  const captionClip: TimelineClip = {
    id: `${params.id}-cap`,
    track: 'caption',
    name: 'Synced Caption',
    start: 2.0,
    duration: 5.5,
    enabled: true,
    text: params.captionLine,
    fontFamily: params.fontFamily,
    fontSize: captionSize,
    fontWeight: 700,
    uppercase: params.uppercase,
    letterSpacing: 1,
    color: params.textColor,
    accentColor: params.accentColor,
    bgColor: params.bgColor,
    bgOpacity: params.animation === 'karaoke-word' ? 0.8 : 0,
    strokeWidth: params.animation === 'pop-bounce' ? 5 : 0,
    strokeColor: '#090A0D',
    shadowBlur: 14,
    animation: params.animation === 'karaoke-word' ? 'karaoke-word' : 'pop-bounce',
    highlightWord: true,
    x: 50,
    y: isVertical ? 76 : 82,
    scale: 1,
    opacity: 1,
  };

  const sfxClip: TimelineClip = {
    id: `${params.id}-sfx`,
    track: 'sfx',
    name: `SFX · ${params.sfxKind}`,
    start: 0.2,
    duration: 1.0,
    enabled: true,
    sfxKind: params.sfxKind,
    sfxPitch: 1.0,
    sfxFilter: 3400,
    sfxReverb: 0.3,
    sfxVolume: 0.82,
  };

  return [titleClip, motionClip, captionClip, sfxClip];
}

// Deterministically generate 10 categories × 50 distinct templates = 500 VideoTemplates
export const TEMPLATE_LIBRARY: VideoTemplate[] = CATEGORY_BLUEPRINTS.flatMap((bp, catIdx) => {
  const items: VideoTemplate[] = [];
  for (let i = 0; i < 50; i++) {
    const concept = bp.concepts[i % bp.concepts.length];
    const variationIdx = Math.floor(i / bp.concepts.length); // 0..4
    const prefix = bp.prefixes[variationIdx % bp.prefixes.length];
    const styleProfile = STYLE_PROFILES[(catIdx * 3 + i) % STYLE_PROFILES.length];
    const aspectRatio = bp.aspectPattern[(i + variationIdx) % bp.aspectPattern.length];
    const plateId = bp.defaultPlates[(i + catIdx) % bp.defaultPlates.length];
    const motionVariant = bp.motionVariants[(i + variationIdx) % bp.motionVariants.length];
    const sfxKind = bp.sfxPool[(i + catIdx) % bp.sfxPool.length];
    const accentColor = styleProfile.accentPalette[(i + catIdx) % styleProfile.accentPalette.length];

    const lutPreset = LUT_PRESETS[styleProfile.lut];
    const vfx: VfxSettings = {
      ...DEFAULT_VFX,
      ...lutPreset.defaults,
      ...styleProfile.vfxPatch,
      lut: styleProfile.lut,
    };

    const globalIndex = catIdx * 50 + i + 1;
    const id = `tpl-${String(globalIndex).padStart(3, '0')}`;
    const title = variationIdx === 0 ? concept.name : `${prefix} ${concept.name}`;
    const duration = 10.0;

    const clips = buildTemplateClips({
      id,
      headline: concept.headline,
      subheadline: concept.subheadline,
      captionLine: concept.caption,
      fontFamily: styleProfile.fontFamily,
      uppercase: styleProfile.uppercase,
      textColor: styleProfile.textColor,
      accentColor,
      bgColor: styleProfile.bgColor,
      animation: styleProfile.animation,
      motionVariant,
      sfxKind,
      aspectRatio,
      duration,
    });

    items.push({
      id,
      index: globalIndex,
      title,
      category: bp.category,
      designStyle: styleProfile.style,
      aspectRatio,
      duration,
      plateId,
      vfx,
      fontFamily: styleProfile.fontFamily,
      uppercase: styleProfile.uppercase,
      textColor: styleProfile.textColor,
      accentColor,
      bgColor: styleProfile.bgColor,
      animation: styleProfile.animation,
      motionVariant,
      headline: concept.headline,
      subheadline: concept.subheadline,
      captionLine: concept.caption,
      sfxKind,
      description: `${concept.summary} Styled in ${styleProfile.style} (${lutPreset.name}).`,
      clips,
    });
  }
  return items;
});
