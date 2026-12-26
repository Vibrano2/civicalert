import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { Footer } from '../components/layout/Footer';
import { LEGAL_RESOURCES } from '../data/legalResources';
import { reportService } from '../services/reportService';

describe('medium/low fixes', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="description" content="" />
      <meta property="og:title" content="" />
      <meta property="og:description" content="" />
      <meta property="og:url" content="" />
      <meta name="twitter:title" content="" />
      <meta name="twitter:description" content="" />
      <link rel="canonical" href="" />`;
    localStorage.clear();
  });

  it('sets per-route title, canonical and OG url', () => {
    render(
      <MemoryRouter initialEntries={['/know-the-law']}>
        <Routes>
          <Route
            path="/know-the-law"
            element={
              <Layout>
                <p>law</p>
              </Layout>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(document.title).toBe('Know the Law | CivicAlert');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://civicalert.site/know-the-law'
    );
    expect(
      document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')
    ).toBe('https://civicalert.site/know-the-law');
    expect(screen.getByText('Skip to main content')).toBeTruthy();
  });

  it('footer has exactly one Privacy/Terms pair and a dynamic year', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );
    expect(screen.getAllByRole('link', { name: /privacy/i })).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: /terms/i })).toHaveLength(1);
    expect(
      screen.getByText(new RegExp(`© ${new Date().getFullYear()} CivicAlert`))
    ).toBeTruthy();
  });

  it('legal sources link to statute texts, not agency homepages', () => {
    for (const r of LEGAL_RESOURCES) {
      expect(r.sourceUrl).not.toMatch(/^https:\/\/(nesrea|moelagos|justice|riversstate)\.gov\.ng\/?$/);
      expect(r.verifiedOn).toBe('December 2026');
    }
    const rivers = LEGAL_RESOURCES.find((r) => r.id === 'law-rivers-env-2012');
    expect(rivers?.citation).toContain('2014');
  });

  it('dead resetToDemo surface is gone', () => {
    expect((reportService as unknown as Record<string, unknown>).resetToDemo).toBeUndefined();
  });
});
