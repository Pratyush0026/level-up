import { Volume2 } from 'lucide-react'
import { renderMarkdownLite } from '../../utils/renderMarkdownLite'
import ToolResultCard from './ToolResultCard'
import type { ChatMessage } from '../../types/financialAgent'
import aiSparkleIcon from '../../assets/icons/ai-sparkle.svg'

interface ChatBubbleProps {
  message: ChatMessage
  onSpeak: (text: string) => void
}

export default function ChatBubble({ message, onSpeak }: ChatBubbleProps) {
  const isAssistant = message.role === 'assistant'

  return (
    <div className={`fas-bubble-row ${isAssistant ? 'is-assistant' : 'is-user'}`}>
      {isAssistant && (
        <div className="fas-bubble-avatar">
          <img src={aiSparkleIcon} alt="" />
        </div>
      )}

      <div className="fas-bubble-stack">
        <div className={`fas-bubble ${isAssistant ? 'fas-bubble--assistant' : 'fas-bubble--user'}`}>
          {message.content ? (
            renderMarkdownLite(message.content)
          ) : message.isStreaming ? (
            <span className="fas-typing">
              <span />
              <span />
              <span />
            </span>
          ) : null}

          {isAssistant && message.content && !message.isStreaming && (
            <button
              type="button"
              className="fas-bubble__speak"
              onClick={() => onSpeak(message.content)}
              aria-label="Read this reply aloud"
            >
              <Volume2 size={13} />
            </button>
          )}
        </div>

        {message.toolResults?.map((entry, i) => (
          <ToolResultCard key={i} tool={entry.tool} data={entry.data} />
        ))}
      </div>
    </div>
  )
}
