import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { App } from '../app/App';

describe('Navigation and Route Handling', () => {
  it('renders desktop navigation links in Header', () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );

    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('How it Works')).toBeInTheDocument();
    expect(screen.getByText('Public Reports')).toBeInTheDocument();
    expect(screen.getByText('Track Report')).toBeInTheDocument();
    expect(screen.getByText('For Authorities')).toBeInTheDocument();
    expect(screen.getByText('Know the Law')).toBeInTheDocument();
    expect(screen.getByText('About')).toBeInTheDocument();
  });

  it('toggles mobile menu on hamburger button click', () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );

    const menuBtn = screen.getByLabelText(/open main menu/i);
    expect(menuBtn).toBeInTheDocument();

    fireEvent.click(menuBtn);
    expect(screen.getByLabelText(/close main menu/i)).toBeInTheDocument();
  });

  it('renders 404 NotFound page on invalid route', async () => {
    render(
      <MemoryRouter initialEntries={['/invalid-non-existent-route']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Page Not Found/i)).toBeInTheDocument();
    expect(screen.getByText(/Error 404/i)).toBeInTheDocument();
    expect(screen.getByText(/Back to Home/i)).toBeInTheDocument();
  });

  it('renders internal pages for all primary routes and aliases', async () => {
    const routeChecks: { route: string; expectedText: RegExp | string }[] = [
      { route: '/about', expectedText: /Cleaner Communities\. Safer Nigeria\./i },
      { route: '/know-the-law', expectedText: /Environmental Rights & Responsibilities/i },
      { route: '/privacy', expectedText: /Privacy Policy & Data Protection/i },
      { route: '/terms', expectedText: /Terms of Service/i },
      { route: '/contact', expectedText: /Contact CivicAlert/i },
      { route: '/authorities', expectedText: /Civic Intelligence For Public Authorities/i },
      { route: '/for-authorities', expectedText: /Civic Intelligence For Public Authorities/i },
      { route: '/pilot-request', expectedText: /Request an Operational Agency Pilot/i },
      { route: '/request-pilot', expectedText: /Request an Operational Agency Pilot/i },
    ];

    for (const { route, expectedText } of routeChecks) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[route]}>
          <App />
        </MemoryRouter>
      );
      expect((await screen.findAllByText(expectedText))[0]).toBeInTheDocument();
      unmount();
    }
  });
});
