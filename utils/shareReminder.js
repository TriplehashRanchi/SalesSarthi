// Sends one reminder on WhatsApp, with its image when it has one.
//  - Phone / app: the share sheet opens with the real image and the message as its caption (pick WhatsApp and the contact).
//  - Computer, or when sharing an image is not possible: WhatsApp opens the contact's chat with the message; the image
//    goes as a link under it (WhatsApp shows its preview).
// Returns 'shared' | 'opened' | 'cancelled'.
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';

// Cloudinary keeps images as WebP; WhatsApp may treat a .webp file as a sticker. Ask Cloudinary for a JPG instead.
export const jpgUrl = (url) => (/res\.cloudinary\.com/.test(url || '') ? String(url).replace(/\.webp(\?.*)?$/i, '.jpg$1') : url);

const digits = (phone) => String(phone || '').replace(/[^\d]/g, '');

const openChat = (phone, message, imageUrl) => {
  const text = imageUrl ? `${message}\n\n${jpgUrl(imageUrl)}` : message;
  window.open(`https://wa.me/${digits(phone)}?text=${encodeURIComponent(text)}`, '_blank');
  return 'opened';
};

// The image as a JPEG blob (drawn on a canvas, so any format works).
const drawJpeg = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; // transparent parts would turn black in a JPEG
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/jpeg', 0.9);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('image could not be loaded'));
    img.src = jpgUrl(url);
  });

// Kept per link: the share sheet must open right after the tap, so the image is made ready beforehand.
const ready = new Map();
const jpegBlob = (url) => {
  if (!ready.has(url)) ready.set(url, drawJpeg(url).catch((err) => { ready.delete(url); throw err; }));
  return ready.get(url);
};
// Call when a list with this image is shown.
export const preloadReminderImage = (url) => { if (url) jpegBlob(url).catch(() => {}); };

const base64Of = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onloadend = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });

const isCancel = (err) => err?.name === 'AbortError' || /cancel/i.test(err?.message || '');
const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

export async function sendReminder({ phone, message, imageUrl }) {
  if (!imageUrl) return openChat(phone, message);

  // On the app: write the image to the cache and share it as a file.
  if (Capacitor.isNativePlatform()) {
    try {
      const blob = await jpegBlob(imageUrl);
      const path = `reminder-${Date.now()}.jpg`;
      await Filesystem.writeFile({ path, data: await base64Of(blob), directory: Directory.Cache });
      const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
      await Share.share({ text: message, files: [uri], dialogTitle: 'Send reminder' });
      return 'shared';
    } catch (err) {
      if (isCancel(err)) return 'cancelled';
      return openChat(phone, message, imageUrl);
    }
  }

  // Phone browser: the share sheet with the real image.
  if (isTouch() && navigator.share && navigator.canShare) {
    try {
      const file = new File([await jpegBlob(imageUrl)], 'reminder.jpg', { type: 'image/jpeg' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ text: message, files: [file] });
        return 'shared';
      }
    } catch (err) {
      if (isCancel(err)) return 'cancelled';
    }
  }

  return openChat(phone, message, imageUrl);
}
