import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { backupFileName, backupJson, downloadBackup } from './backup';
import type { AppData } from './model';

export const isNative = () => Capacitor.isNativePlatform();

/** The web view ignores download links, so the native app hands the file to the share sheet. */
export async function exportBackup(data: AppData) {
  if (!isNative()) return downloadBackup(data);
  const { uri } = await Filesystem.writeFile({
    path: backupFileName(),
    data: backupJson(data),
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  try {
    await Share.share({ files: [uri], dialogTitle: 'Esporta backup' });
  } catch (e) {
    // Closing the share sheet rejects: that is not an error for the user.
    if (!/cancel/i.test(String((e as Error)?.message ?? e))) throw e;
  }
}

export const vibrationAvailable = () => isNative() || 'vibrate' in navigator;

/** End-of-rest alert: a success haptic on iPhone, a vibration pattern elsewhere. */
export function restEndVibration() {
  if (isNative()) void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  else navigator.vibrate?.([150, 80, 150]);
}

/** A light tap when a set is confirmed, as native iOS controls do. */
export function confirmTap() {
  if (isNative()) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}
