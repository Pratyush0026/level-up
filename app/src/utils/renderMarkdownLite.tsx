import type { ReactNode } from 'react'

// The agent is instructed to reply with a small, predictable markdown subset
// (bold + "- " bullets). Rendering that subset by hand into real React nodes
// avoids pulling in a markdown library — and dangerouslySetInnerHTML — for
// three formatting rules.

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>
    }
    return part
  })
}

export function renderMarkdownLite(content: string): ReactNode {
  const lines = content.split('\n')
  const blocks: ReactNode[] = []
  let bulletBuffer: string[] = []

  const flushBullets = (key: string) => {
    if (bulletBuffer.length === 0) return
    blocks.push(
      <ul key={key} className="md-lite-list">
        {bulletBuffer.map((item, i) => (
          <li key={i}>{renderInline(item, `${key}-${i}`)}</li>
        ))}
      </ul>,
    )
    bulletBuffer = []
  }

  lines.forEach((line, index) => {
    const bulletMatch = /^\s*-\s+(.*)/.exec(line)
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1])
      return
    }

    flushBullets(`bullets-${index}`)
    if (line.trim()) {
      blocks.push(<p key={`line-${index}`}>{renderInline(line, `line-${index}`)}</p>)
    }
  })

  flushBullets('bullets-end')
  return blocks
}
