import { MESSAGES } from './messages.js';

const THUMBNAIL_HOSTS = ['ytimg.com', 'googleusercontent.com', 'ggpht.com'];

/**
 * HTML içine yazılacak metni kaçışlar (WebSocket'ten gelen değerler dahil)
 * @param {*} value
 * @returns {string}
 */
export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Yalnızca HTTPS ve izin verilen YouTube/Google görsel hostlarını kabul eder
 * @param {*} value
 * @returns {string} Güvenli URL veya boş string
 */
export function safeThumbnailUrl(value) {
    if (typeof value !== 'string' || value.trim() === '') return '';
    let url;
    try {
        url = new URL(value.trim());
    } catch {
        return '';
    }
    if (url.protocol !== 'https:') return '';
    const host = url.hostname.toLowerCase();
    const allowed = THUMBNAIL_HOSTS.some(h => host === h || host.endsWith('.' + h));
    return allowed ? url.href : '';
}

/**
 * Şarkı bilgisi HTML şablonu
 * @param {Object} trackInfo - Şarkı bilgisi objesi
 * @returns {string} HTML şablonu
 */
export function renderSongInfo(trackInfo = null) {
    if (trackInfo && trackInfo.title) {
        const thumbnail = safeThumbnailUrl(trackInfo.thumbnail);
        const hasThumbnail = thumbnail !== '';

        return `
            ${hasThumbnail ? `
            <div class="song-image">
                <img src="${escapeHtml(thumbnail)}" alt="${escapeHtml(MESSAGES.UI.SONG_COVER)}" onerror="this.style.display='none'">
            </div>` : ''}
            <p class="song-title">${escapeHtml(trackInfo.title || '-')}</p>
            <p class="song-artist">${escapeHtml(trackInfo.formatted_text || '-')} • ${trackInfo.status === 1 ? '▶️ ' + MESSAGES.MUSIC.NOW_PLAYING : '⏸️ ' + MESSAGES.MUSIC.PAUSED}</p>
        `;
    } else {
        return `
            <div class="song-image"></div>
            <p class="song-title">-</p>
            <p class="song-artist">-</p>
        `;
    }
}

/**
 * Boş şarkı bilgisi HTML şablonu
 * @returns {string} HTML şablonu
 */
export function renderEmptySongInfo() {
    return `
        <div class="song-image"></div>
        <p class="song-title">-</p>
        <p class="song-artist">-</p>
    `;
}
