import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';
import PageLayout from '@/components/PageLayout';

const NotFound: React.FC = () => {
  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-24 text-center max-w-md">
        <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-foreground mb-2">404</h1>
        <p className="text-sm text-muted-foreground mb-6">
          This page does not exist. It may have been moved or the URL is incorrect.
        </p>
        <Link to="/" className="sol-btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </PageLayout>
  );
};

export default NotFound;
