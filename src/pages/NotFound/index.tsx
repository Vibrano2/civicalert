import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { CivicAlertPinIcon } from '../../components/common/CivicAlertLogo';
import { ArrowLeft, Home, Search } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="py-20 lg:py-32 bg-slate-50 min-h-screen flex items-center justify-center">
      <div className="max-w-md mx-auto px-4 text-center space-y-6">
        <CivicAlertPinIcon size={64} variant="green" className="mx-auto" />
        
        <div className="space-y-2">
          <span className="text-xs font-mono font-bold text-[#0B7A3E] uppercase tracking-wider">
            Error 404
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747]">
            Page Not Found
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            The page you are looking for does not exist or may have been relocated.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link to="/" className="w-full sm:w-auto">
            <Button variant="primary" size="md" className="w-full sm:w-auto font-bold" leftIcon={<Home className="w-4 h-4" />}>
              Back to Home
            </Button>
          </Link>
          <Link to="/reports" className="w-full sm:w-auto">
            <Button variant="outline" size="md" className="w-full sm:w-auto" leftIcon={<Search className="w-4 h-4" />}>
              Browse Reports
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
