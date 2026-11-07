import { Image as RNImage } from 'react-native'

import { connectorShape, unionBounds } from './geometry'
import { inlineImages, isStored } from './imageStore'
import { imageSource } from './library'
import { NOTE_HEX } from './theme'
import type { Board, ImageFilters, Item } from './types'

/**
 * A read-only copy of a board as one HTML file: pictures and fonts are inside it, it pans and zooms,
 * and it needs nothing else to open. Send it to anyone; they only need a browser.
 */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function filterCss(f?: ImageFilters) {
  if (!f) return ''
  const p: string[] = []
  if (f.brightness !== undefined && f.brightness !== 1) p.push(`brightness(${f.brightness})`)
  if (f.contrast !== undefined && f.contrast !== 1) p.push(`contrast(${f.contrast})`)
  if (f.saturate !== undefined && f.saturate !== 1) p.push(`saturate(${f.saturate})`)
  if (f.grayscale) p.push(`grayscale(${f.grayscale})`)
  if (f.sepia) p.push(`sepia(${f.sepia})`)
  if (f.hue) p.push(`hue-rotate(${f.hue}deg)`)
  if (f.blur) p.push(`blur(${f.blur}px)`)
  return p.length ? `filter:${p.join(' ')};` : ''
}

async function toDataUri(url: string): Promise<string> {
  if (url.startsWith('data:')) return url
  try {
    const blob = await (await fetch(url)).blob()
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = () => reject(r.error)
      r.readAsDataURL(blob)
    })
  } catch {
    return url
  }
}

async function fontFace(name: string, file: string, weight: number): Promise<string> {
  try {
    const data = await toDataUri(`/fonts/${file}`)
    return data.startsWith('data:') ? `@font-face{font-family:'${name}';src:url(${data}) format('woff2');font-weight:${weight};font-display:swap}` : ''
  } catch {
    return ''
  }
}

async function imageUri(item: Item): Promise<string | null> {
  if (!item.src) return null
  if (item.src.startsWith('lib:')) {
    const s = imageSource(item)
    const uri = typeof s === 'number' ? RNImage.resolveAssetSource(s)?.uri : (s as { uri: string } | null)?.uri
    return uri ? toDataUri(uri) : null
  }
  return toDataUri(item.src)
}

