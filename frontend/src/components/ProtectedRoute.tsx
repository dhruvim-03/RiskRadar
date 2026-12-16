import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { Badge, Button, Card, CardContent } from './ui';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredRole }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-6">
        <Card variant="elevated" className="max-w-md w-full animate-scale-in">
          <CardContent className="p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-risk-critical-bg border border-risk-critical-border text-risk-critical flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <Badge variant="danger" size="sm" className="font-mono">
              403 · ACCESS RESTRICTED
            </Badge>
            <h2 className="text-xl font-bold text-text">No access to this area</h2>
            <p className="text-sm text-muted leading-relaxed">
              You do not have permission to view this administrative control surface. Only accounts with the{' '}
              <span className="font-mono font-semibold text-text">{requiredRole}</span> role can access it.
            </p>
            <div className="pt-2">
              <Link to="/dashboard">
                <Button variant="primary" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                  Return to Dashboard
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};
