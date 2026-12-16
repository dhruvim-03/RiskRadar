import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Radar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card, CardContent } from '../components/ui';

export const NotFound: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const targetPath = isAuthenticated ? '/dashboard' : '/login';
  const targetLabel = isAuthenticated ? 'Back to Dashboard' : 'Go to Sign In';

  return (
    <div className="min-h-screen bg-background text-text flex items-center justify-center p-4">
      <Card variant="elevated" className="max-w-md w-full animate-slide-up">
        <CardContent className="p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-subtle border border-primary/20 text-primary mx-auto">
            <Compass className="w-7 h-7" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <Badge variant="primary" size="sm" className="font-mono">
              404 · NOT FOUND
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-text">
              Route off the radar
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              The page you requested does not exist or may have been moved. Verify the URL or return to your workspace.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Link to={targetPath} className="w-full sm:w-auto">
              <Button variant="primary" fullWidth leftIcon={<ArrowLeft className="w-4 h-4" />}>
                {targetLabel}
              </Button>
            </Link>
            {isAuthenticated && (
              <Link to="/transactions" className="w-full sm:w-auto">
                <Button variant="outline" fullWidth leftIcon={<Radar className="w-4 h-4" />}>
                  View Transactions
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