export async function buildShareHtml(board: Board): Promise<string> {
  const base = (await inlineImages(board.items.filter((i) => !i.hidden))).filter((i) => !isStored(i.src))
  const items = base
  const box = unionBounds(items.filter((i) => i.kind !== 'connector')) ?? { x: 0, y: 0, w: 800, h: 600 }

  const images = new Map<string, string>()
  await Promise.all(items.filter((i) => i.kind === 'image').map(async (i) => images.set(i.id, (await imageUri(i)) ?? '')))

  const shadow = (i: Item, dflt: 'none' | 'soft' | 'lifted') => {
    const v = i.shadow ?? dflt
    return v === 'lifted' ? 'box-shadow:0 2px 2px rgba(36,29,21,.26),0 8px 14px -4px rgba(36,29,21,.3);' : v === 'soft' ? 'box-shadow:0 1px 1px rgba(36,29,21,.28),0 2px 4px -1px rgba(36,29,21,.22);' : ''
  }
  const pos = (i: Item) => `left:${i.x}px;top:${i.y}px;width:${i.w}px;height:${i.h}px;transform:rotate(${i.rotation}deg) scale(${i.flipX ? -1 : 1},${i.flipY ? -1 : 1});opacity:${i.opacity ?? 1};`
  const border = (i: Item) => (i.borderWidth ? `border:${i.borderWidth}px solid ${esc(i.borderColor ?? '#241D15')};` : '')
  const pin = (i: Item) => ((i.pin ?? ['image', 'note', 'swatch', 'link'].includes(i.kind)) ? '<i class="pin"></i>' : '')

  const html: string[] = []
  const connectors: string[] = []

  for (const i of items) {
    if (i.kind === 'connector') {
      const s = connectorShape(i, items)
      if (!s) continue
      const w = i.borderWidth ?? 3
      const c = esc(i.borderColor ?? '#2A2118')
      const d = s.control ? `M ${s.a.x} ${s.a.y} Q ${s.control.x} ${s.control.y} ${s.b.x} ${s.b.y}` : `M ${s.a.x} ${s.a.y} L ${s.b.x} ${s.b.y}`
      const head = (tip: { x: number; y: number }, from: { x: number; y: number }) => {
        const a = Math.atan2(tip.y - from.y, tip.x - from.x)
        const len = 10 + w * 2.2
        const half = 5 + w * 1.1
        const bx = tip.x - Math.cos(a) * len
        const by = tip.y - Math.sin(a) * len
        return `<polygon points="${tip.x},${tip.y} ${bx - Math.sin(a) * half},${by + Math.cos(a) * half} ${bx + Math.sin(a) * half},${by - Math.cos(a) * half}" fill="${c}"/>`
      }
      connectors.push(
        `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"${i.dash ? ` stroke-dasharray="${w * 2.5} ${w * 2}"` : ''}/>` +
          (i.arrow === 'end' || i.arrow === 'both' ? head(s.b, s.control ?? s.a) : '') +
          (i.arrow === 'both' ? head(s.a, s.control ?? s.b) : ''),
      )
      if (i.text) html.push(`<div class="lbl" style="left:${s.mid.x}px;top:${s.mid.y}px">${esc(i.text)}</div>`)
      continue
    }
    const label = esc(i.name || i.caption || i.alt || i.text || i.kind)
    if (i.kind === 'image') {
      const mount = i.mount !== false
      const pad = mount ? `padding:8px 8px ${i.caption ? 34 : 19}px;background:#fff;` : ''
      html.push(
        `<div class="it" aria-label="${label}" style="${pos(i)}${pad}${border(i)}border-radius:${i.radius ?? 0}px;${shadow(i, mount ? 'lifted' : 'soft')}">` +
          `<img alt="${esc(i.alt ?? '')}" src="${images.get(i.id) ?? ''}" style="width:100%;height:100%;object-fit:${i.fit ?? 'cover'};display:block;${filterCss(i.filters)}border-radius:${mount ? Math.max(0, (i.radius ?? 0) - 8) : i.radius ?? 0}px">` +
          (mount && i.caption ? `<span class="cap">${esc(i.caption)}</span>` : '') +
          pin(i) +
          '</div>',
      )
    } else if (i.kind === 'note') {
      const size = i.fontSize ?? 16
      html.push(`<div class="it note" aria-label="${label}" style="${pos(i)}background:${esc(i.fill ?? NOTE_HEX[i.color ?? 'butter'])};border-radius:${i.radius ?? 0}px;${border(i)}${shadow(i, 'soft')}font-size:${size}px;line-height:${size * (i.lineHeight ?? 1.5)}px;text-align:${i.align ?? 'left'};color:${esc(i.textColor ?? '#1F3A8A')};font-weight:${i.bold ? 700 : 400};font-style:${i.italic ? 'italic' : 'normal'};letter-spacing:${i.tracking ?? 0}px">${esc(i.text ?? '')}${pin(i)}</div>`)
    } else if (i.kind === 'text') {
      const size = i.fontSize ?? 34
      html.push(`<div class="it txt" aria-label="${label}" style="${pos(i)}font-size:${size}px;line-height:${size * (i.lineHeight ?? 1.1)}px;text-align:${i.align ?? 'left'};color:${esc(i.textColor ?? '#2A2118')};font-weight:${i.bold === false ? 500 : 900};font-style:${i.italic ? 'italic' : 'normal'};letter-spacing:${i.tracking ?? -size * 0.03}px;${i.fill ? `background:${esc(i.fill)};padding:10px;` : ''}">${esc(i.text ?? '')}</div>`)
    } else if (i.kind === 'swatch') {
      html.push(`<div class="it sw" aria-label="${label}" style="${pos(i)}${border(i)}${shadow(i, 'soft')}">${(i.colors ?? []).map((c) => `<b style="background:${esc(c)}"></b>`).join('')}${pin(i)}</div>`)
    } else if (i.kind === 'shape') {
      html.push(`<div class="it" aria-label="${label}" style="${pos(i)}background:${esc(i.fill ?? '#8A6540')};border-radius:${i.shapeKind === 'ellipse' ? '50%' : (i.radius ?? 0) + 'px'};${border(i)}${shadow(i, 'none')}"></div>`)
    } else if (i.kind === 'link') {
      html.push(`<a class="it lnk" href="${esc(i.url ?? '#')}" target="_blank" rel="noopener noreferrer" aria-label="${label}" style="${pos(i)}${border(i)}${shadow(i, 'soft')}"><small>Link</small><strong>${esc(i.text || i.url || '')}</strong><span>${esc(i.caption || i.url || '')}</span>${pin(i)}</a>`)
    } else if (i.kind === 'frame') {
      html.push(`<div class="it frm" aria-label="${label}" style="${pos(i)}background:${esc(i.fill ?? 'rgba(243,233,218,.28)')};border:${i.borderWidth ?? 2}px ${i.dash ? 'dashed' : 'solid'} ${esc(i.borderColor ?? '#F3E9DA')};border-radius:${i.radius ?? 6}px"><em style="color:${esc(i.textColor ?? '#2A2118')}">${esc(i.text || 'Section')}</em></div>`)
    }
  }

  const fonts = (
    await Promise.all([fontFace('Satoshi', 'Satoshi-Regular.woff2', 400), fontFace('Satoshi', 'Satoshi-Medium.woff2', 500), fontFace('Satoshi', 'Satoshi-Bold.woff2', 700), fontFace('Satoshi', 'Satoshi-Black.woff2', 900)])
  ).join('')

  const pad = 80
  const W = box.w + pad * 2
  const H = box.h + pad * 2
  const data = JSON.stringify({ x: box.x - pad, y: box.y - pad, w: W, h: H })

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(board.name)} · Loom</title>
<style>${fonts}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#2a2118;color:#f3e9da;font-family:Satoshi,ui-sans-serif,system-ui,sans-serif;overflow:hidden}
#bar{position:fixed;z-index:5;top:0;left:0;right:0;height:52px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#2a2118;border-bottom:1px solid rgba(243,233,218,.16)}
#bar b{font-weight:900;font-size:18px;letter-spacing:-.03em}#bar span{opacity:.65;font-size:13px}#bar .sp{flex:1}
#bar button{font:inherit;color:#f3e9da;background:transparent;border:1px solid rgba(243,233,218,.2);border-radius:6px;height:34px;min-width:34px;padding:0 10px;cursor:pointer}#bar button:hover{background:#382c20}
#view{position:fixed;inset:52px 0 0 0;overflow:hidden;background:#c8a27a;background-image:radial-gradient(#b48d63 1.4px,transparent 1.8px);background-size:14px 14px;cursor:grab;touch-action:none}
#view.drag{cursor:grabbing}#world{position:absolute;left:0;top:0;transform-origin:0 0}
.it{position:absolute}.pin{position:absolute;top:-8px;left:50%;margin-left:-9px;width:18px;height:18px;border-radius:50%;background:#d2382b;border:1px solid #a92a20;box-shadow:2px 4px 4px rgba(20,14,8,.45)}
.pin::after{content:"";position:absolute;left:4px;top:3px;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.55)}
.cap{position:absolute;left:10px;right:8px;bottom:8px;font-size:12px;font-weight:500;color:#1f3a8a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.note{padding:22px 16px 16px;overflow:hidden;white-space:pre-wrap}.txt{white-space:pre-wrap}.sw{display:flex;padding:8px;background:#fff}.sw b{flex:1}
.lnk{display:flex;flex-direction:column;justify-content:center;gap:3px;padding:14px;background:#fffbea;color:#1f3a8a;text-decoration:none;border-radius:4px;overflow:hidden}.lnk small{color:#6f6250;font-size:12px}.lnk strong{font-size:17px;text-decoration:underline}.lnk span{color:#6f6250;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.frm em{position:absolute;left:10px;top:6px;font-style:normal;font-weight:700;font-size:15px}
.lbl{position:absolute;transform:translate(-50%,-50%);background:#fffbea;color:#1f3a8a;border:1px solid rgba(36,29,21,.16);border-radius:4px;padding:2px 8px;font-size:13px}
svg.c{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
</style></head><body>
<div id="bar"><b>${esc(board.name)}</b><span>${items.filter((i) => i.kind !== 'connector').length} items · read only</span><div class="sp"></div><button id="out" aria-label="Zoom out">−</button><button id="in" aria-label="Zoom in">+</button><button id="fit">Fit</button></div>
<div id="view" tabindex="0" aria-label="Board: ${esc(board.name)}"><div id="world">
<svg class="c" width="1" height="1">${connectors.join('')}</svg>
${html.join('\n')}
</div></div>
<script>
(function(){var B=${data},v=document.getElementById('view'),w=document.getElementById('world'),t={x:0,y:0,z:1},pts=new Map(),last=null,pinch=null;
function apply(){w.style.transform='translate('+t.x+'px,'+t.y+'px) scale('+t.z+')'}
function fit(){var r=v.getBoundingClientRect(),z=Math.min(r.width/B.w,r.height/B.h,1.5);t.z=z;t.x=(r.width-B.w*z)/2-B.x*z;t.y=(r.height-B.h*z)/2-B.y*z;apply()}
function zoomAt(f,cx,cy){var z=Math.max(.08,Math.min(5,t.z*f)),k=z/t.z;t.x=cx-(cx-t.x)*k;t.y=cy-(cy-t.y)*k;t.z=z;apply()}
function mid(){var r=v.getBoundingClientRect();return[r.width/2,r.height/2]}
v.addEventListener('wheel',function(e){e.preventDefault();var r=v.getBoundingClientRect();if(e.ctrlKey||e.metaKey){zoomAt(Math.exp(-e.deltaY*(Math.abs(e.deltaY)>50?.0016:.01)),e.clientX-r.left,e.clientY-r.top)}else{t.x-=e.deltaX;t.y-=e.deltaY;apply()}},{passive:false});
v.addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('a'))return;v.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);last=[e.clientX,e.clientY];v.classList.add('drag');if(pts.size==2){var a=[...pts.values()];pinch=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}});
v.addEventListener('pointermove',function(e){if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size==2&&pinch){var a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),r=v.getBoundingClientRect();zoomAt(d/pinch,(a[0][0]+a[1][0])/2-r.left,(a[0][1]+a[1][1])/2-r.top);pinch=d;return}if(pts.size==1){t.x+=e.clientX-last[0];t.y+=e.clientY-last[1];last=[e.clientX,e.clientY];apply()}});
function up(e){pts.delete(e.pointerId);pinch=null;if(pts.size==1)last=[...pts.values()][0];if(!pts.size)v.classList.remove('drag')}
v.addEventListener('pointerup',up);v.addEventListener('pointercancel',up);
document.getElementById('in').onclick=function(){var m=mid();zoomAt(1.25,m[0],m[1])};document.getElementById('out').onclick=function(){var m=mid();zoomAt(.8,m[0],m[1])};document.getElementById('fit').onclick=fit;
document.addEventListener('keydown',function(e){var m=mid();if(e.key==='+'||e.key==='=')zoomAt(1.25,m[0],m[1]);else if(e.key==='-')zoomAt(.8,m[0],m[1]);else if(e.key==='f'||e.key==='F'||e.key==='1')fit();else if(e.key==='ArrowLeft'){t.x+=60;apply()}else if(e.key==='ArrowRight'){t.x-=60;apply()}else if(e.key==='ArrowUp'){t.y+=60;apply()}else if(e.key==='ArrowDown'){t.y-=60;apply()}});
window.addEventListener('resize',fit);fit();
})();
</script></body></html>`
}
