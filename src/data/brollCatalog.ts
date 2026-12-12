import { BrollFrameStyle, BrollPreset, LibraryAsset } from '../types/studio';
import { withBasePath } from '../utils/assetPath';

export const BROLL_PLATE_SOURCES = {
  tokyo: withBasePath('src/assets/images/footage_tokyo_night_1796634686401.jpg'),
  studio: withBasePath('src/assets/images/footage_studio_creator_1796634686539.jpg'),
  alpine: withBasePath('src/assets/images/footage_alpine_drone_1796634687009.jpg'),
  auto: withBasePath('src/assets/images/footage_automotive_motion_1796634688155.jpg'),
  coffee: withBasePath('src/assets/images/broll_coffee_pour_1796639009711.jpg'),
  ocean: withBasePath('src/assets/images/broll_ocean_aerial_1796639010408.jpg'),
  tech: withBasePath('src/assets/images/broll_tech_workspace_1796639010843.jpg'),
  city: withBasePath('src/assets/images/broll_city_hyperlapse_1796639010834.jpg'),
  forest: withBasePath('src/assets/images/broll_nature_forest_1796639012396.jpg'),
  light: withBasePath('src/assets/images/broll_abstract_light_1796639013630.jpg'),
} as const;

type PlateKey = keyof typeof BROLL_PLATE_SOURCES;

interface GradeRecipe {
  filter: string;
  tint: string;
  alpha: number;
}

const GRADES: Record<string, GradeRecipe> = {
  clean: { filter: 'contrast(1.06) saturate(1.06)', tint: '#F59E0B', alpha: 0.03 },
  kodak: { filter: 'contrast(1.14) saturate(1.1) sepia(0.08)', tint: '#F59E0B', alpha: 0.08 },
  cobalt: { filter: 'contrast(1.16) saturate(1.18) hue-rotate(-10deg)', tint: '#38BDF8', alpha: 0.1 },
  noir: { filter: 'grayscale(1) contrast(1.34) brightness(0.96)', tint: '#E2E8F0', alpha: 0.04 },
  golden: { filter: 'contrast(1.08) saturate(1.2) sepia(0.16) brightness(1.04)', tint: '#F59E0B', alpha: 0.12 },
  emerald: { filter: 'contrast(1.12) saturate(1.14) hue-rotate(8deg)', tint: '#10B981', alpha: 0.08 },
  bleach: { filter: 'contrast(1.32) saturate(0.55)', tint: '#94A3B8', alpha: 0.09 },
  warmLow: { filter: 'brightness(0.92) contrast(1.2) saturate(1.12)', tint: '#EA580C', alpha: 0.09 },
  cyber: { filter: 'contrast(1.22) saturate(1.32) hue-rotate(-16deg)', tint: '#6366F1', alpha: 0.12 },
  analog: { filter: 'contrast(0.96) saturate(0.88) sepia(0.14) brightness(1.03)', tint: '#FDE68A', alpha: 0.07 },
};

