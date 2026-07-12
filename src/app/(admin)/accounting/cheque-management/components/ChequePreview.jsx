import { useState } from 'react'

/**
 * Renders a scaled cheque outline with fields overlaid at their mm coordinates.
 * Shared by the print modal (read-only) and the template designer (draggable).
 *
 * Props:
 *  - page: { page_width_mm, page_height_mm }
 *  - fields: [{ key, x_mm, y_mm, font_size, align, text, box_spacing, group_gap }]
 *      box_spacing > 0 renders `text` as a per-digit boxed date (DD MM YYYY).
 *  - guides: [{ type:'rect'|'line'|'cells', ... }] light outlines of the pre-printed
 *      cheque (boxes/lines) drawn under the fields. Empty in the read-only preview.
 *  - scale: px per mm (default 3.4)
 *  - onDrag(key, x_mm, y_mm): enable dragging in the designer
 *  - selectedKey / onSelect
 */
const SCALE = 3.4
const ACCENT = '#0d6efd'

/** Cumulative mm offset of digit `i` for a boxed date (group_gap after DD and MM). */
const boxOffsetMm = (i, spacing, gap) => i * spacing + (i >= 2 ? gap : 0) + (i >= 4 ? gap : 0)

const ChequePreview = ({ page, fields = [], guides = [], scale = SCALE, onDrag, selectedKey, onSelect }) => {
  const pw = page?.page_width_mm || 191
  const ph = page?.page_height_mm || 90.5
  const w = pw * scale
  const h = ph * scale
  // While dragging, hold the field's live mm position so we can draw edge measurements.
  const [drag, setDrag] = useState(null)

  const startDrag = (e, f) => {
    if (!onDrag) return
    e.preventDefault()
    const board = e.currentTarget.parentElement.getBoundingClientRect()
    const move = (ev) => {
      const x = Math.max(0, Math.min((ev.clientX - board.left) / scale, pw))
      const y = Math.max(0, Math.min((ev.clientY - board.top) / scale, ph))
      const rx = Math.round(x * 10) / 10
      const ry = Math.round(y * 10) / 10
      setDrag({
 x: rx,
y: ry 
})
      onDrag(f.key, rx, ry)
    }
    const up = () => {
      setDrag(null)
      window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  const dimLabel = (mm) => `${mm.toFixed(1)}`

  return (
    <div
      style={{
        position: 'relative',
width: w,
height: h,
flex: '0 0 auto',
        border: '1px solid #cfd4da',
borderRadius: 6,
        background: '#fff',
        overflow: 'hidden',
      }}
    >
      {/* Pre-printed cheque outlines (boxes/lines) under the fields */}
      {guides.map((g, i) => {
        if (g.type === 'rect') {
          return <div key={`g${i}`} style={{
            position: 'absolute',
left: g.x * scale,
top: g.y * scale,
            width: g.w * scale,
height: g.h * scale,
            border: '1px dashed #c9ccd1',
borderRadius: 2,
pointerEvents: 'none',
          }} />
        }
        if (g.type === 'line') {
          return <div key={`g${i}`} style={{
            position: 'absolute',
left: g.x * scale,
top: g.y * scale,
            width: g.len * scale,
height: 0,
            borderBottom: '1px dashed #c9ccd1',
pointerEvents: 'none',
          }} />
        }
        if (g.type === 'cells') {
          return (
            <div key={`g${i}`} style={{
 position: 'absolute',
left: g.x * scale,
top: g.y * scale,
pointerEvents: 'none' 
}}>
              {Array.from({ length: g.count }).map((_, c) => (
                <div key={c} style={{
                  position: 'absolute',
left: c * (g.box_w + g.gap) * scale,
top: 0,
                  width: g.box_w * scale,
height: g.box_h * scale,
                  border: '1px dashed #c9ccd1',
borderRadius: 2,
                }} />
              ))}
            </div>
          )
        }
        return null
      })}

      {/* Live edge measurements while dragging (distance to all 4 sides) */}
      {drag && (() => {
        const lx = drag.x * scale, ly = drag.y * scale
        const lineStyle = {
 position: 'absolute',
background: ACCENT,
opacity: 0.6,
pointerEvents: 'none' 
}
        const tagStyle = {
          position: 'absolute',
background: ACCENT,
color: '#fff',
fontSize: 9,
lineHeight: '12px',
          padding: '0 3px',
borderRadius: 2,
pointerEvents: 'none',
whiteSpace: 'nowrap',
        }
        return (
          <>
            <div style={{
 ...lineStyle,
left: 0,
top: ly,
width: lx,
height: 1 
}} />
            <div style={{
 ...lineStyle,
left: lx,
top: ly,
width: w - lx,
height: 1 
}} />
            <div style={{
 ...lineStyle,
left: lx,
top: 0,
width: 1,
height: ly 
}} />
            <div style={{
 ...lineStyle,
left: lx,
top: ly,
width: 1,
height: h - ly 
}} />
            <div style={{
 ...tagStyle,
left: lx / 2,
top: ly,
transform: 'translate(-50%,-50%)' 
}}>{dimLabel(drag.x)}</div>
            <div style={{
 ...tagStyle,
left: lx + (w - lx) / 2,
top: ly,
transform: 'translate(-50%,-50%)' 
}}>{dimLabel(pw - drag.x)}</div>
            <div style={{
 ...tagStyle,
left: lx,
top: ly / 2,
transform: 'translate(-50%,-50%)' 
}}>{dimLabel(drag.y)}</div>
            <div style={{
 ...tagStyle,
left: lx,
top: ly + (h - ly) / 2,
transform: 'translate(-50%,-50%)' 
}}>{dimLabel(ph - drag.y)}</div>
          </>
        )
      })()}

      {fields.map((f) => {
        const isBoxes = Number(f.box_spacing) > 0
        const fontPx = (f.font_size || 10) * (scale / 3.4)
        const common = {
          position: 'absolute',
          left: f.x_mm * scale,
          top: f.y_mm * scale - (f.font_size || 10),
          fontSize: fontPx,
          whiteSpace: 'nowrap',
          cursor: onDrag ? 'move' : 'default',
          background: selectedKey === f.key ? 'rgba(13,110,253,.12)' : 'transparent',
          outline: selectedKey === f.key ? '1px dashed #0d6efd' : 'none',
          fontFamily: 'Helvetica, Arial, monospace',
          color: '#111',
        }
        if (isBoxes) {
          const digits = String(f.text || '')
          const spacing = Number(f.box_spacing) || 0
          const gap = Number(f.group_gap) || 0
          return (
            <div key={f.key} onMouseDown={(e) => startDrag(e, f)} onClick={() => onSelect?.(f.key)} title={f.key}
              style={{
 ...common,
padding: 0 
}}>
              {digits.split('').map((ch, i) => (
                <span key={i} style={{
 position: 'absolute',
left: boxOffsetMm(i, spacing, gap) * scale,
top: 0 
}}>{ch}</span>
              ))}
            </div>
          )
        }
        return (
          <div key={f.key} onMouseDown={(e) => startDrag(e, f)} onClick={() => onSelect?.(f.key)} title={f.key}
            style={{
              ...common,
              padding: '0 2px',
              transform: f.align === 'right' ? 'translateX(-100%)' : f.align === 'center' ? 'translateX(-50%)' : 'none',
            }}>
            {f.text || f.key}
          </div>
        )
      })}
    </div>
  )
}

export default ChequePreview
