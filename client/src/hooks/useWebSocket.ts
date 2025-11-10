import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

type WebSocketMessage = {
  type: 'connected' | 'data_updated';
  resource?: 'vehicles' | 'categories' | 'tyres' | 'batteries' | 'maintenance' | 'service_records' | 'sites';
  siteId?: string;
  action?: 'create' | 'update' | 'delete';
  id?: string;
  userId?: string;
  role?: string;
};

export function useWebSocket() {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectDelay = 30000; // 30 seconds max
  const baseDelay = 1000; // Start with 1 second

  const connect = useCallback(() => {
    // Don't connect if already connected or connecting
    if (wsRef.current?.readyState === WebSocket.OPEN || 
        wsRef.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    console.log('[WebSocket] Connecting to:', wsUrl);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WebSocket] Connected');
      reconnectAttemptsRef.current = 0;
      
      // Revalidate all queries on reconnect to sync data
      queryClient.invalidateQueries();
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        
        if (message.type === 'connected') {
          console.log('[WebSocket] Session established:', message.userId);
          return;
        }

        if (message.type === 'data_updated') {
          console.log('[WebSocket] Data updated:', message.resource, message.action);
          
          // Invalidate relevant queries based on resource type
          switch (message.resource) {
            case 'vehicles':
              queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] });
              if (message.id) {
                queryClient.invalidateQueries({ queryKey: ['/api/vehicles', message.id] });
              }
              break;
            
            case 'categories':
              queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
              if (message.id) {
                queryClient.invalidateQueries({ queryKey: ['/api/categories', message.id] });
              }
              break;
            
            case 'tyres':
              queryClient.invalidateQueries({ queryKey: ['/api/tyres'] });
              queryClient.invalidateQueries({ queryKey: ['/api/tyres/stats'] });
              queryClient.invalidateQueries({ queryKey: ['/api/tyres/details'] });
              if (message.id) {
                queryClient.invalidateQueries({ queryKey: ['/api/tyres', message.id] });
              }
              break;
            
            case 'batteries':
              queryClient.invalidateQueries({ queryKey: ['/api/batteries'] });
              queryClient.invalidateQueries({ queryKey: ['/api/batteries/stats'] });
              queryClient.invalidateQueries({ queryKey: ['/api/batteries/details'] });
              if (message.id) {
                queryClient.invalidateQueries({ queryKey: ['/api/batteries', message.id] });
              }
              break;
            
            case 'maintenance':
              queryClient.invalidateQueries({ queryKey: ['/api/maintenance'] });
              queryClient.invalidateQueries({ queryKey: ['/api/maintenance/analytics'] });
              if (message.id) {
                queryClient.invalidateQueries({ queryKey: ['/api/maintenance', message.id] });
              }
              break;
            
            case 'service_records':
              queryClient.invalidateQueries({ queryKey: ['/api/service-records'] });
              if (message.id) {
                queryClient.invalidateQueries({ queryKey: ['/api/service-records', message.id] });
              }
              break;
            
            case 'sites':
              queryClient.invalidateQueries({ queryKey: ['/api/sites'] });
              break;
          }
        }
      } catch (error) {
        console.error('[WebSocket] Error parsing message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('[WebSocket] Error:', error);
    };

    ws.onclose = () => {
      console.log('[WebSocket] Disconnected');
      wsRef.current = null;
      
      // Exponential backoff for reconnection
      const delay = Math.min(
        baseDelay * Math.pow(2, reconnectAttemptsRef.current),
        maxReconnectDelay
      );
      
      console.log(`[WebSocket] Reconnecting in ${delay}ms (attempt ${reconnectAttemptsRef.current + 1})`);
      
      reconnectTimeoutRef.current = setTimeout(() => {
        reconnectAttemptsRef.current++;
        connect();
      }, delay);
    };
  }, [queryClient]);

  useEffect(() => {
    // Connect on mount
    connect();

    // Cleanup on unmount
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { connected: wsRef.current?.readyState === WebSocket.OPEN };
}
