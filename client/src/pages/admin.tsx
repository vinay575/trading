import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { GlassCard } from "@/components/GlassCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, FileCheck, TrendingUp, AlertCircle } from "lucide-react";

export default function Admin() {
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

  const mockUsers = [
    { id: "1", email: "user1@example.com", name: "Alice Johnson", kyc: "approved", balance: 125000, joined: "2026-01-10" },
    { id: "2", email: "user2@example.com", name: "Bob Smith", kyc: "pending", balance: 45000, joined: "2026-01-15" },
    { id: "3", email: "user3@example.com", name: "Carol White", kyc: "approved", balance: 89000, joined: "2026-01-12" },
  ];

  const mockKycQueue = [
    { id: "1", user: "Bob Smith", email: "user2@example.com", submitted: "2026-01-18 10:30", document: "Passport" },
    { id: "2", user: "David Lee", email: "user4@example.com", submitted: "2026-01-18 14:15", document: "Driver's License" },
  ];

  const mockTrades = [
    { id: "1", user: "Alice Johnson", symbol: "BTC/USD", type: "Buy", quantity: 0.5, price: 67000, time: "10:30:45" },
    { id: "2", user: "Carol White", symbol: "ETH/USD", type: "Sell", quantity: 2, price: 3500, time: "10:31:12" },
    { id: "3", user: "Alice Johnson", symbol: "AAPL", type: "Buy", quantity: 10, price: 178, time: "10:32:03" },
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
      <div>
        <h1 className="text-4xl font-condensed font-bold mb-2" data-testid="text-admin-title">Admin Dashboard</h1>
        <p className="text-muted-foreground">Platform oversight and management</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-muted-foreground">Total Users</h3>
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div className="text-3xl font-condensed font-bold" data-testid="text-total-users">
            1,247
          </div>
          <div className="text-sm text-gain mt-1">+23 this week</div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-muted-foreground">KYC Pending</h3>
            <FileCheck className="w-5 h-5 text-primary" />
          </div>
          <div className="text-3xl font-condensed font-bold" data-testid="text-kyc-pending">
            18
          </div>
          <div className="text-sm text-muted-foreground mt-1">Awaiting review</div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-muted-foreground">Daily Volume</h3>
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <div className="text-3xl font-condensed font-bold" data-testid="text-daily-volume">
            $24.5M
          </div>
          <div className="text-sm text-gain mt-1">+12.3% vs yesterday</div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-muted-foreground">Active Issues</h3>
            <AlertCircle className="w-5 h-5 text-primary" />
          </div>
          <div className="text-3xl font-condensed font-bold" data-testid="text-active-issues">
            3
          </div>
          <div className="text-sm text-muted-foreground mt-1">Support tickets</div>
        </GlassCard>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList>
          <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
          <TabsTrigger value="kyc" data-testid="tab-kyc">KYC Queue</TabsTrigger>
          <TabsTrigger value="trades" data-testid="tab-trades">Live Trades</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card className="backdrop-blur-sm bg-card/40">
            <CardHeader>
              <CardTitle className="font-condensed">User Management</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>KYC Status</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockUsers.map((user) => (
                    <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{user.name}</div>
                          <div className="text-xs text-muted-foreground">{user.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.kyc === "approved" ? "default" : "secondary"}>
                          {user.kyc}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        ${user.balance.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm">{user.joined}</TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" data-testid={`button-view-${user.id}`}>
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kyc">
          <Card className="backdrop-blur-sm bg-card/40">
            <CardHeader>
              <CardTitle className="font-condensed">KYC Review Queue</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Document</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockKycQueue.map((kyc) => (
                    <TableRow key={kyc.id} data-testid={`kyc-row-${kyc.id}`}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{kyc.user}</div>
                          <div className="text-xs text-muted-foreground">{kyc.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>{kyc.document}</TableCell>
                      <TableCell className="text-sm">{kyc.submitted}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" data-testid={`button-approve-${kyc.id}`}>
                            Approve
                          </Button>
                          <Button variant="outline" size="sm" data-testid={`button-reject-${kyc.id}`}>
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trades">
          <Card className="backdrop-blur-sm bg-card/40">
            <CardHeader>
              <CardTitle className="font-condensed">Live Trade Stream</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Symbol</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockTrades.map((trade) => (
                    <TableRow key={trade.id} data-testid={`trade-row-${trade.id}`}>
                      <TableCell className="text-sm font-mono">{trade.time}</TableCell>
                      <TableCell className="text-sm">{trade.user}</TableCell>
                      <TableCell className="font-medium">{trade.symbol}</TableCell>
                      <TableCell>
                        <Badge variant={trade.type === "Buy" ? "default" : "secondary"}>
                          {trade.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono">{trade.quantity}</TableCell>
                      <TableCell className="text-right font-mono">${trade.price.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
