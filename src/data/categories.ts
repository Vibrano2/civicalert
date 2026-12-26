/**
 * Canonical Phase 1 taxonomy: five environmental categories + other
 * (PRD section 4 / app-flow "5 environmental categories and Other").
 * Slugs must match backend PHASE1_CATEGORIES exactly; the API rejects
 * unknown slugs with invalid_category. Do not rename locally.
 */
import { ReportCategory } from '../types';

export const REPORT_CATEGORIES: ReportCategory[] = [
  {
    id: 'cat-1',
    slug: 'illegal-dumping',
    title: 'Illegal Waste Dumping',
    shortDescription: 'Unauthorised trash heaps, industrial refuse, and litter accumulation endangering public spaces.',
    fullDescription: 'Report unauthorised refuse heaps, illegal dumping in vacant plots, burning of solid waste, or commercial dumping in residential zones that violate sanitation standards.',
    iconName: 'Trash2',
    image: '/assets/photos/issue-waste.png',
    phase: 1,
    active: true,
  },
  {
    id: 'cat-2',
    slug: 'blocked-drainage',
    title: 'Blocked Drainage',
    shortDescription: 'Gutters and culverts choked with silt, plastics, or debris obstructing storm runoff.',
    fullDescription: 'Report concrete gutters, tertiary storm drains, and open drainage channels clogged with plastic waste, construction debris, or silt that prevent runoff from draining.',
    iconName: 'Grid',
    image: '/assets/photos/issue-drainage.png',
    phase: 1,
    active: true,
  },
  {
    id: 'cat-3',
    slug: 'flooding',
    title: 'Flooding',
    shortDescription: 'Standing rainwater, submerged roads, and flood hazards threatening life and property.',
    fullDescription: 'Document severe stormwater pooling, flooded road corridors, submerged pedestrian walkways, or encroaching water affecting residential compounds during or following rainfall.',
    iconName: 'CloudRain',
    image: '/assets/photos/issue-flooding.png',
    phase: 1,
    active: true,
  },
  {
    id: 'cat-4',
    slug: 'sewage-overflow',
    title: 'Sewage Overflow',
    shortDescription: 'Burst septic pipes, blackwater discharge, and untreated human waste in public corridors.',
    fullDescription: 'Report septic tank overflows, broken municipal or residential sewage discharge pipes, raw effluent pooling in gutters, and biohazard leaks posing acute health dangers.',
    iconName: 'AlertTriangle',
    image: '/assets/photos/issue-sewage.png',
    phase: 1,
    active: true,
  },
  {
    id: 'cat-5',
    slug: 'water-pollution',
    title: 'Water Pollution',
    shortDescription: 'Contaminated canals, chemical effluent, petroleum slicks, or foul water bodies.',
    fullDescription: 'Report visible oil slicks, industrial effluent pipes discharging foul-smelling or discoloured chemicals into community streams, lagoons, boreholes, or wetlands.',
    iconName: 'Waves',
    image: '/assets/photos/issue-water-pollution.png',
    phase: 1,
    active: true,
  },
  {
    id: 'cat-6',
    slug: 'other-environmental',
    title: 'Other Environmental Hazard',
    shortDescription: 'Environmental hazards that do not fit the categories above.',
    fullDescription: 'Report other environmental hazards: chemical spills, hazardous waste, severe air pollution or similar dangers to health and the environment.',
    iconName: 'AlertTriangle',
    image: '',
    phase: 1,
    active: true,
  },
];

export const PHASE_2_CATEGORIES = [
  {
    title: 'Road Damage & Potholes',
    description: 'Cratered roadways and failed asphalt sections affecting transit safety.',
    phase: 2,
  },
  {
    title: 'Broken Streetlights',
    description: 'Non-functioning public lighting poles creating darkness and security vulnerability.',
    phase: 2,
  },
  {
    title: 'Damaged Public Infrastructure',
    description: 'Fallen utility poles, exposed high-voltage cables, and compromised bridges.',
    phase: 2,
  },
  {
    title: 'Municipal Water Supply Leaks',
    description: 'Burst mains and treated water wastage from public distribution networks.',
    phase: 2,
  },
];
