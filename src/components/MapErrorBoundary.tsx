'use client';

import { Component, useSyncExternalStore, type ReactNode } from 'react';

// Google calls window.gm_authFailure when it refuses to serve maps to this page
// (key not allowed for the address, billing problem, expired key). It shuts the
// map down at that point, and touching the markers afterwards throws. A refusal
// applies to the whole page load, so it is remembered rather than kept per map.
let rejected = false;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  (window as Window & { gm_authFailure?: () => void }).gm_authFailure = () => {
    rejected = true;
    listeners.forEach((notify) => notify());
  };
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

class Boundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Map failed:', error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Keeps a Google Maps failure inside the map box instead of taking down the page.
 *
 * On a refusal the map is removed straight away while the boundary stays mounted,
 * because errors thrown as the map is torn down are only caught by a boundary
 * that is still on the page.
 */
export default function MapErrorBoundary({
  fallback,
  children,
}: {
  fallback: ReactNode;
  children: ReactNode;
}) {
  const isRejected = useSyncExternalStore(
    subscribe,
    () => rejected,
    () => false
  );

  return <Boundary fallback={fallback}>{isRejected ? fallback : children}</Boundary>;
}
