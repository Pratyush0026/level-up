import { useAppDispatch, useAppSelector } from '../store/hooks'
import { sheetOpened } from '../store/financialAgentSlice'
import aiFloaterIcon from '../assets/icons/ai-floater.svg'
import './AIFloater.css'


export default function AIFloater() {
  const dispatch = useAppDispatch()
  const isSheetOpen = useAppSelector((state) => state.financialAgent.isOpen)

  if (isSheetOpen) return null

  return (
    <button
      type="button"
      className="ai-floater"
      onClick={() => dispatch(sheetOpened())}
      aria-label="Open AI financial assistant"
    >
      <img className="ai-floater__img" src={aiFloaterIcon} alt="" />
    </button>
  )
}
