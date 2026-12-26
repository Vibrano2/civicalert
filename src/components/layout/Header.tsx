import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { CivicAlertNavLogo } from '../common/CivicAlertLogo';
import { Button } from '../common/Button';
import { Menu, X, PlusCircle } from 'lucide-react';
import { useAuth } from '../../services/auth';
import { hasRole } from '../../services/apiClient';

export const Header: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Handle escape key to close menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  const { user } = useAuth();
  // Role-gated staff links only appear for signed-in accounts with the role.
  const staffLinks = [
    ...(hasRole(user, 'moderator', 'admin') ? [{ label: 'Moderation', to: '/moderation' }] : []),
    ...(hasRole(user, 'agency_officer') ? [{ label: 'Agency', to: '/agency' }] : []),
    ...(hasRole(user, 'admin') ? [{ label: 'Admin', to: '/admin' }] : []),
    ...(user ? [{ label: 'My Reports', to: '/my-reports' }] : []),
    ...(user ? [{ label: 'Notifications', to: '/notifications' }] : []),
    ...(user ? [] : [{ label: 'Register', to: '/register' }]),
    { label: user ? 'Account' : 'Sign in', to: '/login' },
  ];
  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'How it Works', to: '/#how-it-works' },
    { label: 'Public Reports', to: '/reports' },
    { label: 'Track Report', to: '/track' },
    { label: 'For Authorities', to: '/for-authorities' },
    { label: 'Know the Law', to: '/know-the-law' },
    { label: 'About', to: '/about' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-200 bg-white border-b ${
        isScrolled ? 'border-slate-200 shadow-sm' : 'border-slate-100'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div className="flex-shrink-0">
            <CivicAlertNavLogo />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1" aria-label="Main Navigation">
            {navLinks.map((link) => {
              const isAnchor = link.to.includes('#');
              if (isAnchor) {
                return (
                  <a
                    key={link.label}
                    href={link.to}
                    className="px-3.5 py-2 text-[15px] font-medium text-[#475569] hover:text-[#0F2747] hover:bg-slate-50 rounded-md transition-colors"
                  >
                    {link.label}
                  </a>
                );
              }
              return (
                <NavLink
                  key={link.label}
                  to={link.to}
                  className={({ isActive }) =>
                    `px-3.5 py-2 text-[15px] font-medium rounded-md transition-colors ${
                      isActive
                        ? 'text-[#0B7A3E] bg-[#E8F5EC] font-semibold'
                        : 'text-[#475569] hover:text-[#0F2747] hover:bg-slate-50'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              );
            })}
            {staffLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `px-3.5 py-2 text-[15px] font-medium rounded-md transition-colors ${
                    isActive
                      ? 'text-[#0B7A3E] bg-[#E8F5EC] font-semibold'
                      : 'text-[#475569] hover:text-[#0F2747] hover:bg-slate-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Primary CTA (Desktop) */}
          <div className="hidden lg:flex items-center">
            <Link to="/report">
              <Button
                variant="primary"
                size="md"
                leftIcon={<PlusCircle className="w-4 h-4" />}
                className="font-semibold shadow-sm"
              >
                Report an Issue
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="inline-flex items-center justify-center p-2.5 rounded-lg text-[#0F2747] hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px] min-w-[44px]"
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? 'Close main menu' : 'Open main menu'}
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Menu className="w-6 h-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-x-0 top-20 bottom-0 bg-black/40 z-50 backdrop-blur-xs"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="bg-white border-b border-slate-200 px-4 pt-3 pb-6 max-h-[calc(100vh-5rem)] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1 pb-4">
              {navLinks.map((link) => {
                const isAnchor = link.to.includes('#');
                if (isAnchor) {
                  return (
                    <a
                      key={link.label}
                      href={link.to}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-3 text-base font-medium text-[#475569] hover:text-[#0F2747] hover:bg-slate-50 rounded-lg min-h-[44px] flex items-center"
                    >
                      {link.label}
                    </a>
                  );
                }
                return (
                  <NavLink
                    key={link.label}
                    to={link.to}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `block px-4 py-3 text-base font-medium rounded-lg min-h-[44px] flex items-center ${
                        isActive
                          ? 'text-[#0B7A3E] bg-[#E8F5EC] font-semibold'
                          : 'text-[#475569] hover:text-[#0F2747] hover:bg-slate-50'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <Link to="/report" onClick={() => setIsMobileMenuOpen(false)} className="block w-full">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full justify-center"
                  leftIcon={<PlusCircle className="w-5 h-5" />}
                >
                  Report an Issue
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
