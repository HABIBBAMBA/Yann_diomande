/**
 * Utilitaires de physique fluide (Apple *Designing Fluid Interfaces*) :
 * - Aucune dépendance externe, synchronisé sur `requestAnimationFrame`
 * - Paramétré en `damping` (ratio d'amortissement) et `response` (secondes)
 * - Totalement interruptible : repart toujours de la valeur et de la vélocité courantes
 */

export function rubberband(
  overshoot: number,
  dimension: number,
  constant = 0.55
): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

export function projectMomentum(
  initialVelocityPerSec: number,
  decelerationRate = 0.996
): number {
  return ((initialVelocityPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

export interface SpringOptions {
  /** 1.0 = amortissement critique sans rebond ; ~0.8 = léger rebond si élan */
  dampingRatio?: number;
  /** Temps de réponse en secondes (ex: 0.35 = vif et fluide) */
  response?: number;
  epsilon?: number;
}

export class FluidSpring {
  public value: number;
  public velocity = 0;
  private target: number;
  private rafId: number | null = null;
  private lastTs = 0;
  private readonly onUpdate: (value: number) => void;
  private readonly onSettle?: (value: number) => void;

  constructor(
    initialValue: number,
    onUpdate: (value: number) => void,
    onSettle?: (value: number) => void
  ) {
    this.value = initialValue;
    this.target = initialValue;
    this.onUpdate = onUpdate;
    this.onSettle = onSettle;
  }

  public jumpTo(value: number, velocity = 0) {
    this.stop();
    this.value = value;
    this.target = value;
    this.velocity = velocity;
    this.onUpdate(value);
  }

  public animateTo(target: number, opts: SpringOptions = {}, initialVelocity?: number) {
    const dampingRatio = opts.dampingRatio ?? 1.0;
    const response = opts.response ?? 0.36;
    const epsilon = opts.epsilon ?? 0.04;

    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.jumpTo(target);
      this.onSettle?.(target);
      return;
    }

    this.target = target;
    if (typeof initialVelocity === 'number') {
      this.velocity = initialVelocity;
    }

    const omega = (2 * Math.PI) / Math.max(response, 0.05);
    const stiffness = omega * omega;
    const damping = 2 * dampingRatio * omega;

    const tick = (ts: number) => {
      const rawDt = this.lastTs === 0 ? 1 / 60 : (ts - this.lastTs) / 1000;
      const dt = Math.min(rawDt, 0.032);
      this.lastTs = ts;

      const force = -stiffness * (this.value - this.target) - damping * this.velocity;
      this.velocity += force * dt;
      this.value += this.velocity * dt;

      if (
        Math.abs(this.value - this.target) < epsilon &&
        Math.abs(this.velocity) < epsilon * 2
      ) {
        this.value = this.target;
        this.velocity = 0;
        this.rafId = null;
        this.lastTs = 0;
        this.onUpdate(this.target);
        this.onSettle?.(this.target);
        return;
      }

      this.onUpdate(this.value);
      this.rafId = requestAnimationFrame(tick);
    };

    if (this.rafId === null) {
      this.lastTs = 0;
      this.rafId = requestAnimationFrame(tick);
    }
  }

  public stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTs = 0;
  }
}
