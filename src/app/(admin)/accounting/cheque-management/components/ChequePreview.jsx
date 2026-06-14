/**
 * Renders a scaled cheque outline with fields overlaid at their mm coordinates.
 * Shared by the print modal (read-only) and the template designer (draggable).
 *
 * Props:
 *  - page: { page_width_mm, page_height_mm }
 *  - fields: [{ key, x_mm, y_mm, font_size, align, text }]
 *  - scale: px per mm (default 3.4)
 *  - draggableKey / onDrag(key, x_mm, y_mm): enable dragging in the designer
 *  - selectedKey
 */
const SCALE = 3.4

const ChequePreview = ({ page, fields = [], scale = SCALE, onDrag, selectedKey, onSelect }) => {
  const w = (page?.page_width_mm || 203) * scale
  const h = (page?.page_height_mm || 95) * scale

  const startDrag = (e, f) => {
    if (!onDrag) return
    e.preventDefault()
    const board = e.currentTarget.parentElement.getBoundingClientRect()
    const move = (ev) => {
      const x = Math.max(0, Math.min((ev.clientX - board.left) / scale, page.page_width_mm))
      const y = Math.max(0, Math.min((ev.clientY - board.top) / scale, page.page_height_mm))
      onDrag(f.key, Math.round(x * 10) / 10, Math.round(y * 10) / 10)
    }
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  return (
    <div
      style={{
        position: 'relative', width: w, height: h, flex: '0 0 auto',
        border: '1px solid #cfd4da', borderRadius: 6,
        background: 'repeating-linear-gradient(0deg,#fff,#fff 33px,#f6f8fa 33px,#f6f8fa 34px), repeating-linear-gradient(90deg,#fff,#fff 33px,#f8f9fa 33px,#f8f9fa 34px)',
        overflow: 'hidden',
      }}
    >
      {fields.map((f) => (
        <div
          key={f.key}
          onMouseDown={(e) => startDrag(e, f)}
          onClick={() => onSelect?.(f.key)}
          title={f.key}
          style={{
            position: 'absolute',
            left: f.x_mm * scale,
            top: f.y_mm * scale - (f.font_size || 10),
            fontSize: (f.font_size || 10) * (scale / 3.4),
            whiteSpace: 'nowrap',
            cursor: onDrag ? 'move' : 'default',
            padding: '0 2px',
            transform: f.align === 'right' ? 'translateX(-100%)' : f.align === 'center' ? 'translateX(-50%)' : 'none',
            background: selectedKey === f.key ? 'rgba(13,110,253,.12)' : 'transparent',
            outline: selectedKey === f.key ? '1px dashed #0d6efd' : 'none',
            fontFamily: 'Helvetica, Arial, sans-serif',
            color: '#111',
          }}
        >
          {f.text || f.key}
        </div>
      ))}
    </div>
  )
}

export default ChequePreview
