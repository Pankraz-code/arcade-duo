export function isPhoneDevice(touchDevice, coarsePointer, userAgent = '') {
  return Boolean(touchDevice && (coarsePointer || /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)));
}

export function isPhoneViewport(touchDevice, width, height) {
  if (!touchDevice || !Number.isFinite(width) || !Number.isFinite(height)) return false;
  return Math.min(width, height) > 0 && Math.min(width, height) <= 820;
}

export async function requestLandscapeOrientation(documentRef, screenRef) {
  let fullscreen = Boolean(documentRef.fullscreenElement);
  if (!fullscreen && typeof documentRef.documentElement?.requestFullscreen === 'function') {
    try {
      await documentRef.documentElement.requestFullscreen();
      fullscreen = Boolean(documentRef.fullscreenElement);
    } catch {}
  }

  let locked = false;
  if (typeof screenRef.orientation?.lock === 'function') {
    try {
      await screenRef.orientation.lock('landscape');
      locked = true;
    } catch {}
  }

  return { fullscreen, locked };
}
