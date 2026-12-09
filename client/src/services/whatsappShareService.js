import { Capacitor, registerPlugin } from '@capacitor/core';

const WhatsAppShare = registerPlugin('WhatsAppShare');

/**
 * Formats a WhatsApp attendance message and shares BOTH the watermarked selfie image and text
 * on Android APK (via native WhatsAppShare Intent), Mobile Web (via Web Share API files),
 * or Desktop Browser (via Clipboard / Auto-download + WhatsApp Web).
 */
export async function shareSelfiePunchToWhatsApp({
  photo,
  employeeName = 'Staff Member',
  employeeId = 'ID',
  punchType = 'IN',
  timestamp = new Date(),
  location = null,
  remarks = '',
  statusLabel = 'DIRECTLY RECORDED IN SYSTEM'
}) {
  const pType = (punchType || 'IN').toUpperCase();
  const dt = new Date(timestamp);
  const timeStr = dt.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
  const dateStr = dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  let locLines = '';
  if (location && location.latitude && location.longitude) {
    const lat = Number(location.latitude).toFixed(6);
    const lng = Number(location.longitude).toFixed(6);
    const acc = location.accuracy ? ` (±${location.accuracy}m)` : '';
    locLines = `📍 *GPS:* ${lat}, ${lng}${acc}\n🗺️ *Google Maps:* https://www.google.com/maps?q=${lat},${lng}\n`;
  }

  const shareText = [
    '📸 *ARSHI ENTERPRISES — SELFIE ATTENDANCE PUNCH*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `👤 *Staff:* *${employeeName}* (\`${employeeId}\`)`,
    `⏱️ *Punch:* *CLOCK ${pType}* (${pType === 'IN' ? 'Office Entry' : 'Office Exit'})`,
    `📅 *Date & Time:* ${dateStr} • *${timeStr} IST*`,
    locLines,
    `💬 *Note:* _"${(remarks || '').trim() || 'Selfie Attendance Punch'}"_`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `✅ *Status: ${statusLabel}*`
  ]
    .filter(Boolean)
    .join('\n');

  // 1. Android APK Native Share via WhatsAppShare Plugin (Attaches real image + caption directly)
  if (Capacitor.isNativePlatform()) {
    try {
      const nativeRes = await WhatsAppShare.share({
        photo: photo || '',
        text: shareText
      });
      return { method: 'native-apk', withPhoto: Boolean(nativeRes?.withPhoto ?? photo) };
    } catch (nativeErr) {
      console.error('Native WhatsAppShare error:', nativeErr);
      // Do NOT silently fall back to text-only link when a photo was captured if Web Share can handle files
      if (!navigator.canShare) {
        throw nativeErr;
      }
    }
  }

  // 2. Mobile Browser: Web Share API with JPEG File Attachment
  if (photo && navigator.canShare) {
    try {
      const res = await fetch(photo);
      const blob = await res.blob();
      const file = new File([blob], `Arshi_Attendance_${employeeId}_${pType}.jpg`, {
        type: 'image/jpeg'
      });

      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Attendance Punch - ${employeeName}`,
          text: shareText
        });
        return { method: 'web-share', withPhoto: true };
      }
    } catch (shareErr) {
      if (shareErr.name === 'AbortError') {
        return { method: 'aborted', withPhoto: false };
      }
      console.warn('Web Share API error:', shareErr.message);
    }
  }

  // 3. Desktop Browser Fallback: Copy photo to clipboard (for instant Ctrl+V paste in WhatsApp Web) & download if needed
  let photoCopied = false;
  if (photo && navigator.clipboard && window.ClipboardItem) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = photo;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (pngBlob) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
        photoCopied = true;
      }
    } catch (clipErr) {
      console.warn('Clipboard photo copy skipped:', clipErr.message);
    }
  }

  // Also trigger clean download of the selfie image so it's easy to attach on desktop
  if (photo && !photoCopied) {
    try {
      const a = document.createElement('a');
      a.href = photo;
      a.download = `Arshi_Selfie_${employeeId}_${pType}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (_) {}
  }

  // Open WhatsApp Web with pre-filled text
  const webWaUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
  window.open(webWaUrl, '_blank', 'noopener,noreferrer');

  return { method: 'whatsapp-web', withPhoto: true, photoCopied };
}
