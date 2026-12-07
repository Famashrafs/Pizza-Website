import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getOrderForUser,
  getGuestOrder,
  subscribeCustomerOrders,
} from '../services/orderService';
import { normalizeOrderStatus } from '../config/orderStatus';

// Statuses worth refreshing for; a delivered/cancelled order stops polling.
const ACTIVE_STATUSES = new Set([
  'placed',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'ready',
]);

// Guests have no account-backed subscription, so their tracking page polls the
// token-verified lookup while the order is still moving.
const GUEST_REFRESH_MS = 15000;

// Live order tracking for one order.
//
// Two credentials can open an order:
//   - a signed-in owner (`uid`): read through the ownership path and kept live
//     with a customer-scoped subscription;
//   - a guest (`guestToken`): the high-entropy token the checkout response
//     delivered once, verified server-side by `getGuestOrder`.
//
// With neither, the page must not pretend the order is missing: `unauthorized`
// tells the caller to ask for a sign-in instead of showing "not found".
export function useOrder(id, uid, guestToken = null) {
  const [state, setState] = useState({
    status: 'loading',
    order: null,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const pollRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const stopPolling = () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };

    const load = async () => {
      try {
        let order = null;
        if (uid) {
          order = await getOrderForUser(id, uid);
        } else if (guestToken) {
          order = await getGuestOrder(id, guestToken);
        } else {
          if (cancelled) return;
          setState({ status: 'unauthorized', order: null, error: null });
          return;
        }
        if (cancelled) return;
        setState({
          status: order ? 'success' : 'notfound',
          order,
          error: null,
        });
        if (order && !ACTIVE_STATUSES.has(normalizeOrderStatus(order.orderStatus))) {
          stopPolling();
        }
      } catch (err) {
        if (cancelled) return;
        stopPolling();
        setState({
          status: 'error',
          order: null,
          error: 'We could not load this order. Please try again.',
        });
      }
    };

    stopPolling();
    setState((prev) => ({ ...prev, status: 'loading' }));
    load();

    const unsubscribe = uid
      ? subscribeCustomerOrders(load, { customerId: uid })
      : null;
    if (!uid && guestToken) {
      pollRef.current = setInterval(load, GUEST_REFRESH_MS);
    }

    return () => {
      cancelled = true;
      stopPolling();
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [id, uid, guestToken, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { ...state, reload };
}

export default useOrder;
