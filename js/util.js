export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** N'accepte qu'une image encodée (data:image/...) ou un lien https. */
export function safeImg(src) {
  const s = String(src || '');
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
  if (/^https:\/\/[^\s"'<>]+$/.test(s)) return s;
  return '';
}

export function safeUrl(u) {
  const s = String(u || '').trim();
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : '';
}

export function toast(msg) {
  let n = document.getElementById('toast');
  if (!n) { n = document.createElement('div'); n.id = 'toast'; n.className = 'toast'; n.setAttribute('role', 'status'); }
  // Une fenêtre <dialog> ouverte passe devant toute la page : le message doit être dedans.
  const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
  if (n.parentNode !== host) host.appendChild(n);
  n.textContent = msg;
  n.classList.add('show');
  clearTimeout(n._t);
  // Un message long reste affiché plus longtemps.
  n._t = setTimeout(() => n.classList.remove('show'), Math.max(3500, msg.length * 70));
}
