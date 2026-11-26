import { Mic } from 'lucide-react'
import { useAppDispatch } from '../../store/hooks'
import { sendFinancialAgentMessage, sheetOpened } from '../../store/financialAgentSlice'
import './MoneyAssistantCard.css'

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import aiSparkleIcon from '../../assets/icons/ai-sparkle.svg'
import piggyBankIcon from '../../assets/icons/piggy-bank.svg'
import loanIcon from '../../assets/icons/quick-loan.svg'
import investIcon from '../../assets/icons/quick-invest.svg'

const QUICK_PROMPTS = [
  { icon: piggyBankIcon, label: 'Need ₹50k urgently' },
  { icon: loanIcon, label: 'Best loan' },
  { icon: investIcon, label: 'Where should I invest?' },
]

export default function MoneyAssistantCard() {
  const dispatch = useAppDispatch()

  const openSheet = (prompt?: string) => {
    dispatch(sheetOpened())
    if (prompt) dispatch(sendFinancialAgentMessage(prompt))
  }

  return (
    <div className="money-assistant-card">
      <p className="money-assistant-card__eyebrow">I'm your AI financial assistant</p>

      <div className="money-assistant-card__heading-row">
        <h3 className="money-assistant-card__heading">How can I help you today?</h3>
        <span className="money-assistant-card__ai-badge">
          AI
          <img src={aiSparkleIcon} alt="" />
        </span>
      </div>

      <div className="money-assistant-card__prompts">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt.label}
            type="button"
            className="money-assistant-card__prompt"
            onClick={() => openSheet(prompt.label)}
          >
            <img src={prompt.icon} alt="" />
            {prompt.label}
          </button>
        ))}
      </div>

      <button type="button" className="money-assistant-card__input" onClick={() => openSheet()}>
        <span>Ask me anything about money</span>
        <Mic size={18} />
      </button>
    </div>
  )
}
