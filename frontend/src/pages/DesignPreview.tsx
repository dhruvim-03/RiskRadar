import React, { useState } from 'react';
import {
  Check,
  Database,
  Laptop,
  Moon,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Pagination,
  ProgressBar,
  RiskBadge,
  Select,
  SkeletonCard,
  SkeletonTable,
  SkeletonText,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  useToast,
  type SortDirection,
} from '../components/ui';

const sampleTransactions = [
  {
    id: 'TXN-984120',
    account: 'acct_4821_eu',
    amount: '$4,280.00',
    score: 94,
    tier: 'CRITICAL',
    time: '14:02:18 UTC',
  },
  {
    id: 'TXN-984119',
    account: 'acct_1093_us',
    amount: '$1,120.50',
    score: 76,
    tier: 'HIGH',
    time: '13:59:41 UTC',
  },
  {
    id: 'TXN-984118',
    account: 'acct_7740_ap',
    amount: '$349.99',
    score: 48,
    tier: 'MEDIUM',
    time: '13:55:04 UTC',
  },
  {
    id: 'TXN-984117',
    account: 'acct_3319_us',
    amount: '$62.10',
    score: 11,
    tier: 'LOW',
    time: '13:51:29 UTC',
  },
];

const ThemeShowcasePanel: React.FC<{
  mode: 'light' | 'dark';
  onOpenModal: () => void;
  onOpenDrawer: () => void;
}> = ({ mode, onOpenModal, onOpenDrawer }) => {
  const { toast } = useToast();
  const [searchValue, setSearchValue] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [page, setPage] = useState(2);
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const sortedRows = [...sampleTransactions].sort((a, b) =>
    sortDir === 'asc' ? a.score - b.score : b.score - a.score
  );

  return (
    <section
      aria-label={`${mode} theme preview`}
      className={`${mode} rounded-xl border border-border bg-background text-text p-5 sm:p-6 space-y-6 shadow-sm`}
    >
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-md bg-primary-subtle text-primary">
            {mode === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </span>
          <div>
            <h2 className="text-base font-semibold capitalize text-text">{mode} Theme</h2>
            <p className="text-xs text-muted">Scoped token preview</p>
          </div>
        </div>
        <Badge variant="primary" dot>
          Active Tokens
        </Badge>
      </div>

      {/* Risk Tiers & Badges */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Badges & Risk Tiers
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge riskTier="LOW" />
          <RiskBadge riskTier="MEDIUM" />
          <RiskBadge riskTier="HIGH" />
          <RiskBadge riskTier="CRITICAL" />
          <Badge variant="neutral">ANALYST</Badge>
          <Badge variant="primary">v2.4.1</Badge>
        </div>
      </div>

      {/* Buttons */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Buttons
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm">
            Primary
          </Button>
          <Button variant="secondary" size="sm">
            Secondary
          </Button>
          <Button variant="outline" size="sm">
            Outline
          </Button>
          <Button variant="ghost" size="sm">
            Ghost
          </Button>
          <Button variant="danger" size="sm">
            Flag Fraud
          </Button>
          <Button variant="primary" size="sm" loading loadingText="Scoring" />
        </div>
      </div>

      {/* Inputs & Select */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Transaction Ref"
          placeholder="TXN-984120"
          monospace
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
          hint="Case-insensitive lookup"
        />
        <Select
          label="Risk Tier"
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          options={[
            { label: 'All Tiers', value: 'ALL' },
            { label: 'Low', value: 'LOW' },
            { label: 'Medium', value: 'MEDIUM' },
            { label: 'High', value: 'HIGH' },
            { label: 'Critical', value: 'CRITICAL' },
          ]}
        />
        <Input
          label="Validation Error Example"
          defaultValue="invalid-id"
          error="Must match TXN-###### format"
        />
        <div className="flex items-end gap-2 pb-1">
          <Tooltip content="Opens an accessible confirmation modal" placement="top">
            <Button variant="outline" size="sm" onClick={onOpenModal}>
              Open Modal
            </Button>
          </Tooltip>
          <Tooltip content="Opens a slide-over detail drawer" placement="top">
            <Button variant="outline" size="sm" onClick={onOpenDrawer}>
              Open Drawer
            </Button>
          </Tooltip>
        </div>
      </div>

      {/* Cards & Progress */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card interactive>
          <CardHeader>
            <CardTitle>Flagged Volume</CardTitle>
            <CardDescription>Last 24h scoring window</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-2xl font-bold font-mono tabular-nums text-text">
              $142,890.40
            </div>
            <ProgressBar value={76} variant="high" label="Alert Threshold" showValue />
          </CardContent>
          <CardFooter className="text-xs text-muted">
            <span>Model xgb-v2.4</span>
            <span className="font-mono text-risk-high">0.76 score</span>
          </CardFooter>
        </Card>

        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Feature Drift PSI</CardTitle>
            <CardDescription>Threshold 0.20 breached</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <ProgressBar value={18} variant="low" size="sm" label="amount_zscore" showValue />
            <ProgressBar value={54} variant="medium" size="sm" label="velocity_1h" showValue />
            <ProgressBar value={91} variant="critical" size="sm" label="geo_distance" showValue />
          </CardContent>
        </Card>
      </div>

      {/* Tabs & Toast Triggers */}
      <Tabs defaultValue="table">
        <TabsList>
          <TabsTrigger value="table">Transactions</TabsTrigger>
          <TabsTrigger value="states">States & Skeletons</TabsTrigger>
          <TabsTrigger value="toasts">Toasts</TabsTrigger>
        </TabsList>

        <TabsContent value="table" className="space-y-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ref</TableHead>
                <TableHead align="right">Amount</TableHead>
                <TableHead
                  align="right"
                  sortable
                  sortDirection={sortDir}
                  onSort={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
                >
                  Score
                </TableHead>
                <TableHead>Tier</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRows.map((row) => (
                <TableRow key={row.id} interactive>
                  <TableCell className="font-mono text-xs font-medium text-text">
                    {row.id}
                  </TableCell>
                  <TableCell align="right" numeric>
                    {row.amount}
                  </TableCell>
                  <TableCell align="right" numeric>
                    {(row.score / 100).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <RiskBadge riskTier={row.tier} size="sm" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination
            page={page}
            totalPages={12}
            totalItems={240}
            pageSize={20}
            onPageChange={setPage}
          />
        </TabsContent>

        <TabsContent value="states" className="space-y-3">
          <EmptyState
            compact
            title="No flagged transactions"
            description="All transactions in this window cleared threshold checks."
            actionLabel="Reset filters"
            onAction={() => toast({ title: 'Filters reset', variant: 'info' })}
          />
          <ErrorState
            compact
            title="Backend warming up"
            message="Render free-tier instances can take 2–3 minutes on cold start."
            onRetry={() => toast({ title: 'Retrying health check…', variant: 'info' })}
          />
          <SkeletonCard />
          <SkeletonTable rows={3} columns={4} />
        </TabsContent>

        <TabsContent value="toasts" className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({
                title: 'Health check queued',
                description: 'Waiting for Render instance response.',
                variant: 'info',
              })
            }
          >
            Info Toast
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({
                title: 'Feedback saved',
                description: 'Transaction marked as confirmed legitimate.',
                variant: 'success',
              })
            }
          >
            Success Toast
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({
                title: 'PSI Drift Warning',
                description: 'geo_distance exceeded 0.20 threshold.',
                variant: 'warning',
              })
            }
          >
            Warning Toast
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({
                title: 'Scoring Request Failed',
                description: 'Gateway timeout while waiting for model service.',
                variant: 'danger',
              })
            }
          >
            Danger Toast
          </Button>
        </TabsContent>
      </Tabs>
    </section>
  );
};

export const DesignPreview: React.FC = () => {
  const { theme, preference, setTheme } = useTheme();
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-text p-4 sm:p-8">
      <div className="max-w-[1600px] mx-auto space-y-8 animate-fade-in">
        {/* Header Bar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-2.5">
              <Badge variant="primary" size="sm">
                DEV ONLY
              </Badge>
              <span className="text-xs font-mono text-muted">/design-preview</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text mt-2">
              RiskRadar Design System
            </h1>
            <p className="text-sm text-muted mt-1">
              Tokens, typography, motion, and accessible UI primitives rendered side-by-side in Light &amp; Dark themes.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-surface border border-border rounded-lg p-1 self-start">
            <Button
              size="sm"
              variant={preference === 'light' ? 'primary' : 'ghost'}
              leftIcon={<Sun className="w-3.5 h-3.5" />}
              onClick={() => setTheme('light')}
            >
              Light
            </Button>
            <Button
              size="sm"
              variant={preference === 'dark' ? 'primary' : 'ghost'}
              leftIcon={<Moon className="w-3.5 h-3.5" />}
              onClick={() => setTheme('dark')}
            >
              Dark
            </Button>
            <Button
              size="sm"
              variant={preference === 'system' ? 'primary' : 'ghost'}
              leftIcon={<Laptop className="w-3.5 h-3.5" />}
              onClick={() => setTheme('system')}
            >
              System ({theme})
            </Button>
          </div>
        </header>

        {/* Foundations: Color Palette & Typography */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Color Tokens &amp; Semantic Risk Scale</CardTitle>
              <CardDescription>
                Deep navy/slate base, Indigo accent, and 4-tier fraud severity spectrum.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-md border border-risk-low-border bg-risk-low-bg">
                  <div className="w-6 h-6 rounded bg-risk-low mb-2" />
                  <p className="text-xs font-semibold text-risk-low">LOW</p>
                  <p className="text-2xs font-mono text-muted">Safe / Cleared</p>
                </div>
                <div className="p-3 rounded-md border border-risk-medium-border bg-risk-medium-bg">
                  <div className="w-6 h-6 rounded bg-risk-medium mb-2" />
                  <p className="text-xs font-semibold text-risk-medium">MEDIUM</p>
                  <p className="text-2xs font-mono text-muted">Monitor / Review</p>
                </div>
                <div className="p-3 rounded-md border border-risk-high-border bg-risk-high-bg">
                  <div className="w-6 h-6 rounded bg-risk-high mb-2" />
                  <p className="text-xs font-semibold text-risk-high">HIGH</p>
                  <p className="text-2xs font-mono text-muted">Step-up Auth</p>
                </div>
                <div className="p-3 rounded-md border border-risk-critical-border bg-risk-critical-bg">
                  <div className="w-6 h-6 rounded bg-risk-critical mb-2" />
                  <p className="text-xs font-semibold text-risk-critical">CRITICAL</p>
                  <p className="text-2xs font-mono text-muted">Block / Escalate</p>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-11 gap-1.5 pt-2">
                {[
                  ['50', 'bg-navy-50 text-navy-900'],
                  ['100', 'bg-navy-100 text-navy-900'],
                  ['200', 'bg-navy-200 text-navy-900'],
                  ['300', 'bg-navy-300 text-navy-900'],
                  ['400', 'bg-navy-400 text-white'],
                  ['500', 'bg-navy-500 text-white'],
                  ['600', 'bg-navy-600 text-white'],
                  ['700', 'bg-navy-700 text-white'],
                  ['800', 'bg-navy-800 text-white'],
                  ['900', 'bg-navy-900 text-white'],
                  ['950', 'bg-navy-950 text-white'],
                ].map(([shade, cls]) => (
                  <div key={shade} className={`rounded-md p-2 text-center font-mono text-2xs ${cls}`}>
                    {shade}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Typography</CardTitle>
              <CardDescription>Inter UI + JetBrains Mono numeric/IDs</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <span className="text-2xs uppercase tracking-wider text-muted">Heading / Sans</span>
                <p className="text-xl font-bold tracking-tight text-text">
                  Real-time Fraud Radar
                </p>
              </div>
              <div>
                <span className="text-2xs uppercase tracking-wider text-muted">Body / Sans</span>
                <p className="text-sm text-text-secondary">
                  SHAP feature attribution explains every risk score decision.
                </p>
              </div>
              <div className="pt-1 border-t border-border">
                <span className="text-2xs uppercase tracking-wider text-muted">
                  IDs &amp; Amounts / Mono Tabular
                </span>
                <div className="mt-1 space-y-1 font-mono tabular-nums text-sm">
                  <p className="text-text">TXN-2026-00984120</p>
                  <p className="text-text font-semibold">$12,480.95 USD</p>
                  <p className="text-risk-critical">p(fraud) = 0.9412</p>
                </div>
              </div>
              <div className="pt-2">
                <SkeletonText lines={2} />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Side-by-Side Light & Dark Mode Comparison */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          <ThemeShowcasePanel
            mode="light"
            onOpenModal={() => setModalOpen(true)}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
          <ThemeShowcasePanel
            mode="dark"
            onOpenModal={() => setModalOpen(true)}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        </div>
      </div>

      {/* Interactive Modal Demo */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Confirm Model Retrain"
        description="This triggers an asynchronous training job on the latest labeled feedback window."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              leftIcon={<Check className="w-4 h-4" />}
              onClick={() => {
                setModalOpen(false);
                toast({
                  title: 'Retrain job submitted',
                  description: 'Job ID: retrain-20261216-01',
                  variant: 'success',
                });
              }}
            >
              Start Retrain
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 rounded-md bg-surface-muted border border-border">
            <ShieldAlert className="w-5 h-5 text-risk-medium shrink-0 mt-0.5" />
            <p className="text-xs text-text-secondary leading-relaxed">
              Free-tier Render workers may take 2–3 minutes to warm up before training metrics stream back.
            </p>
          </div>
          <ProgressBar value={64} label="Training dataset readiness" showValue variant="primary" />
        </div>
      </Modal>

      {/* Interactive Drawer Demo */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Transaction Quick Inspect"
        description="TXN-984120 · acct_4821_eu"
        footer={
          <>
            <Button variant="outline" onClick={() => setDrawerOpen(false)}>
              Close
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDrawerOpen(false);
                toast({
                  title: 'Marked as Fraud',
                  description: 'Analyst feedback recorded for TXN-984120.',
                  variant: 'warning',
                });
              }}
            >
              Confirm Fraud
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted uppercase tracking-wider">Risk Assessment</span>
            <RiskBadge riskTier="CRITICAL" size="lg" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Card padding="sm">
              <span className="text-2xs text-muted uppercase">Amount</span>
              <p className="text-lg font-mono font-semibold tabular-nums text-text mt-0.5">
                $4,280.00
              </p>
            </Card>
            <Card padding="sm">
              <span className="text-2xs text-muted uppercase">Fraud Prob</span>
              <p className="text-lg font-mono font-semibold tabular-nums text-risk-critical mt-0.5">
                94.1%
              </p>
            </Card>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Top SHAP Drivers
            </h4>
            <ProgressBar value={88} variant="critical" size="sm" label="geo_distance_km (+0.42)" showValue />
            <ProgressBar value={67} variant="high" size="sm" label="velocity_1h (+0.29)" showValue />
            <ProgressBar value={42} variant="medium" size="sm" label="new_device_flag (+0.15)" showValue />
          </div>

          <div className="flex items-center gap-2 text-xs text-muted pt-2 border-t border-border">
            <Database className="w-3.5 h-3.5" />
            <span>Scored by model</span>
            <span className="font-mono text-text">xgb-fraud-v2.4.1</span>
          </div>
        </div>
      </Drawer>
    </div>
  );
};