interface MoveRecipe {
  label: string;
  z0: number;
  z1: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const MOVES: Record<string, MoveRecipe> = {
  dollyIn: { label: 'Slow Dolly In', z0: 1.04, z1: 1.24, x0: 0, x1: 0, y0: 0, y1: -0.02 },
  dollyOut: { label: 'Aerial Pull-Back', z0: 1.26, z1: 1.05, x0: 0, x1: 0, y0: 0.02, y1: 0 },
  panRight: { label: 'Smooth Pan Right', z0: 1.18, z1: 1.18, x0: -0.08, x1: 0.08, y0: 0, y1: 0 },
  panLeft: { label: 'Smooth Pan Left', z0: 1.18, z1: 1.18, x0: 0.08, x1: -0.08, y0: 0, y1: 0 },
  tiltUp: { label: 'Cinema Tilt Up', z0: 1.2, z1: 1.24, x0: 0, x1: 0, y0: 0.07, y1: -0.07 },
  tiltDown: { label: 'Crane Tilt Down', z0: 1.22, z1: 1.16, x0: 0, x1: 0, y0: -0.07, y1: 0.07 },
  macroLeft: { label: 'Macro Detail Push', z0: 1.38, z1: 1.54, x0: -0.1, x1: -0.04, y0: 0.03, y1: -0.02 },
  macroRight: { label: 'Tight Subject Crop', z0: 1.35, z1: 1.5, x0: 0.1, x1: 0.04, y0: -0.03, y1: 0.02 },
  whipZoom: { label: 'Dynamic Punch-In', z0: 1.06, z1: 1.38, x0: -0.03, x1: 0.03, y0: 0.02, y1: -0.02 },
  driftDiag: { label: 'Handheld Drift', z0: 1.16, z1: 1.28, x0: -0.06, x1: 0.06, y0: 0.04, y1: -0.04 },
};

interface RawBrollSeed {
  title: string;
  plate: PlateKey;
  move: keyof typeof MOVES;
  grade: keyof typeof GRADES;
  frame?: BrollFrameStyle;
  fps?: string;
  duration?: number;
  desc: string;
  trending?: boolean;
}

const RAW_GROUPS: { subCategory: string; items: RawBrollSeed[] }[] = [
  {
    subCategory: 'Urban & Nightlife',
    items: [
      { title: 'Neon Rain Alley Push-In', plate: 'tokyo', move: 'dollyIn', grade: 'cobalt', desc: 'Moody wet pavement reflections and luminous neon signage with slow 35mm dolly push.', trending: true },
      { title: 'Twilight Highway Light Trails', plate: 'city', move: 'panRight', grade: 'kodak', desc: 'Wide rooftop skyline establishing cutaway with glowing expressway light streaks.', trending: true },
      { title: 'Shinjuku Dusk Pan Left', plate: 'tokyo', move: 'panLeft', grade: 'cyber', desc: 'Horizontal street tracking cut emphasizing deep indigo shadows and sodium lamps.' },
      { title: 'Skyscraper Glass Horizon', plate: 'city', move: 'tiltUp', grade: 'cobalt', desc: 'Vertical crane tilt rising over illuminated downtown towers at blue hour.' },
      { title: 'Raindrop Lantern Macro', plate: 'tokyo', move: 'macroLeft', grade: 'warmLow', fps: '60fps Slow-Mo', desc: 'Tight macro crop isolating glowing amber alley signage and atmospheric haze.' },
      { title: 'Midnight Rooftop Cinema Cut', plate: 'city', move: 'macroRight', grade: 'golden', desc: 'Intimate architectural detail sweep across warm rooftop terrace lights.' },
      { title: 'Noir Alleyway Establisher', plate: 'tokyo', move: 'dollyOut', grade: 'noir', frame: 'letterbox', desc: 'High-contrast 35mm monochrome pullback tailored for thriller or documentary beats.' },
      { title: 'Metropolis Night Drift', plate: 'city', move: 'driftDiag', grade: 'cyber', desc: 'Diagonal handheld drift linking urban traffic motion with skyline silhouettes.' },
      { title: 'Wet Asphalt Bokeh Punch', plate: 'tokyo', move: 'whipZoom', grade: 'analog', duration: 2.4, desc: 'Fast punch-in cutaway designed for beat-synced music videos and creator transitions.' },
      { title: 'Bleach Bypass Cityscape', plate: 'city', move: 'panLeft', grade: 'bleach', desc: 'Desaturated gritty metropolitan skyline sweep for investigative storytelling.' },
    ],
  },
  {
    subCategory: 'Nature & Aerials',
    items: [
      { title: 'Volcanic Coastline Surf Aerial', plate: 'ocean', move: 'dollyOut', grade: 'clean', desc: 'Sweeping 4K drone pullback over emerald waves crashing against dark sea cliffs.', trending: true },
      { title: 'Redwood Mist Sunbeams', plate: 'forest', move: 'dollyIn', grade: 'golden', desc: 'Volumetric morning light rays cutting through misty ancient timberland.', trending: true },
      { title: 'Alpine Summit Ridge Glide', plate: 'alpine', move: 'panRight', grade: 'kodak', desc: 'High-altitude mountain ridge aerial pan with crisp atmospheric depth.' },
      { title: 'Emerald Tide Foam Macro', plate: 'ocean', move: 'macroLeft', grade: 'emerald', fps: '60fps Slow-Mo', desc: 'Tight coastal surf detail highlighting crashing whitewater against black basalt.' },
      { title: 'Pacific Fern Floor Tilt', plate: 'forest', move: 'tiltUp', grade: 'emerald', desc: 'Slow upward forest canopy reveal rising from mossy ferns into sun-drenched trunks.' },
      { title: 'Glacier Crest Pull-Back', plate: 'alpine', move: 'dollyOut', grade: 'cobalt', desc: 'Cool blue-hour mountain peak reveal ideal for documentary chapter transitions.' },
      { title: 'Golden Cliffside Horizon', plate: 'ocean', move: 'panLeft', grade: 'golden', desc: 'Sun-drenched ocean rim pan along rugged coastal bluffs at sunset.' },
      { title: 'Timberland Atmospheric Haze', plate: 'forest', move: 'driftDiag', grade: 'analog', desc: 'Soft 35mm filmic drift through quiet woodland shafts of light.' },
      { title: 'Mountain Pass Wide Scope', plate: 'alpine', move: 'tiltDown', grade: 'clean', frame: 'letterbox', desc: '2.39:1 theatrical aerial tilt descending over sweeping alpine topography.' },
      { title: 'Stormy Coastline Monochrome', plate: 'ocean', move: 'dollyIn', grade: 'noir', desc: 'Dramatic black-and-white surf push-in for stark editorial intros.' },
    ],
  },
  {
    subCategory: 'Creator & Workspace',
    items: [
      { title: 'Creator Workstation Dolly', plate: 'tech', move: 'dollyIn', grade: 'kodak', desc: 'Warm rim-lit broadcast mic, laptop, and camera lens setup with smooth dolly motion.', trending: true },
      { title: 'Director Editing Suite Pan', plate: 'studio', move: 'panRight', grade: 'clean', desc: 'Clean horizontal studio desk cutaway for YouTube tech, filmmaking, and essay videos.', trending: true },
      { title: 'Podcast Mic Macro Angle', plate: 'tech', move: 'macroLeft', grade: 'warmLow', desc: 'Tight close-up framing on studio boom microphone for voiceover & interview cutaways.' },
      { title: 'Cinema Camera Gear Detail', plate: 'tech', move: 'macroRight', grade: 'kodak', desc: 'Macro pan across matte-black mirrorless camera body and prime cinema glass.' },
      { title: 'Desk Setup Slow Pull-Back', plate: 'studio', move: 'dollyOut', grade: 'golden', desc: 'Warm studio environment pullback revealing full creative workspace context.' },
      { title: 'Late Night Editing Flow', plate: 'studio', move: 'panLeft', grade: 'cobalt', desc: 'Cool midnight color-grading suite atmosphere for productivity and dev vlogs.' },
      { title: 'Studio Hardware Focus Drift', plate: 'tech', move: 'driftDiag', grade: 'analog', desc: 'Subtle organic camera drift across dark wood desk textures and metallic gear.' },
      { title: 'Monochrome Filmmaker Desk', plate: 'studio', move: 'dollyIn', grade: 'noir', desc: 'Editorial black-and-white studio cutaway for documentary creator profiles.' },
      { title: 'Creator Hook Whip-Zoom', plate: 'tech', move: 'whipZoom', grade: 'clean', duration: 2.2, desc: 'Fast energetic zoom cutaway built to emphasize key spoken points in Shorts & Reels.' },
      { title: 'Production Room Tilt Down', plate: 'studio', move: 'tiltDown', grade: 'warmLow', desc: 'Smooth downward reveal across warm practical lamps and desk monitors.' },
    ],
  },
  {
    subCategory: 'Coffee & Lifestyle',
    items: [
      { title: 'Artisan Espresso Pour Slow-Mo', plate: 'coffee', move: 'dollyIn', grade: 'kodak', fps: '60fps Slow-Mo', desc: 'Steaming rich espresso pouring into stoneware cup with golden window backlight.', trending: true },
      { title: 'Morning Cafe Steam Drift', plate: 'coffee', move: 'macroLeft', grade: 'golden', fps: '60fps Slow-Mo', desc: 'Delicate rising steam wisps caught in warm sunlit cafe atmosphere.' },
      { title: 'Barista Counter Pan Right', plate: 'coffee', move: 'panRight', grade: 'analog', desc: 'Warm walnut coffee bar sweep ideal for daily vlogs, lifestyle, and brand stories.' },
      { title: 'Espresso Machine Chrome Macro', plate: 'coffee', move: 'macroLeft', grade: 'warmLow', desc: 'Industrial espresso hardware detail shot with rich contrast and shallow focus.' },
      { title: 'Golden Morning Ritual Pull', plate: 'coffee', move: 'dollyOut', grade: 'golden', desc: 'Relaxed pullback capturing handcrafted ceramic cup and sunlit wooden counter.' },
      { title: 'Cafe Craftsmanship Tilt Up', plate: 'coffee', move: 'tiltUp', grade: 'clean', desc: 'Vertical camera tilt following espresso extraction up into billowing morning steam.' },
      { title: 'Editorial Coffee Noir Cut', plate: 'coffee', move: 'dollyIn', grade: 'noir', desc: 'Timeless monochrome artisan cafe moment for boutique brand films.' },
      { title: 'Warm Table Sunlight Pan Left', plate: 'coffee', move: 'panLeft', grade: 'kodak', desc: 'Smooth horizontal glide across morning shadows and cafe textures.' },
      { title: 'Roastery Atmosphere Scope', plate: 'coffee', move: 'driftDiag', grade: 'warmLow', frame: 'letterbox', desc: '2.39:1 widescreen cinematic lifestyle cutaway with subtle handheld feel.' },
      { title: 'Quick Espresso Accent Cut', plate: 'coffee', move: 'whipZoom', grade: 'clean', duration: 2.2, desc: 'Snappy visual punctuation shot for high-retention morning routine edits.' },
    ],
  },
  {
    subCategory: 'Automotive & Speed',
    items: [
      { title: 'Coastal Night Drive Tracking', plate: 'auto', move: 'panLeft', grade: 'cobalt', desc: 'Sleek automotive motion along dark coastal highway with luminous headlamp reflections.', trending: true },
      { title: 'Expressway Speed Streaks', plate: 'city', move: 'whipZoom', grade: 'cyber', duration: 2.5, desc: 'High-velocity urban highway light trails pushing forward into the skyline.' },
      { title: 'Headlight Asphalt Reflections', plate: 'auto', move: 'dollyIn', grade: 'warmLow', desc: 'Low-slung tracking push-in emphasizing motion blur and wet road speculars.' },
      { title: 'Midnight Coupe Silhouette', plate: 'auto', move: 'panRight', grade: 'kodak', desc: 'Commercial automotive pan tailored for launch promos and spec callouts.' },
      { title: 'Bleach Bypass Velocity Cut', plate: 'auto', move: 'whipZoom', grade: 'bleach', duration: 2.4, desc: 'Gritty high-contrast speed cut ideal for action trailers and sports reels.' },
      { title: 'Tokyo Street Cruise B-Roll', plate: 'tokyo', move: 'panRight', grade: 'cyber', desc: 'Atmospheric urban night cruising vibe with glowing neon bokeh.' },
      { title: 'Coastal Cliff Highway Wide', plate: 'ocean', move: 'panRight', grade: 'cobalt', desc: 'Wide scenic coastal backdrop for automotive touring and travel films.' },
      { title: 'Night Drive Noir Cutaway', plate: 'auto', move: 'dollyOut', grade: 'noir', frame: 'letterbox', desc: 'High-contrast monochrome night driving cutaway with cinema letterbox.' },
      { title: 'Turbo Highway Drift', plate: 'auto', move: 'driftDiag', grade: 'cobalt', desc: 'Dynamic diagonal tracking energy for automotive b-roll montages.' },
      { title: 'Golden Dusk Road Ahead', plate: 'auto', move: 'tiltUp', grade: 'golden', desc: 'Warm sunset-tinted automotive reveal lifting toward the horizon.' },
    ],
  },
  {
    subCategory: 'Tech & Documentary',
    items: [
      { title: 'Broadcast Gear Precision Pan', plate: 'tech', move: 'panRight', grade: 'cobalt', desc: 'Clean technical hardware sweep for product breakdowns and SaaS explainers.', trending: true },
      { title: 'Optical Lens Glass Macro', plate: 'tech', move: 'macroRight', grade: 'clean', desc: 'Sharp close-up on precision optical glass and dark anodized metal.' },
      { title: 'Prism Light Spectrum Cut', plate: 'light', move: 'panLeft', grade: 'cobalt', desc: 'Refracted optical light waves symbolizing data, AI, and signal processing.' },
      { title: 'Studio Monitor Essay Bed', plate: 'studio', move: 'dollyIn', grade: 'bleach', desc: 'Understated desaturated editing suite shot ideal beneath documentary narration.' },
      { title: 'Metropolitan Data Skyline', plate: 'city', move: 'dollyOut', grade: 'cobalt', desc: 'Wide urban infrastructure establisher for finance, tech, and news essays.' },
      { title: 'Laptop Workstation Focus Pull', plate: 'tech', move: 'dollyIn', grade: 'clean', desc: 'Centered slow push-in toward sleek modern laptop workspace.' },
      { title: 'Documentary Alley Context', plate: 'tokyo', move: 'tiltDown', grade: 'bleach', desc: 'Journalistic street atmosphere with restrained bleach-bypass color grading.' },
      { title: 'Nature Science Mist Reveal', plate: 'forest', move: 'panLeft', grade: 'emerald', desc: 'Crisp natural-history documentary cutaway through old-growth forest.' },
      { title: 'Ocean Climate Aerial Cut', plate: 'ocean', move: 'tiltDown', grade: 'bleach', desc: 'Analytical aerial coastline shot suited for environmental and geo-documentaries.' },
      { title: 'Studio Condenser Isolation', plate: 'tech', move: 'tiltUp', grade: 'noir', desc: 'Minimal monochrome audio-production cutaway for podcast promo reels.' },
    ],
  },
  {
    subCategory: 'Travel & Adventure',
    items: [
      { title: 'Alpine Ridge Sunrise Glide', plate: 'alpine', move: 'dollyIn', grade: 'golden', desc: 'Breathtaking high-elevation mountain glide bathed in warm golden light.', trending: true },
      { title: 'Volcanic Surf Sunset Pan', plate: 'ocean', move: 'panRight', grade: 'golden', desc: 'Warm coastal cliffs and rolling surf perfect for destination travel vlogs.' },
      { title: 'Redwood Trail Morning Walk', plate: 'forest', move: 'dollyIn', grade: 'clean', desc: 'Forward trail movement moving deeper into sunlit evergreen wilderness.' },
      { title: 'Tokyo Midnight Wander', plate: 'tokyo', move: 'driftDiag', grade: 'kodak', desc: 'Immersive street-level exploration shot with rich 35mm filmic warmth.' },
      { title: 'Coastal Road Escape', plate: 'auto', move: 'panRight', grade: 'clean', desc: 'Open-road evening journey shot linking travel chapters seamlessly.' },
      { title: 'City Rooftop Evening Vista', plate: 'city', move: 'dollyOut', grade: 'golden', desc: 'Sweeping urban arrival shot capturing twilight skyline lights.' },
      { title: 'Pacific Cliff Overlook', plate: 'ocean', move: 'tiltUp', grade: 'emerald', desc: 'Lifting aerial reveal from crashing waves up to dramatic coastal ridges.' },
      { title: 'Misty Forest Escape', plate: 'forest', move: 'dollyOut', grade: 'cobalt', desc: 'Calm atmospheric forest pullback for reflective travel narration.' },
      { title: 'Summit Clouds Establishing', plate: 'alpine', move: 'panLeft', grade: 'analog', desc: 'Analog-tinted mountain horizon glide evoking classic adventure cinema.' },
      { title: 'Local Cafe Stopover Cut', plate: 'coffee', move: 'panLeft', grade: 'golden', desc: 'Warm travel-journal cutaway highlighting local coffee culture.' },
    ],
  },
  {
    subCategory: 'Abstract & Light Leaks',
    items: [
      { title: 'Anamorphic Amber Prism Leak', plate: 'light', move: 'panRight', grade: 'golden', desc: 'Organic optical glass refraction and warm gold flares for seamless scene transitions.', trending: true },
      { title: 'Cobalt Bokeh Sphere Drift', plate: 'light', move: 'dollyIn', grade: 'cobalt', desc: 'Soft floating cyan and amber circular bokeh moving gently across dark obsidian.', trending: true },
      { title: 'Optical Glass Flare Sweep', plate: 'light', move: 'panLeft', grade: 'kodak', duration: 2.5, desc: 'Horizontal prism streak ideal for bridging hard cuts and chapter openers.' },
      { title: 'Warm Film Burn Flash Cut', plate: 'light', move: 'whipZoom', grade: 'warmLow', duration: 1.8, desc: 'Quick intense amber optical flash cutaway for music and hype edits.' },
      { title: 'Macro Crystal Refraction', plate: 'light', move: 'macroLeft', grade: 'clean', desc: 'Tight prism geometry refracting golden studio light in slow motion.' },
      { title: 'Midnight Neon Bokeh Blur', plate: 'tokyo', move: 'macroRight', grade: 'cyber', desc: 'Abstracted out-of-focus neon city texture for title backdrops.' },
      { title: 'Cyber Prism Spectrum Tilt', plate: 'light', move: 'tiltUp', grade: 'cyber', desc: 'Luminous violet-indigo optical streaks rising cleanly behind kinetic text.' },
      { title: 'Silver Glass Flare Wash', plate: 'light', move: 'dollyOut', grade: 'noir', desc: 'Monochrome optical highlight wash for minimalist luxury trailers.' },
      { title: 'Analog Halation Shimmer', plate: 'light', move: 'driftDiag', grade: 'analog', desc: 'Warm vintage glass bloom drifting organically across frame.' },
      { title: 'Emerald Prism Light Beam', plate: 'light', move: 'tiltDown', grade: 'emerald', desc: 'Clean teal-emerald optical refraction bed for tech motion graphics.' },
    ],
  },
  {
    subCategory: 'Cinema Establishing',
    items: [
      { title: '2.39:1 Tokyo Rain Open', plate: 'tokyo', move: 'dollyIn', grade: 'kodak', frame: 'letterbox', desc: 'Theatrical anamorphic rain alley opening shot with Kodak print warmth.', trending: true },
      { title: '2.39:1 Volcanic Sea Scope', plate: 'ocean', move: 'panRight', grade: 'clean', frame: 'letterbox', desc: 'Widescreen coastal cliffs establishing shot crafted for film openers.' },
      { title: '2.39:1 Redwood Cathedral', plate: 'forest', move: 'tiltUp', grade: 'golden', frame: 'letterbox', desc: 'Towering sunlit forest establisher framed in classic theatrical scope.' },
      { title: '2.39:1 Alpine Overlook', plate: 'alpine', move: 'dollyOut', grade: 'kodak', frame: 'letterbox', desc: 'Grand mountain ridge reveal with slow controlled cinema pullback.' },
      { title: '2.39:1 Skyline Dusk Open', plate: 'city', move: 'panLeft', grade: 'cobalt', frame: 'letterbox', desc: 'Wide twilight cityscape establisher with glowing freeway ribbons.' },
      { title: '2.39:1 Night Highway Scope', plate: 'auto', move: 'dollyIn', grade: 'warmLow', frame: 'letterbox', desc: 'Dramatic low-key coastal highway push-in for thriller trailers.' },
      { title: '2.39:1 Cafe Prologue', plate: 'coffee', move: 'panRight', grade: 'analog', frame: 'letterbox', desc: 'Quiet morning character-intro establisher with 35mm analog color.' },
      { title: '2.39:1 Studio Monograph', plate: 'studio', move: 'dollyOut', grade: 'noir', frame: 'letterbox', desc: 'Stark monochrome director workspace establisher for festival docs.' },
      { title: '2.39:1 Prism Title Bed', plate: 'light', move: 'panRight', grade: 'golden', frame: 'letterbox', desc: 'Luminous optical flare canvas built specifically for opening credits.' },
      { title: '2.39:1 Tech Lab Open', plate: 'tech', move: 'dollyIn', grade: 'bleach', frame: 'letterbox', desc: 'Crisp high-contrast studio hardware establisher for documentary openings.' },
    ],
  },
  {
    subCategory: 'Split & PiP Cutaways',
    items: [
      { title: 'PiP Espresso B-Roll Insert', plate: 'coffee', move: 'dollyIn', grade: 'kodak', frame: 'pip-corner', desc: 'Floating Picture-in-Picture coffee cutaway that overlays cleanly over talking heads.', trending: true },
      { title: 'Split-Screen Tokyo Night', plate: 'tokyo', move: 'panRight', grade: 'cobalt', frame: 'split-right', desc: 'Editorial 50/50 right-side split cutaway with crisp studio hairline divider.', trending: true },
      { title: 'PiP Workspace Tech Insert', plate: 'tech', move: 'macroLeft', grade: 'clean', frame: 'pip-corner', desc: 'Corner Picture-in-Picture studio gear cutaway for YouTube tutorials & reviews.' },
      { title: 'Split-Screen Alpine Aerial', plate: 'alpine', move: 'dollyOut', grade: 'golden', frame: 'split-left', desc: 'Left-half mountain aerial cutaway ideal for comparison and travel storytelling.' },
      { title: 'PiP Ocean Surf Cutaway', plate: 'ocean', move: 'panLeft', grade: 'emerald', frame: 'pip-corner', desc: 'Compact coastal wave insert window with smooth fade-in and Ken Burns drift.' },
      { title: 'Split-Screen City Traffic', plate: 'city', move: 'tiltUp', grade: 'cyber', frame: 'split-right', desc: 'Right-panel skyline hyperlapse paired cleanly against main commentary footage.' },
      { title: 'PiP Prism Light Accent', plate: 'light', move: 'panRight', grade: 'golden', frame: 'pip-corner', desc: 'Floating optical bokeh cutaway box for stylized editorial essays.' },
      { title: 'Split-Screen Forest Mist', plate: 'forest', move: 'dollyIn', grade: 'emerald', frame: 'split-left', desc: 'Left-panel nature cutaway creating serene visual contrast in dual-frame edits.' },
      { title: 'PiP Night Drive Insert', plate: 'auto', move: 'panLeft', grade: 'cobalt', frame: 'pip-corner', desc: 'Corner automotive motion insert tailored for podcast video & car reviews.' },
      { title: 'Split-Screen Director Desk', plate: 'studio', move: 'panRight', grade: 'kodak', frame: 'split-right', desc: 'Right-side editing suite cutaway for behind-the-scenes creator breakdowns.' },
    ],
  },
];

export const BROLL_CUTAWAYS_CATALOG: BrollPreset[] = RAW_GROUPS.flatMap((group, gIdx) =>
  group.items.map((item, iIdx) => {
    const num = gIdx * 10 + iIdx + 1;
    const move = MOVES[item.move];
    const grade = GRADES[item.grade];
    const frameStyle: BrollFrameStyle = item.frame ?? 'full';
    return {
      id: `broll-${String(num).padStart(3, '0')}`,
      title: item.title,
      subCategory: group.subCategory,
      src: BROLL_PLATE_SOURCES[item.plate],
      cameraMove: move.label,
      resolution: '4K UHD',
      fps: item.fps ?? (num % 3 === 0 ? '60fps Slow-Mo' : '24fps'),
      duration: item.duration ?? 3.5,
      frameStyle,
      zoomStart: move.z0,
      zoomEnd: move.z1,
      panXStart: move.x0,
      panXEnd: move.x1,
      panYStart: move.y0,
      panYEnd: move.y1,
      cssFilter: grade.filter,
      tintColor: grade.tint,
      tintAlpha: grade.alpha,
      fadeDuration: 0.35,
      license: '100% Copyright-Free · CC0 Commercial Safe',
      description: item.desc,
      trending: item.trending,
    };
  })
);

export const BROLL_SUBCATEGORIES = ['All', ...RAW_GROUPS.map((g) => g.subCategory)];

export const BROLL_CUTAWAYS_ASSETS: LibraryAsset[] = BROLL_CUTAWAYS_CATALOG.map((broll) => ({
  id: broll.id,
  title: broll.title,
  category: 'broll',
  subCategory: broll.subCategory,
  duration: broll.duration,
  meta: `${broll.resolution} · ${broll.fps} · ${broll.cameraMove}`,
  description: broll.description,
  trending: broll.trending,
  brollPreset: broll,
}));
