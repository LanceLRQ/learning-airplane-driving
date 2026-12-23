export type NarrationState = 'idle' | 'preparing' | 'speaking' | 'unavailable'

export function createNarrator(browser: Window, change: (state: NarrationState) => void) {
  let interrupt: (() => void) | undefined

  function play(text: string) {
    interrupt?.()
    let synth: SpeechSynthesis
    let line: SpeechSynthesisUtterance | undefined
    let started = false
    const deadline = browser.setTimeout(() => finish('unavailable',true),3000)
    interrupt = cancel
    change('preparing')
    read()

    function cancel() {
      finish('idle',true)
    }

    function finish(state: 'idle' | 'unavailable', abort = false) {
      // 已排队的旧事件可能在下一次点播后才到达。
      if (interrupt !== cancel) return
      interrupt = undefined
      browser.clearTimeout(deadline)
      synth?.removeEventListener?.('voiceschanged',read)
      if (line) {
        line.onstart = line.onend = line.onerror = null
        if (abort) {
          try { synth.cancel() } catch { state = 'unavailable' }
        }
      }
      change(state)
    }

    function read() {
      if (interrupt !== cancel || line) return
      try {
        synth = browser.speechSynthesis
        const Utterance = (browser as Window & typeof globalThis).SpeechSynthesisUtterance
        if (!synth?.cancel || !Utterance) return finish('unavailable')
        const voices = synth.getVoices().filter(voice => voice.localService === true &&
          /^(zh|cmn)([-_](Hans|Hant))?([-_](CN|SG|TW))?$/i.test(voice.lang) &&
          !/粤|粵|廣東話|广东话|cantonese|\byue\b/i.test(voice.name))
        const voice = voices.find(v => /[-_](CN|Hans)$/i.test(v.lang)) ?? voices[0]
        if (!voice) return synth.addEventListener('voiceschanged',read)
        synth.removeEventListener?.('voiceschanged',read)
        line = new Utterance(text)
        line.voice = voice
        line.lang = voice.lang
        line.onstart = () => {
          if (interrupt !== cancel) return
          started = true
          browser.clearTimeout(deadline)
          change('speaking')
        }
        line.onend = () => finish(started ? 'idle' : 'unavailable')
        line.onerror = () => finish('unavailable')
        synth.speak(line)
      } catch {
        finish('unavailable')
      }
    }
  }

  function stop() {
    if (interrupt) interrupt()
    else change('idle')
  }

  return { play, stop }
}
