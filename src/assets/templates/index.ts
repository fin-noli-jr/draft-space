import type { ProjectDocument } from '@/types/project';
import { createBlankLotProject } from './blankLot';
import { createBungalow1StoryProject } from './bungalow1Story';
import { createModern2StoryRooftopProject } from './modern2StoryRooftop';

export interface StarterTemplate {
  id: string;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  stats: string[];
  createProject: () => ProjectDocument;
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'modern-2story-rooftop',
    name: '2-Story Modern + Open Rooftop',
    tagline: 'Flagship multi-story home with BBQ party pergola & laundry deck',
    description:
      'Complete 3-level showcase: open-plan Living/Dining/Kitchen + SUV carport on Ground, Master & Study + Bathroom on Floor 2, and a glass-railed Open Rooftop with pergola bar, BBQ station, loungers, and a semi-roof laundry nook.',
    badge: 'Flagship',
    stats: ['3 Levels', '8×8m Footprint', '128 m² Interior + Deck', 'Pergola & Laundry'],
    createProject: createModern2StoryRooftopProject,
  },
  {
    id: 'bungalow-1story',
    name: '1-Story Modern Bungalow',
    tagline: 'Compact family starter home with carport & front timber deck',
    description:
      'Thoughtful single-level layout featuring 2 bedrooms, 1 family bathroom, open-plan living/dining/kitchen, front wood deck, and covered carport with vehicle clearance guide.',
    badge: 'Popular',
    stats: ['1 Level', '9×8m Footprint', '72 m² Interior', '2 Bed · 1 Bath'],
    createProject: createBungalow1StoryProject,
  },
  {
    id: 'blank-lot',
    name: 'Blank Lot',
    tagline: 'Start from scratch on a clean 12m × 20m residential parcel',
    description:
      'Empty lot with setback guides, snapping grid, and full access to 43 parametric furniture, stair, roof, and outdoor assets ready for your custom floor plan.',
    badge: 'Clean Slate',
    stats: ['12×20m Lot', 'Ready to Draw', 'Customizable Setbacks'],
    createProject: createBlankLotProject,
  },
];

export function getTemplateById(id: string): StarterTemplate | undefined {
  return STARTER_TEMPLATES.find((t) => t.id === id);
}
