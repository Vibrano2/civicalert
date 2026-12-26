/**
 * Static content parity with the web app (src/data/*), copied 2026-12-25.
 * Category slugs are the canonical backend/PRD set (illegal-dumping,
 * sewage-overflow, other-environmental, ...). Web was aligned to the
 * same six slugs in slice 12; the API rejects anything else.
 * Categories/authorities/legal/states change rarely; the API remains the
 * source of truth for reports and stats. Keep in sync with web content.
 */


export interface Category { id: string; slug: string; title: string; shortDescription: string; fullDescription: string; iconName: string; image: string; phase: number; active: boolean; }
export const REPORT_CATEGORIES: Category[] = [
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

/** All 36 Nigerian states plus the Federal Capital Territory. */
export const NIGERIAN_STATES: { value: string; label: string }[] = [
  { value: 'Abia', label: 'Abia State' },
  { value: 'Adamawa', label: 'Adamawa State' },
  { value: 'Akwa Ibom', label: 'Akwa Ibom State' },
  { value: 'Anambra', label: 'Anambra State' },
  { value: 'Bauchi', label: 'Bauchi State' },
  { value: 'Bayelsa', label: 'Bayelsa State' },
  { value: 'Benue', label: 'Benue State' },
  { value: 'Borno', label: 'Borno State' },
  { value: 'Cross River', label: 'Cross River State' },
  { value: 'Delta', label: 'Delta State' },
  { value: 'Ebonyi', label: 'Ebonyi State' },
  { value: 'Edo', label: 'Edo State' },
  { value: 'Ekiti', label: 'Ekiti State' },
  { value: 'Enugu', label: 'Enugu State' },
  { value: 'Gombe', label: 'Gombe State' },
  { value: 'Imo', label: 'Imo State' },
  { value: 'Jigawa', label: 'Jigawa State' },
  { value: 'Kaduna', label: 'Kaduna State' },
  { value: 'Kano', label: 'Kano State' },
  { value: 'Katsina', label: 'Katsina State' },
  { value: 'Kebbi', label: 'Kebbi State' },
  { value: 'Kogi', label: 'Kogi State' },
  { value: 'Kwara', label: 'Kwara State' },
  { value: 'Lagos', label: 'Lagos State' },
  { value: 'Nasarawa', label: 'Nasarawa State' },
  { value: 'Niger', label: 'Niger State' },
  { value: 'Ogun', label: 'Ogun State' },
  { value: 'Ondo', label: 'Ondo State' },
  { value: 'Osun', label: 'Osun State' },
  { value: 'Oyo', label: 'Oyo State' },
  { value: 'Plateau', label: 'Plateau State' },
  { value: 'Rivers', label: 'Rivers State' },
  { value: 'Sokoto', label: 'Sokoto State' },
  { value: 'Taraba', label: 'Taraba State' },
  { value: 'Yobe', label: 'Yobe State' },
  { value: 'Zamfara', label: 'Zamfara State' },
  { value: 'Abuja FCT', label: 'Abuja (FCT)' },
];

export interface AuthorityCategory {
  id: string;
  name: string;
  iconName: 'Building2' | 'Truck' | 'Landmark' | 'Users';
  description: string;
  typicalJurisdiction: string;
  sampleOrgType: string;
  responsibilities: string[];
}

export const POTENTIAL_AUTHORITIES: AuthorityCategory[] = [
  {
    id: 'auth-env-protection',
    name: 'Environmental Protection Agencies',
    iconName: 'Building2',
    description: 'Federal and State environmental protection and regulatory compliance bodies.',
    typicalJurisdiction: 'Federal / State-wide',
    sampleOrgType: 'e.g. Federal/State Environmental Protection Agencies',
    responsibilities: [
      'Industrial effluent and chemical discharge oversight',
      'Air and wetland quality monitoring',
      'Environmental impact compliance inspections',
      'Hazardous substance control',
    ],
  },
  {
    id: 'auth-waste-mgmt',
    name: 'Waste Management Authorities',
    iconName: 'Truck',
    description: 'Public utility corporations overseeing commercial and domestic solid waste.',
    typicalJurisdiction: 'State / Metropolitan Area',
    sampleOrgType: 'e.g. State Waste Management Utilities & Refuse Boards',
    responsibilities: [
      'Clearance of unauthorised street and vacant plot dumps',
      'Municipal refuse transit transfer operations',
      'Landfill and recycling station management',
      'Commercial waste collection contractor coordination',
    ],
  },
  {
    id: 'auth-state-ministry',
    name: 'State Ministries of Environment',
    iconName: 'Landmark',
    description: 'Government ministries setting policy, primary drainage maintenance, and flood prevention.',
    typicalJurisdiction: 'State Government',
    sampleOrgType: 'e.g. State Ministries of Environment and Water Resources',
    responsibilities: [
      'Primary canal and arterial channel dredging',
      'Erosion control and flood mitigation engineering',
      'Urban ecological protection policy',
      'Inter-agency coordination during severe crises',
    ],
  },
  {
    id: 'auth-local-council',
    name: 'Local Government Councils',
    iconName: 'Users',
    description: 'Grassroots municipal councils managing neighborhood secondary drains and local sanitation.',
    typicalJurisdiction: 'Local Government Area (LGA)',
    sampleOrgType: 'e.g. LGA Environmental Health & Sanitation Departments',
    responsibilities: [
      'Street gutter desilting and neighborhood maintenance',
      'Market sanitation and communal health inspections',
      'Abatement notices for residential domestic nuisance',
      'Community sanitation day mobilization',
    ],
  },
];

export const AUTHORITY_DISCLAIMER =
  "Agency participation and routing are subject to confirmation and partnership. CivicAlert is an independent civic-tech platform and does not claim official endorsement, government mandate, or active contractual integration with any public agency unless explicitly stated in a published agreement.";


export const LEGAL_DISCLAIMER =
  "The information provided on this page is compiled strictly for public education and civic awareness. It does not constitute legal advice, official statutory interpretation, or representation of regulatory bodies. Penalties, enforcement guidelines, and statutory provisions are subject to amendment and judicial interpretation. Consult official gazettes or qualified legal practitioners for statutory inquiries.";

export interface LegalResource { id: string; title: string; jurisdiction: string; citation: string; topic: string; summary: string; citizenRightsAndDuties: string[]; officialSource: string; sourceUrl: string; verifiedOn: string; }
export const LEGAL_RESOURCES: LegalResource[] = [
  {
    id: 'law-nesrea-2007',
    title: 'National Environmental Standards and Regulations Enforcement Agency (NESREA) Act',
    jurisdiction: 'Federal Republic of Nigeria',
    citation: 'Act No. 25 of 2007 / LFN',
    topic: 'National Environmental Standards & Enforcement',
    summary: 'Establishes NESREA as the federal regulatory agency charged with enforcing compliance with environmental laws, biodiversity standards, environmental guidelines, and pollution abatement across Nigeria (excluding oil and gas sectors).',
    citizenRightsAndDuties: [
      'Citizens possess a civic duty to report unpermitted industrial chemical discharges and large-scale environmental degradation.',
      'Facilities must obtain requisite environmental impact documentation and submit to federal environmental audits.',
      'NESREA officials possess statutory powers to inspect premises and prohibit operations causing acute public hazards.',
    ],
    officialSource: 'Federal Ministry of Environment / NESREA Official Gazette',
    sourceUrl: 'https://lawsofnigeria.placng.org/laws/nesrea.pdf',
    verifiedOn: 'December 2026',
  },
  {
    id: 'law-lagos-empl-2017',
    title: 'Lagos State Environmental Management and Protection Law',
    jurisdiction: 'Lagos State',
    citation: 'Law No. 10 of 2017',
    topic: 'State Waste Management, Drainage & Sanitation',
    summary: 'Consolidates environmental sanitation, waste management under LAWMA, and water drainage infrastructure in Lagos State. Prohibits blocking of public waterways, open refuse burning, and improper discharge into tertiary street drains.',
    citizenRightsAndDuties: [
      'Residents and commercial tenements are required to bag domestic solid waste and utilize licensed waste service operators.',
      'Prohibits dumping debris, plastic refuse, or builder waste into public drains, gutters, culverts, and lagoons.',
      'Empowers environmental health officers to serve abatement notices to property owners maintaining unsanitary conditions.',
    ],
    officialSource: 'Lagos State Environmental Management and Protection Law 2017 (full text via SabiLaw)',
    sourceUrl: 'https://sabilaw.org/lagos-state-environmental-management-protection-law-2017/',
    verifiedOn: 'December 2026',
  },
  {
    id: 'law-harmful-waste-2004',
    title: 'Harmful Waste (Special Criminal Provisions, etc.) Act',
    jurisdiction: 'Federal Republic of Nigeria',
    citation: 'Cap. H1, Laws of the Federation of Nigeria (LFN) 2004',
    topic: 'Toxic and Hazardous Industrial Waste',
    summary: 'Enacted originally in response to the Koko toxic waste incident, this federal statute criminalizes the unauthorized importation, deposit, transport, or dumping of harmful toxic and biohazardous industrial waste on Nigerian soil or territorial waters.',
    citizenRightsAndDuties: [
      'Strict liability and stringent criminal sanctions for individuals or corporations involved in illicit toxic dumping.',
      'Obligation on maritime, transit, and customs operators to alert environmental authorities upon detection of contraband hazardous substances.',
      'Immediate reporting protocol to federal emergency and environmental task forces upon discovery of suspicious industrial drums or toxic leachates.',
    ],
    officialSource: 'Harmful Waste (Special Criminal Provisions, etc.) Act, Cap. H1 LFN 2004 (full text)',
    sourceUrl: 'https://djetlawyer.com/harmful-waste-special-criminal-provisions-etc-act/',
    verifiedOn: 'December 2026',
  },
  {
    id: 'law-sanitation-waste-reg-2009',
    title: 'National Environmental (Sanitation and Wastes Control) Regulations',
    jurisdiction: 'Federal Republic of Nigeria',
    citation: 'S.I. No. 28 of 2009 (under NESREA Act)',
    topic: 'Sanitation, Landfills & Effluent Standards',
    summary: 'Provides detailed operational regulations governing domestic waste storage, hazardous hospital/clinical waste segregation, community clean-up procedures, and wastewater treatment prior to release into public drains.',
    citizenRightsAndDuties: [
      'Mandates separation of medical and hazardous infectious waste from municipal domestic garbage.',
      'Requires market unions, shopping plazas, and transport depots to maintain adequate sanitation facilities.',
      'Outlaws direct pumping of raw sewage or septage into street gutters or roadside waterways.',
    ],
    officialSource: 'Federal Republic of Nigeria Official Gazette No. 60, S.I. No. 28 of 2009 (NESREA PDF)',
    sourceUrl: 'https://nesrea.gov.ng/wp-content/uploads/2025/05/Sanitation_and_Wastes_Control_Regulations-2009.pdf',
    verifiedOn: 'December 2026',
  },
  {
    id: 'law-rivers-env-2012',
    title: 'Rivers State Waste Management Agency Law',
    jurisdiction: 'Rivers State',
    citation: 'Rivers State Law No. 2 of 2014',
    topic: 'Metropolitan Waste and Estuary Protection',
    summary: 'Regulates waste management operations, drainage protection, and commercial environmental compliance across Port Harcourt metropolitan area and local government councils throughout Rivers State.',
    citizenRightsAndDuties: [
      'Residents are required to observe designated waste disposal receptacles and municipal collection timeframes.',
      'Strict prohibition against discharging chemical lubricants, spent motor engine oil, or industrial effluent into community creeks and storm drains.',
      'Provides procedures for submitting community environmental complaints to the state regulatory agency.',
    ],
    officialSource: 'Rivers State Waste Management Agency (RIWAMA) — primary gazette text not publicly linked; summary pending legal review',
    sourceUrl: 'https://en.wikipedia.org/wiki/Rivers_State_Waste_Management_Agency',
    verifiedOn: 'December 2026',
  },
];
