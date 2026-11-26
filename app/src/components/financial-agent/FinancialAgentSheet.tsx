import { useEffect, useRef, useState } from 'react'
import { Mic, Send, X } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import {
  loadFinancialAgentHistory,
  sendFinancialAgentMessage,
  sheetClosed,
} from '../../store/financialAgentSlice'
import ChatBubble from './ChatBubble'
import SuggestedChips from './SuggestedChips'
import aiSparkleIcon from '../../assets/icons/ai-sparkle.svg'
import './FinancialAgentSheet.css'

export default function FinancialAgentSheet() {
  const dispatch = useAppDispatch()
  const { isOpen, messages, isStreaming, suggestedChips, activeTool } = useAppSelector(
    (state) => state.financialAgent,
  )

  const [inputValue, setInputValue] = useState('')
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { speak } = useSpeechSynthesis()
  const { isListening, isSupported: voiceSupported, start: startListening } = useSpeechRecognition({
    onResult: (transcript) => {
      setInputValue('')
      dispatch(sendFinancialAgentMessage(transcript))
    },
    onError: setVoiceError,
  })

  useEffect(() => {
    if (isOpen) dispatch(loadFinancialAgentHistory())
  }, [isOpen, dispatch])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dispatch(sheetClosed())
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, dispatch])

  useEffect(() => {
    // Only while the sheet is actually open — the sheet stays mounted
    // (just visibility:hidden) while closed, and scrolling into view an
    // off-screen-but-present element would drag the whole app-shell's
    // scroll position along with it.
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen])

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed || isStreaming) return
    setInputValue('')
    dispatch(sendFinancialAgentMessage(trimmed))
  }

  const close = () => dispatch(sheetClosed())

  return (
    <div className={`fas ${isOpen ? 'is-open' : ''}`}>
      <div className="fas__scrim" onClick={close} />

      <div className="fas__sheet">
        <div className="fas__handle" />

        <div className="fas__header">
          <div className="fas__header-title">
            <img src={aiSparkleIcon} alt="" />
            <span>Finee</span>
          </div>
          <button type="button" className="fas__close" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="fas__messages">
          {messages.length === 0 && !isStreaming && (
            <div className="fas__empty">
              <img src={aiSparkleIcon} alt="" />
              <p>Ask me about your spending, savings, loans, or investments.</p>
            </div>
          )}

          {messages.map((message) => (
            <ChatBubble key={message.id} message={message} onSpeak={speak} />
          ))}

          {activeTool && (
            <p className="fas__tool-indicator">Checking your {formatToolLabel(activeTool)}…</p>
          )}

          <div ref={messagesEndRef} />
        </div>

        <SuggestedChips
          chips={suggestedChips}
          disabled={isStreaming}
          onSelect={(chip) => dispatch(sendFinancialAgentMessage(chip))}
        />

        {voiceError && <p className="fas__voice-error">{voiceError}</p>}

        <form className="fas__composer" onSubmit={handleSubmit}>
          <input
            className="fas__input"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Ask me anything about money"
            disabled={isStreaming}
          />

          {voiceSupported && (
            <button
              type="button"
              className={`fas__mic ${isListening ? 'is-listening' : ''}`}
              onClick={startListening}
              disabled={isStreaming}
              aria-label="Ask by voice"
            >
              <Mic size={18} />
            </button>
          )}

          <button
            type="submit"
            className="fas__send"
            disabled={!inputValue.trim() || isStreaming}
            aria-label="Send"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  )
}

function formatToolLabel(tool: string): string {
  return tool.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
}
