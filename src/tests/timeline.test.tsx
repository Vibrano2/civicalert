import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StatusTimeline } from '../components/timeline/StatusTimeline';
import { INITIAL_DEMO_REPORTS } from '../data/demoReports';

describe('Accountability Timeline Component', () => {
  const sampleReport = INITIAL_DEMO_REPORTS[0];

  it('renders the report reference ID, category, and demo data badge', () => {
    render(<StatusTimeline report={sampleReport} />);

    expect(screen.getByText(sampleReport.publicId)).toBeInTheDocument();
    expect(screen.getByText(sampleReport.categoryTitle)).toBeInTheDocument();
    expect(screen.getAllByText(/Demo Data/i)[0]).toBeInTheDocument();
  });

  it('renders lifecycle milestone progression steps', () => {
    render(<StatusTimeline report={sampleReport} />);

    expect(screen.getAllByText('Submitted').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Under Review').length).toBeGreaterThan(0);
    expect(screen.getAllByText('In Progress').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Resolved').length).toBeGreaterThan(0);
  });

  it('displays chronological events with recorded actor attribution', () => {
    render(<StatusTimeline report={sampleReport} />);

    sampleReport.events.forEach((ev) => {
      expect(screen.getByText(ev.publicNote)).toBeInTheDocument();
      // Check that actor container has the label
      expect(screen.getAllByText(new RegExp(ev.actorLabel.slice(0, 15), 'i')).length).toBeGreaterThan(0);
    });
  });

  it('allows clicking Flag for Follow-up button', () => {
    render(<StatusTimeline report={sampleReport} interactiveFollowUp={true} />);

    const followUpBtn = screen.getByRole('button', { name: /flag for follow-up/i });
    expect(followUpBtn).toBeInTheDocument();

    fireEvent.click(followUpBtn);
    expect(followUpBtn).toBeDefined();
  });
});
