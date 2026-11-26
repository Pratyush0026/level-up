interface SuggestedChipsProps {
  chips: string[]
  disabled: boolean
  onSelect: (chip: string) => void
}

export default function SuggestedChips({ chips, disabled, onSelect }: SuggestedChipsProps) {
  if (chips.length === 0) return null

  return (
    <div className="fas-chips">
      {chips.map((chip) => (
        <button
          key={chip}
          type="button"
          className="fas-chip"
          disabled={disabled}
          onClick={() => onSelect(chip)}
        >
          {chip}
        </button>
      ))}
    </div>
  )
}
