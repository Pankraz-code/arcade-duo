import { clamp } from './math.js';

export function resolveCirclePair(a, b, restitution = 1) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minimumDistance = a.radius + b.radius;
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= minimumDistance * minimumDistance) {
    return { hit: false, impact: 0, x: b.x, y: b.y, normal: { x: 0, y: 0 } };
  }

  const distance = Math.sqrt(distanceSquared);
  const normal = distance > 0.0001
    ? { x: dx / distance, y: dy / distance }
    : { x: 1, y: 0 };
  const inverseA = a.invMass ?? 1;
  const inverseB = b.invMass ?? 1;
  const inverseTotal = inverseA + inverseB;
  if (inverseTotal === 0) {
    return { hit: false, impact: 0, x: b.x, y: b.y, normal };
  }

  const overlap = minimumDistance - distance;
  const correction = overlap / inverseTotal;
  a.x -= normal.x * correction * inverseA;
  a.y -= normal.y * correction * inverseA;
  b.x += normal.x * correction * inverseB;
  b.y += normal.y * correction * inverseB;

  const relativeX = b.vx - a.vx;
  const relativeY = b.vy - a.vy;
  const velocityAlongNormal = relativeX * normal.x + relativeY * normal.y;
  if (velocityAlongNormal > 0) {
    return { hit: true, impact: 0, x: b.x - normal.x * b.radius, y: b.y - normal.y * b.radius, normal };
  }

  const impulse = -(1 + restitution) * velocityAlongNormal / inverseTotal;
  a.vx -= impulse * normal.x * inverseA;
  a.vy -= impulse * normal.y * inverseA;
  b.vx += impulse * normal.x * inverseB;
  b.vy += impulse * normal.y * inverseB;

  return {
    hit: true,
    impact: Math.abs(velocityAlongNormal),
    x: b.x - normal.x * b.radius,
    y: b.y - normal.y * b.radius,
    normal,
  };
}

export function limitSpeed(body, maximum) {
  const speed = Math.hypot(body.vx, body.vy);
  if (speed <= maximum || speed === 0) return speed;
  const scale = maximum / speed;
  body.vx *= scale;
  body.vy *= scale;
  return maximum;
}

export function computePaddleBounce({ ballY, paddleY, paddleHeight, speed, direction, paddleVelocity = 0 }) {
  const offset = clamp((ballY - paddleY) / (paddleHeight / 2), -1, 1);
  const angle = offset * Math.PI / 3;
  return {
    vx: Math.cos(angle) * speed * direction,
    vy: Math.sin(angle) * speed + paddleVelocity * 0.22,
    offset,
  };
}
