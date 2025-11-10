import { Server as HttpServer, IncomingMessage } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { parse as parseCookie } from "cookie";
import { getSessionStore } from "./replitAuth";

export type BroadcastMessage = {
  type: 'data_updated';
  resource: 'vehicles' | 'categories' | 'tyres' | 'batteries' | 'maintenance' | 'service_records' | 'sites';
  siteId?: string;
  action: 'create' | 'update' | 'delete';
  id?: string;
};

type ClientMetadata = {
  ws: WebSocket;
  userId: string;
  role: 'owner' | 'user';
  allowedSiteIds: string[];
};

let wss: WebSocketServer | null = null;
const clients = new Map<WebSocket, ClientMetadata>();

export function setupWebSocket(server: HttpServer) {
  wss = new WebSocketServer({ 
    server, 
    path: '/ws',
    verifyClient: (info, callback) => {
      console.log('[WebSocket] Verifying client connection');
      
      // Parse session cookie to authenticate
      const cookies = info.req.headers.cookie;
      if (!cookies) {
        console.log('[WebSocket] No cookies found');
        callback(false, 401, 'Unauthorized');
        return;
      }

      const parsed = parseCookie(cookies);
      console.log('[WebSocket] Cookies parsed:', Object.keys(parsed));
      
      const sessionCookie = parsed['connect.sid'];
      if (!sessionCookie) {
        console.log('[WebSocket] No connect.sid cookie');
        callback(false, 401, 'Unauthorized');
        return;
      }
      
      const sessionId = sessionCookie.split('s:')[1]?.split('.')[0];
      if (!sessionId) {
        console.log('[WebSocket] Invalid session cookie format');
        callback(false, 401, 'Unauthorized');
        return;
      }

      console.log('[WebSocket] Session ID:', sessionId.substring(0, 10) + '...');

      // Verify session
      try {
        const sessionStore = getSessionStore();
        sessionStore.get(sessionId, (err: any, session: any) => {
          if (err) {
            console.error('[WebSocket] Session retrieval error:', err);
            callback(false, 401, 'Unauthorized');
            return;
          }
          
          if (!session) {
            console.log('[WebSocket] Session not found');
            callback(false, 401, 'Unauthorized');
            return;
          }
          
          if (!session.passport?.user) {
            console.log('[WebSocket] No user in session');
            callback(false, 401, 'Unauthorized');
            return;
          }
          
          console.log('[WebSocket] Session verified for user:', session.passport.user.email);
          
          // Store user data on the request for later retrieval
          (info.req as any).user = session.passport.user;
          callback(true);
        });
      } catch (error) {
        console.error('[WebSocket] Verification error:', error);
        callback(false, 500, 'Internal Server Error');
      }
    }
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const user = (req as any).user;
    
    if (!user) {
      ws.close(1008, 'Unauthorized');
      return;
    }

    const metadata: ClientMetadata = {
      ws,
      userId: user.id,
      role: user.role,
      allowedSiteIds: user.allowedSiteIds || [],
    };

    clients.set(ws, metadata);
    console.log(`[WebSocket] Client connected: ${user.email} (${user.role})`);

    ws.on('close', () => {
      console.log(`[WebSocket] Client disconnected: ${user.email}`);
      clients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('[WebSocket] Error:', error);
      clients.delete(ws);
    });

    // Send initial connection success message with user info
    ws.send(JSON.stringify({ 
      type: 'connected',
      userId: user.id,
      role: user.role 
    }));
  });

  console.log('[WebSocket] Server initialized with authentication');
  return wss;
}

export function broadcast(message: BroadcastMessage) {
  if (!wss) {
    console.warn('[WebSocket] Server not initialized');
    return;
  }

  const messageStr = JSON.stringify(message);
  let sent = 0;

  clients.forEach((metadata, client) => {
    if (client.readyState !== WebSocket.OPEN) {
      return;
    }

    // Site-scoped filtering
    if (message.siteId) {
      // Owners can see all sites, regular users only their allowed sites
      if (metadata.role !== 'owner' && !metadata.allowedSiteIds.includes(message.siteId)) {
        return;
      }
    }

    try {
      client.send(messageStr);
      sent++;
    } catch (error) {
      console.error('[WebSocket] Send error:', error);
      clients.delete(client);
    }
  });

  console.log(`[WebSocket] Broadcast ${message.type}:${message.resource}:${message.action} to ${sent}/${clients.size} clients`);
}
