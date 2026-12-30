'use client';

import React, { useEffect, useState } from 'react';

/**
 * Détecte si WebGL est disponible et si l'utilisateur préfère un mouvement réduit.
 * Permet un basculement automatique propre vers le mode léger 2D.
 */
export function useCanRender3D(): { ready: boolean; enabled: boolean; reason: string | null } {
  const [state, setState] = useState<{ ready: boolean; enabled: boolean; reason: string | null }>({
    ready: false,
    enabled: false,
    reason: null,
  });

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setState({
        ready: true,
        enabled: false,
        reason: 'Mode léger 2D activé (prefers-reduced-motion).',
      });
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl');
      if (!gl) {
        setState({
          ready: true,
          enabled: false,
          reason: 'WebGL indisponible sur cet appareil — mode 2D activé.',
        });
        return;
      }
      setState({ ready: true, enabled: true, reason: null });
    } catch {
      setState({
        ready: true,
        enabled: false,
        reason: 'WebGL indisponible — mode 2D activé.',
      });
    }
  }, []);

  return state;
}

interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class SceneErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
