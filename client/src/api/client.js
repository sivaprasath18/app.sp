import { Capacitor } from '@capacitor/core';
import { localApiFetch, localDownloadPdf } from './localEngine';

const TOKEN_KEY = 'photora_token';

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return window.location.protocol === 'capacitor:' || window.location.protocol === 'file:';
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(path, options = {}) {
  const token = getToken();

  // Standalone mobile APK always runs seamlessly on the embedded offline engine
  if (isNativeApp()) {
    return localApiFetch(path, options, token);
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const errMsg = typeof data === 'object' && data?.error ? data.error : `Request failed (${res.status})`;
    const error = new Error(errMsg);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode PDF data.'));
    reader.readAsDataURL(blob);
  });
}

export async function downloadWithAuth(path, fallbackFilename) {
  if (isNativeApp()) {
    const { blob, filename } = localDownloadPdf(path);
    const targetName = filename || fallbackFilename || 'photora.pdf';

    if (typeof window !== 'undefined' && window.PhotoraNative?.saveAndOpenPdf) {
      const base64 = await blobToBase64(blob);
      const result = String(window.PhotoraNative.saveAndOpenPdf(base64, targetName) || '');
      if (result.startsWith('ERROR:')) {
        throw new Error(result.slice(6) || 'Failed to save PDF on device.');
      }
      return;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = targetName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return;
  }

  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { headers });
  if (!res.ok) {
    let message = 'Download failed.';
    try {
      const json = await res.json();
      if (json.error) message = json.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : fallbackFilename || 'download.pdf';

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
