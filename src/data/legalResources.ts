import { LegalResource } from '../types';

export const LEGAL_DISCLAIMER = 
  "The information provided on this page is compiled strictly for public education and civic awareness. It does not constitute legal advice, official statutory interpretation, or representation of regulatory bodies. Penalties, enforcement guidelines, and statutory provisions are subject to amendment and judicial interpretation. Consult official gazettes or qualified legal practitioners for statutory inquiries.";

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
    sourceUrl: 'https://nesrea.gov.ng',
    verifiedOn: 'October 2026',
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
    officialSource: 'Lagos State Ministry of the Environment and Water Resources',
    sourceUrl: 'https://moelagos.gov.ng',
    verifiedOn: 'October 2026',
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
    officialSource: 'National Assembly of Nigeria / Federal Ministry of Justice',
    sourceUrl: 'https://justice.gov.ng',
    verifiedOn: 'October 2026',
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
    officialSource: 'Federal Republic of Nigeria Official Gazette / NESREA',
    sourceUrl: 'https://nesrea.gov.ng',
    verifiedOn: 'October 2026',
  },
  {
    id: 'law-rivers-env-2012',
    title: 'Rivers State Environmental Protection and Waste Management Law',
    jurisdiction: 'Rivers State',
    citation: 'Rivers State Law No. 2 of 2012',
    topic: 'Metropolitan Waste and Estuary Protection',
    summary: 'Regulates waste management operations, drainage protection, and commercial environmental compliance across Port Harcourt metropolitan area and local government councils throughout Rivers State.',
    citizenRightsAndDuties: [
      'Residents are required to observe designated waste disposal receptacles and municipal collection timeframes.',
      'Strict prohibition against discharging chemical lubricants, spent motor engine oil, or industrial effluent into community creeks and storm drains.',
      'Provides procedures for submitting community environmental complaints to the state regulatory agency.',
    ],
    officialSource: 'Rivers State Waste Management Agency (RIWAMA)',
    sourceUrl: 'https://riversstate.gov.ng',
    verifiedOn: 'October 2026',
  },
];
