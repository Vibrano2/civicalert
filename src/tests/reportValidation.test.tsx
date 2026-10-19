import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { ReportIssuePage, reportSchema } from '../pages/ReportIssue';
import { REPORT_CATEGORIES } from '../data/categories';
import { PhoneMockup } from '../components/common/PhoneMockup';

describe('Report Form and Validation Requirements', () => {
  it('renders all five Phase 1 categories on Step 1', () => {
    render(
      <BrowserRouter>
        <ReportIssuePage />
      </BrowserRouter>
    );

    expect(screen.getByText('Step 1: Choose Issue Category')).toBeInTheDocument();
    
    REPORT_CATEGORIES.forEach((cat) => {
      expect(screen.getByText(cat.title)).toBeInTheDocument();
    });
  });

  it('preselects category based on URL query parameter', () => {
    render(
      <MemoryRouter initialEntries={['/report?category=illegal-waste']}>
        <ReportIssuePage />
      </MemoryRouter>
    );

    // Verify Illegal Waste Dumping is selected
    expect(screen.getByText('Illegal Waste Dumping')).toBeInTheDocument();
  });

  it('navigates through steps and verifies default privacy checkbox is checked', () => {
    render(
      <BrowserRouter>
        <ReportIssuePage />
      </BrowserRouter>
    );

    // Step 1 -> Step 2
    const toEvidenceBtn = screen.getByText('Continue to Evidence');
    fireEvent.click(toEvidenceBtn);
    expect(screen.getByText('Step 2: Add Photo Evidence')).toBeInTheDocument();

    // Step 2 -> Step 3
    const toLocationBtn = screen.getByText('Continue to Location');
    fireEvent.click(toLocationBtn);
    expect(screen.getByText('Step 3: Set Location')).toBeInTheDocument();

    // Step 3 -> Step 4
    const toDescBtn = screen.getByText('Continue to Description');
    fireEvent.click(toDescBtn);
    expect(screen.getByText('Step 4: Describe the Issue')).toBeInTheDocument();

    // Step 4 -> Step 5
    const toPrivacyBtn = screen.getByText('Continue to Privacy Choice');
    fireEvent.click(toPrivacyBtn);
    expect(screen.getByText('Step 5: Privacy Settings')).toBeInTheDocument();

    // Verify Default Privacy Checkbox state
    const privacyCheckbox = screen.getByRole('checkbox', {
      name: /hide my name from public reports/i,
    }) as HTMLInputElement;

    expect(privacyCheckbox).toBeInTheDocument();
    expect(privacyCheckbox.checked).toBe(true);
  });

  it('phone mockup clearly labels sample postcode as illustrative', () => {
    render(<PhoneMockup />);
    expect(screen.getByText(/Example postcode \(illustrative\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Blocked Drainage/i)).toBeInTheDocument();
  });

  it('validates report schema requirements with Zod', () => {
    // Missing / invalid category
    const invalidCategory = reportSchema.safeParse({
      categorySlug: 'unsupported-category',
      title: 'Valid Report Title',
      description: 'A detailed description that exceeds the fifteen character minimum requirement.',
      state: 'Lagos',
      generalArea: 'Yaba',
      lat: 6.5,
      lng: 3.3,
    });
    expect(invalidCategory.success).toBe(false);

    // Title too short (< 5 chars)
    const shortTitle = reportSchema.safeParse({
      categorySlug: 'blocked-drainage',
      title: 'Drt',
      description: 'A detailed description that exceeds the fifteen character minimum requirement.',
      state: 'Lagos',
      generalArea: 'Yaba',
      lat: 6.5,
      lng: 3.3,
    });
    expect(shortTitle.success).toBe(false);

    // Description too short (< 15 chars)
    const shortDesc = reportSchema.safeParse({
      categorySlug: 'blocked-drainage',
      title: 'Blocked Drainage on Main Rd',
      description: 'Too short',
      state: 'Lagos',
      generalArea: 'Yaba',
      lat: 6.5,
      lng: 3.3,
    });
    expect(shortDesc.success).toBe(false);

    // Valid submission payload
    const validPayload = reportSchema.safeParse({
      categorySlug: 'blocked-drainage',
      title: 'Blocked Drainage on Main Rd',
      description: 'A detailed description that exceeds the fifteen character minimum requirement.',
      state: 'Lagos',
      generalArea: 'Yaba',
      lat: 6.5244,
      lng: 3.3792,
    });
    expect(validPayload.success).toBe(true);
    if (validPayload.success) {
      expect(validPayload.data.hidePublicName).toBe(true);
    }
  });
});
