import React from 'react';
import { HeroSection } from './HeroSection';
import { CategoriesSection } from './CategoriesSection';
import { HowItWorksSection } from './HowItWorksSection';
import { AccountabilitySection } from './AccountabilitySection';
import { PublicStatsSection } from './PublicStatsSection';
import { AuthoritiesSection } from './AuthoritiesSection';
import { ForAuthoritiesSection } from './ForAuthoritiesSection';
import { KnowTheLawTeaser } from './KnowTheLawTeaser';
import { PrivacySection } from './PrivacySection';

export const HomePage: React.FC = () => {
  return (
    <div className="flex flex-col w-full">
      <HeroSection />
      <CategoriesSection />
      <HowItWorksSection />
      <AccountabilitySection />
      <PublicStatsSection />
      <AuthoritiesSection />
      <ForAuthoritiesSection />
      <KnowTheLawTeaser />
      <PrivacySection />
    </div>
  );
};
