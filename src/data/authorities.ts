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
