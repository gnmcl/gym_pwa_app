import { Capacitor, registerPlugin } from '@capacitor/core';
import { groupRows, parsePlan } from './scan';
import type { OcrLine, ScanResult } from './scan';

interface WorkoutScanPlugin {
  recognize(options: { image: string }): Promise<{ lines: OcrLine[] }>;
}
const WorkoutScan = registerPlugin<WorkoutScanPlugin>('WorkoutScan');

/** Text recognition runs on device with Apple Vision: only in the iOS app for now. */
export const photoImportAvailable = () =>
  Capacitor.getPlatform() === 'ios' && Capacitor.isPluginAvailable('WorkoutScan');

/** Long side of the image sent to Vision: enough for small handwriting, light on the bridge. */
const MAX_SIDE = 2400;

/** Redraws the photo upright and smaller, as base64 JPEG without the data: prefix. */
async function preparePhoto(file: Blob) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
}

export async function scanPhoto(file: Blob): Promise<ScanResult> {
  let image: string;
  try {
    image = await preparePhoto(file);
  } catch {
    throw new Error('Non riesco ad aprire questa immagine. Prova con un’altra foto.');
  }
  const { lines } = await WorkoutScan.recognize({ image });
  return parsePlan(groupRows(lines));
}
