import { Fragment } from 'react'

/**
 * Renders guide text. `**Create Company**` becomes <strong>, which is how
 * guides name UI elements (Google developer style: bold the control, not the
 * sentence). Nothing else is interpreted and no HTML is ever injected.
 */
const GuideText = ({ text, as: Tag = 'span', className }) => {
  if (!text) return null
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g)
  return (
    <Tag className={className}>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </Tag>
  )
}

export default GuideText
