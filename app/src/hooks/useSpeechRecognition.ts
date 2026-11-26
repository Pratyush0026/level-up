import { useCallback, useRef, useState } from 'react'

const SpeechRecognitionApi: (new () => SpeechRecognition) | undefined =
  typeof window !== 'undefined' ? window.SpeechRecognition ?? window.webkitSpeechRecognition : undefined

interface UseSpeechRecognitionOptions {
  onResult: (transcript: string) => void
  onError?: (message: string) => void
}

interface UseSpeechRecognitionResult {
  isListening: boolean
  isSupported: boolean
  start: () => Promise<void>
  stop: () => void
}

/**
 * Wraps the Web Speech recognition API and asks for microphone access
 * explicitly via getUserMedia first, so the browser always shows a
 * permission prompt rather than silently failing.
 */
export function useSpeechRecognition({ onResult, onError }: UseSpeechRecognitionOptions): UseSpeechRecognitionResult {
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
  }, [])

  const start = useCallback(async () => {
    if (!SpeechRecognitionApi) {
      onError?.("Voice input isn't supported on this browser.")
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
    } catch {
      onError?.('Microphone permission was denied.')
      return
    }

    const recognition = new SpeechRecognitionApi()
    recognition.lang = 'en-IN'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => setIsListening(true)
    recognition.onend = () => setIsListening(false)
    recognition.onerror = (event) => {
      setIsListening(false)
      onError?.(
        event.error === 'not-allowed'
          ? 'Microphone permission was denied.'
          : "Didn't catch that. Please try again.",
      )
    }
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      if (transcript) onResult(transcript)
    }

    recognitionRef.current = recognition
    recognition.start()
  }, [onResult, onError])

  return { isListening, isSupported: Boolean(SpeechRecognitionApi), start, stop }
}
