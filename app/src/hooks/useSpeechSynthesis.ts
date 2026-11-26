import { useCallback, useEffect, useState } from 'react'

interface UseSpeechSynthesisResult {
  isSpeaking: boolean
  isSupported: boolean
  speak: (text: string) => void
  cancel: () => void
}

/** Reads the agent's replies aloud via the browser's built-in speech synthesis. */
export function useSpeechSynthesis(): UseSpeechSynthesisResult {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [isSpeaking, setIsSpeaking] = useState(false)

  useEffect(() => {
    if (!isSupported) return
    // Stop reading aloud if the component using this hook unmounts mid-utterance.
    return () => window.speechSynthesis.cancel()
  }, [isSupported])

  const speak = useCallback(
    (text: string) => {
      if (!isSupported || !text.trim()) return

      window.speechSynthesis.cancel() // never overlap utterances
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'en-IN'
      utterance.rate = 1
      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)

      window.speechSynthesis.speak(utterance)
    },
    [isSupported],
  )

  const cancel = useCallback(() => {
    if (!isSupported) return
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }, [isSupported])

  return { isSpeaking, isSupported, speak, cancel }
}
