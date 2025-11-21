import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { setupEmailPasswordAuth, requireAuth } from "./auth";
import { insertKycDocumentSchema, insertWalletSchema, insertTransactionSchema, insertOrderSchema, insertWatchlistSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);
  setupEmailPasswordAuth(app);

  // Yahoo Finance proxy endpoints (to avoid CORS issues)
  app.get('/api/yahoo/quote/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1m&range=1d&includePrePost=false`;
      
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(response.status).json({ error: `Failed to fetch quote: ${response.status}` });
      }
      
      const data = await response.json();
      // Allow caching for a short time to reduce server load
      res.setHeader('Cache-Control', 'public, max-age=5');
      res.json(data);
    } catch (error: any) {
      console.error("Error fetching Yahoo Finance quote:", error);
      res.status(500).json({ error: error.message || "Failed to fetch quote" });
    }
  });

  app.get('/api/yahoo/candles/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const { interval = "1d", range = "1mo" } = req.query;
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=${interval}&range=${range}&includePrePost=false`;
      
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(response.status).json({ error: `Failed to fetch candles: ${response.status}` });
      }
      
      const data = await response.json();
      // Allow caching for a short time to reduce server load
      res.setHeader('Cache-Control', 'public, max-age=5');
      res.json(data);
    } catch (error: any) {
      console.error("Error fetching Yahoo Finance candles:", error);
      res.status(500).json({ error: error.message || "Failed to fetch candles" });
    }
  });

  app.get('/api/auth/user', async (req: any, res, next) => {
    const sessionUserId = (req.session as any).userId;
    
    if (sessionUserId) {
      try {
        const user = await storage.getUser(sessionUserId);
        if (user) {
          return res.json(user);
        }
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    }
    
    if (req.isAuthenticated && req.isAuthenticated() && req.user?.claims?.sub) {
      try {
        const userId = req.user.claims.sub;
        const user = await storage.getUser(userId);
        return res.json(user);
      } catch (error) {
        console.error("Error fetching user:", error);
        return res.status(500).json({ message: "Failed to fetch user" });
      }
    }
    
    return res.status(401).json({ message: "Unauthorized" });
  });

  const authMiddleware = (req: any, res: any, next: any) => {
    const sessionUserId = (req.session as any).userId;
    if (sessionUserId) {
      req.userId = sessionUserId;
      return next();
    }
    if (req.isAuthenticated && req.isAuthenticated() && req.user?.claims?.sub) {
      req.userId = req.user.claims.sub;
      return next();
    }
    return res.status(401).json({ message: "Unauthorized" });
  };

  const adminMiddleware = async (req: any, res: any, next: any) => {
    const sessionUserId = (req.session as any).userId;
    let userId = sessionUserId;
    
    if (!userId && req.isAuthenticated && req.isAuthenticated() && req.user?.claims?.sub) {
      userId = req.user.claims.sub;
    }
    
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    try {
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      req.userId = userId;
      req.user = user;
      return next();
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  };

  app.post('/api/kyc/upload', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const parsed = insertKycDocumentSchema.parse({
        ...req.body,
        userId,
      });
      const kycDoc = await storage.createKycDocument(parsed);
      res.json(kycDoc);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/kyc/status/:userId', authMiddleware, async (req: any, res) => {
    try {
      const docs = await storage.getKycDocumentsByUser(req.params.userId);
      res.json(docs);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post('/api/wallet/topup', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const { amount, method } = req.body;
      
      if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }
      
      let wallet = await storage.getWalletByUser(userId);
      
      if (!wallet) {
        wallet = await storage.createWallet({
          userId,
          balance: "0",
          currency: "USD",
        });
      }

      const transaction = await storage.createTransaction({
        walletId: wallet.id,
        type: "deposit",
        amount: amount.toString(),
        method: method || "upi",
        status: "completed",
      });

      const newBalance = (parseFloat(wallet.balance) + parseFloat(amount)).toString();
      const updatedWallet = await storage.updateWalletBalance(userId, newBalance);

      res.json({ transaction, wallet: updatedWallet });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post('/api/wallet/withdraw', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const { amount, method } = req.body;
      
      if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }
      
      const wallet = await storage.getWalletByUser(userId);
      
      if (!wallet) {
        return res.status(404).json({ message: "Wallet not found" });
      }

      if (parseFloat(wallet.balance) < parseFloat(amount)) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      const transaction = await storage.createTransaction({
        walletId: wallet.id,
        type: "withdrawal",
        amount: amount.toString(),
        method: method || "bank",
        status: "pending",
      });

      const newBalance = (parseFloat(wallet.balance) - parseFloat(amount)).toString();
      const updatedWallet = await storage.updateWalletBalance(userId, newBalance);

      res.json({ transaction, wallet: updatedWallet });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/wallet/ledger', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const wallet = await storage.getWalletByUser(userId);
      
      if (!wallet) {
        return res.json([]);
      }

      const transactions = await storage.getTransactionsByWallet(wallet.id);
      res.json(transactions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/market/:type/ticker', async (req, res) => {
    const symbol = req.query.symbol as string;
    res.json({
      symbol,
      price: 67234.50 + Math.random() * 100,
      change: Math.random() * 1000 - 500,
      changePercent: Math.random() * 5 - 2.5,
      volume: "34.2B",
      high24h: 68000,
      low24h: 66000,
    });
  });

  app.get('/api/market/:type/orderbook', async (req, res) => {
    const symbol = req.query.symbol as string;
    res.json({
      symbol,
      asks: Array.from({ length: 20 }, (_, i) => ({
        price: 67250 + i * 10,
        quantity: Math.random() * 2,
        total: Math.random() * 100000
      })),
      bids: Array.from({ length: 20 }, (_, i) => ({
        price: 67240 - i * 10,
        quantity: Math.random() * 2,
        total: Math.random() * 100000
      }))
    });
  });

  app.get('/api/market/:type/history', async (req, res) => {
    const symbol = req.query.symbol as string;
    const range = req.query.range as string;
    res.json({
      symbol,
      range,
      data: Array.from({ length: 100 }, (_, i) => ({
        timestamp: Date.now() - i * 60000,
        open: 67000 + Math.random() * 500,
        high: 67200 + Math.random() * 500,
        low: 66800 + Math.random() * 500,
        close: 67100 + Math.random() * 500,
        volume: Math.random() * 1000000,
      }))
    });
  });

  app.post('/api/trade/place-order', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const parsed = insertOrderSchema.parse({
        ...req.body,
        userId,
      });
      const order = await storage.createOrder(parsed);
      res.json(order);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post('/api/trade/cancel-order', authMiddleware, async (req: any, res) => {
    try {
      const order = await storage.updateOrderStatus(req.body.orderId, "cancelled");
      res.json(order);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/trade/orders', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const orders = await storage.getOrdersByUser(userId);
      res.json(orders);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/trade/trades', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const orders = await storage.getOrdersByUser(userId);
      const completedTrades = orders.filter(o => o.status === "filled");
      res.json(completedTrades);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/portfolio/holdings', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const holdings = await storage.getHoldingsByUser(userId);
      res.json(holdings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/watchlist', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const watchlist = await storage.getWatchlistByUser(userId);
      res.json(watchlist);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post('/api/watchlist/add', authMiddleware, async (req: any, res) => {
    try {
      const userId = req.userId;
      const parsed = insertWatchlistSchema.parse({
        ...req.body,
        userId,
      });
      const item = await storage.addToWatchlist(parsed);
      res.json(item);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete('/api/watchlist/:id', authMiddleware, async (req: any, res) => {
    try {
      await storage.removeFromWatchlist(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/admin/users', adminMiddleware, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post('/api/admin/users/:userId/role', adminMiddleware, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { role } = req.body;
      if (!['user', 'admin'].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      const updated = await storage.updateUserRole(userId, role);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/admin/kyc/all', adminMiddleware, async (req: any, res) => {
    try {
      const all = await storage.getAllKycDocuments();
      res.json(all);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post('/api/admin/kyc/action', adminMiddleware, async (req: any, res) => {
    try {
      const { kycId, action, reason } = req.body;
      const userId = req.userId;
      const status = action === "approve" ? "approved" : "rejected";
      const updated = await storage.updateKycStatus(kycId, status, userId, reason);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get('/api/admin/kyc/pending', adminMiddleware, async (req: any, res) => {
    try {
      const pending = await storage.getPendingKycDocuments();
      res.json(pending);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/admin/wallets', adminMiddleware, async (req: any, res) => {
    try {
      const wallets = await storage.getAllWallets();
      res.json(wallets);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/admin/transactions', adminMiddleware, async (req: any, res) => {
    try {
      const transactions = await storage.getAllTransactions();
      res.json(transactions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/admin/orders', adminMiddleware, async (req: any, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get('/api/admin/stats', adminMiddleware, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      const orders = await storage.getAllOrders();
      const transactions = await storage.getAllTransactions();
      const kycDocs = await storage.getAllKycDocuments();
      
      const stats = {
        totalUsers: users.length,
        totalOrders: orders.length,
        totalVolume: transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || "0"), 0),
        pendingKyc: kycDocs.filter(doc => doc.status === "pending").length,
      };
      
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);

  const marketWss = new WebSocketServer({ server: httpServer, path: '/ws/market' });
  const userWss = new WebSocketServer({ server: httpServer, path: '/ws/user' });

  marketWss.on('connection', (ws: WebSocket) => {
    console.log('Market WebSocket client connected');
    
    const interval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        const mockMarketData = {
          type: 'ticker',
          data: {
            symbol: 'BTC/USD',
            price: 67234.50 + Math.random() * 100 - 50,
            change: Math.random() * 1000 - 500,
            changePercent: Math.random() * 5 - 2.5,
            volume: "34.2B",
            timestamp: Date.now(),
          }
        };
        ws.send(JSON.stringify(mockMarketData));
      }
    }, 2000);

    ws.on('close', () => {
      console.log('Market WebSocket client disconnected');
      clearInterval(interval);
    });

    ws.on('error', (error) => {
      console.error('Market WebSocket error:', error);
      clearInterval(interval);
    });
  });

  userWss.on('connection', (ws: WebSocket) => {
    console.log('User WebSocket client connected');

    ws.on('message', (message: string) => {
      console.log('User WebSocket message received:', message);
    });

    ws.on('close', () => {
      console.log('User WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      console.error('User WebSocket error:', error);
    });
  });

  return httpServer;
}
