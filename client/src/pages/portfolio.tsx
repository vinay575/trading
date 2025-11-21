import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { GlassCard } from "@/components/GlassCard";
import { PriceDisplay } from "@/components/PriceDisplay";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, PieChart } from "lucide-react";

export default function Portfolio() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const mockHoldings = [
    { symbol: "BTC", name: "Bitcoin", quantity: 1.25, avgPrice: 62000, currentPrice: 67234.50, value: 84043.12, pnl: 6554.12, pnlPercent: 8.43 },
    { symbol: "ETH", name: "Ethereum", quantity: 12.5, avgPrice: 3200, currentPrice: 3567.89, value: 44598.62, pnl: 4598.62, pnlPercent: 11.5 },
    { symbol: "AAPL", name: "Apple", quantity: 50, avgPrice: 170, currentPrice: 178.34, value: 8917, pnl: 417, pnlPercent: 4.9 },
  ];

  const mockTransactions = [
    { date: "2026-01-18", type: "Buy", symbol: "BTC", quantity: 0.5, price: 65000, total: 32500 },
    { date: "2026-01-17", type: "Sell", symbol: "ETH", quantity: 2, price: 3500, total: 7000 },
    { date: "2026-01-16", type: "Buy", symbol: "AAPL", quantity: 25, price: 175, total: 4375 },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-primary text-xl font-condensed">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-condensed font-bold mb-2" data-testid="text-portfolio-title">Portfolio</h1>
          <p className="text-muted-foreground">Track your assets and performance</p>
        </div>
        <Button className="gap-2" data-testid="button-export">
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="p-6" glow>
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Total Value</h3>
          <div className="text-3xl font-condensed font-bold mb-2" data-testid="text-total-value">
            $137,558.74
          </div>
          <PriceDisplay value={0} change={11569.74} changePercent={9.19} currency="" size="sm" />
        </GlassCard>

        <GlassCard className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Total P&L</h3>
          <div className="text-3xl font-condensed font-bold text-gain mb-2" data-testid="text-total-pnl">
            +$11,569.74
          </div>
          <div className="text-sm text-muted-foreground">+9.19% all time</div>
        </GlassCard>

        <GlassCard className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Total Assets</h3>
          <div className="text-3xl font-condensed font-bold mb-2" data-testid="text-total-assets">
            3
          </div>
          <div className="text-sm text-muted-foreground">Across 2 asset classes</div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="backdrop-blur-sm bg-card/40">
            <CardHeader>
              <CardTitle className="font-condensed">Holdings</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Asset</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Avg Price</TableHead>
                    <TableHead className="text-right">Current Price</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead className="text-right">P&L</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockHoldings.map((holding) => (
                    <TableRow key={holding.symbol} data-testid={`holding-row-${holding.symbol}`}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{holding.symbol}</div>
                          <div className="text-xs text-muted-foreground">{holding.name}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">{holding.quantity}</TableCell>
                      <TableCell className="text-right font-mono">${holding.avgPrice.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono">${holding.currentPrice.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono">${holding.value.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <div className={holding.pnl >= 0 ? "text-gain" : "text-loss"}>
                          <div className="font-mono">${holding.pnl.toLocaleString()}</div>
                          <div className="text-xs">({holding.pnlPercent >= 0 ? "+" : ""}{holding.pnlPercent}%)</div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-sm bg-card/40">
            <CardHeader>
              <CardTitle className="font-condensed">Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Symbol</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockTransactions.map((tx, i) => (
                    <TableRow key={i} data-testid={`transaction-row-${i}`}>
                      <TableCell className="text-sm">{tx.date}</TableCell>
                      <TableCell>
                        <Badge variant={tx.type === "Buy" ? "default" : "secondary"}>
                          {tx.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{tx.symbol}</TableCell>
                      <TableCell className="text-right font-mono">{tx.quantity}</TableCell>
                      <TableCell className="text-right font-mono">${tx.price.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono">${tx.total.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <GlassCard className="p-6" neonBorder>
            <div className="flex items-center gap-2 mb-6">
              <PieChart className="w-5 h-5 text-primary" />
              <h3 className="font-condensed font-semibold">Asset Allocation</h3>
            </div>
            <div className="space-y-4">
              {mockHoldings.map((holding) => {
                const percentage = (holding.value / mockHoldings.reduce((sum, h) => sum + h.value, 0) * 100).toFixed(1);
                return (
                  <div key={holding.symbol} data-testid={`allocation-${holding.symbol}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{holding.symbol}</span>
                      <span className="text-sm text-muted-foreground">{percentage}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-orange"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          <Card className="backdrop-blur-sm bg-card/40 p-6">
            <h3 className="font-condensed font-semibold text-sm mb-4">Performance</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">24h Change</span>
                <span className="text-gain">+$2,345.67</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">7d Change</span>
                <span className="text-gain">+$8,234.12</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">30d Change</span>
                <span className="text-gain">+$11,569.74</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
