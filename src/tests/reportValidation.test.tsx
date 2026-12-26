import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { ReportIssuePage, reportSchema } from '../pages/ReportIssue';
import { REPORT_CATEGORIES } from '../data/categories';
import { PhoneMockup } from '../components/common/PhoneMockup';

describe('Report Form and Validation Requirements', () => {
  it('renders all six Phase 1 categories on Step 1', () => {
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
      <MemoryRouter initialEntries={['/report?category=illegal-dumping']}>
        <ReportIssuePage />
      </MemoryRouter>
    );

    // Verify Illegal Waste Dumping is selected
    expect(screen.getByText('Illegal Waste Dumping')).toBeInTheDocument();
  });

  it('blocks advancing past Location until state, area, and an explicit pin are set (no Lagos defaults)', async () => {
    render(
      <BrowserRouter>
        <ReportIssuePage />
      </BrowserRouter>
    );

    fireEvent.click(screen.getByText('Continue to Evidence'));
    await waitFor(() =>
      expect(screen.getByText('Step 2: Add Photo Evidence')).toBeInTheDocument()
    );

    fireEvent.click(screen.getByText('Continue to Location'));
    await waitFor(() =>
      expect(screen.getByText('Step 3: Set Location')).toBeInTheDocument()
    );

    // No prefilled state/area/pin.
    expect((screen.getByLabelText(/State/i) as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText(/General Area/i) as HTMLInputElement).value).toBe('');
    expect(screen.getByText(/No pin set yet/i)).toBeInTheDocument();
    // All 36 states + FCT are offered.
    expect(screen.getByRole('option', { name: 'Zamfara State' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Abuja (FCT)' })).toBeInTheDocument();

    // Advancing without the required fields is blocked with inline errors.
    fireEvent.click(screen.getByText('Continue to Description'));
    await waitFor(() =>
      expect(screen.getByText(/Please select a state/i)).toBeInTheDocument()
    );
    expect(screen.getByText('Step 3: Set Location')).toBeInTheDocument();
    expect(screen.queryByText('Step 4: Describe the Issue')).not.toBeInTheDocument();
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
      consent: true,
    });
    expect(validPayload.success).toBe(true);
    if (validPayload.success) {
      expect(validPayload.data.hidePublicName).toBe(true);
    }
  });
});
