"use client"

import { useEffect, useRef, useState } from "react"
import { useChat, type UIMessage } from "@ai-sdk/react"
import ReactMarkdown from "react-markdown"

const STORAGE_KEY = "xmas-oneshot-chat-v1"

const STARTERS = [
  "🧊 Yeti drwal",
  "🪖 Dziadek do orzechów strażnik",
  "🧝 Chytry elf z warsztatu",
  "🦌 Łowca na reniferze",
  "🎁 Ożywiona zabawka",
]

const WELCOME = `# 🎄 Witaj na Biegunie Północnym!

Powiedz mi, **jakim świątecznym stworzeniem, bohaterem lub zabawką** chcesz zagrać w naszym świątecznym one-shocie — yeti, elfem, dziadkiem do orzechów, bałwanem, czymkolwiek. Dopasuję to do prawdziwej **rasy (ancestry), społeczności (community) i klasy** z Daggerheart i razem stworzymy Twoją postać. Mogę też tłumaczyć na polski wszystkie zasady i opisy z gry.

*Bez rejestracji. Rozmowa zapisuje się tylko w Twojej przeglądarce (nie na serwerze) — możesz wrócić do niej później. Żeby zacząć od zera, kliknij „Zacznij od nowa” albo napisz mi o tym. Skopiuj gotową kartę i wyślij ją Wojtkowi.*`

type CharacterCard = {
  name: string
  concept: string
  ancestry: string
  ancestryFeatures: string[]
  community: string
  className: string
  subclass: string
  traits: Record<string, number>
  equipment: string[]
  experiences: string[]
  domainCards: string[]
  hometown: string
  northPoleRole: string
  heartAndFlaw: string
  backstory: string
}

const TRAITS: Record<string, string> = { agility: "ZWI", strength: "SIŁ", finesse: "FIN", instinct: "INS", presence: "PRE", knowledge: "WIE" }
const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`)

function cardToText(c: CharacterCard) {
  const traits = Object.entries(c.traits)
    .map(([k, v]) => `${TRAITS[k] ?? k} ${fmt(v)}`)
    .join(", ")
  return [
    `🎁 ${c.name} — ${c.concept}`,
    `Rasa: ${c.ancestry} | Społeczność: ${c.community} | Klasa: ${c.className} (${c.subclass})`,
    `Cechy: ${traits}`,
    `Cechy rasy: ${c.ancestryFeatures.join("; ")}`,
    `Ekwipunek: ${c.equipment.join("; ")}`,
    `Doświadczenia: ${c.experiences.map((e) => `${e} +2`).join("; ")}`,
    `Karty domen: ${c.domainCards.join("; ")}`,
    `Pochodzenie: ${c.hometown}`,
    `Na Biegunie Północnym: ${c.northPoleRole}`,
    `Serce i słabość: ${c.heartAndFlaw}`,
    `Historia: ${c.backstory}`,
  ].join("\n")
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle")
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState("ok")
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand("copy")
      ta.remove()
      setState(ok ? "ok" : "fail")
    }
    setTimeout(() => setState("idle"), 2500)
  }
  return (
    <>
      <button type="button" className="copy" onClick={copy}>
        {state === "ok" ? "✅ Skopiowano!" : state === "fail" ? "Nie udało się — zaznacz tekst ręcznie" : "📋 Kopiuj kartę"}
      </button>
      <p className="hint">Skopiuj kartę i wyślij ją Wojtkowi w wiadomości prywatnej.</p>
    </>
  )
}

function Card({ c }: { c: CharacterCard }) {
  return (
    <div className="card">
      <h2>🎁 {c.name}</h2>
      <p className="concept">{c.concept}</p>
      <p>
        <b>{c.ancestry}</b> · {c.community} · <b>{c.className}</b> ({c.subclass})
      </p>
      <div className="traits">
        {Object.entries(c.traits).map(([k, v]) => (
          <div key={k}>
            <span>{TRAITS[k] ?? k.slice(0, 3).toUpperCase()}</span>
            <strong>{fmt(v)}</strong>
          </div>
        ))}
      </div>
      <Row label="Cechy rasy" items={c.ancestryFeatures} />
      <Row label="Ekwipunek" items={c.equipment} />
      <Row label="Doświadczenia" items={c.experiences.map((e) => `${e} +2`)} />
      <Row label="Karty domen" items={c.domainCards} />
      <Row label="Pochodzenie" items={[c.hometown]} />
      <Row label="Na Biegunie Północnym" items={[c.northPoleRole]} />
      <Row label="Serce i słabość" items={[c.heartAndFlaw]} />
      <p className="backstory">{c.backstory}</p>
      <CopyButton text={cardToText(c)} />
    </div>
  )
}

function Row({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="row">
      <span className="label">{label}</span>
      <span>{items.join(" · ")}</span>
    </div>
  )
}

export function Chat() {
  const { messages, sendMessage, setMessages, status, error } = useChat()
  const [loaded, setLoaded] = useState(false)
  const [input, setInput] = useState("")
  const endRef = useRef<HTMLDivElement>(null)
  const busy = status === "submitted" || status === "streaming"

  // restore saved conversation (after mount, to avoid hydration mismatch)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length) setMessages(parsed as UIMessage[])
      }
    } catch {
      /* ignore corrupt data */
    }
    setLoaded(true)
  }, [setMessages])

  // the assistant can ask for a reset via the reset_chat tool
  const resetRequested = messages.some((m) =>
    m.parts.some((p) => p.type === "tool-reset_chat" && p.state === "output-available"),
  )

  // save when a response has finished
  useEffect(() => {
    if (!loaded || busy || resetRequested) return
    try {
      if (messages.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      /* storage full or blocked */
    }
  }, [messages, busy, loaded, resetRequested])

  const resetChat = () => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    setMessages([])
    setInput("")
  }

  useEffect(() => {
    if (resetRequested && !busy) resetChat()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetRequested, busy])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages, status])

  const send = (text: string) => {
    const t = text.trim()
    if (!t || busy) return
    if (/^\/(clear|reset|nowa)$/i.test(t)) {
      resetChat()
      return
    }
    sendMessage({ text: t })
    setInput("")
  }

  return (
    <div className="app">
      <div className="snow" aria-hidden />
      <header>
        <h1>❄️ Świąteczny one-shot — kreator postaci</h1>
        {messages.length > 0 && (
          <button
            type="button"
            className="reset"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Wyczyścić rozmowę i zacząć od zera?")) resetChat()
            }}
          >
            ↺ Zacznij od nowa
          </button>
        )}
      </header>

      <main>
        <div className="bubble bot">
          <ReactMarkdown>{WELCOME}</ReactMarkdown>
          {messages.length === 0 && (
            <div className="chips">
              {STARTERS.map((s) => (
                <button key={s} onClick={() => send(`Chcę zagrać: ${s.slice(3).toLowerCase()}.`)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {messages.map((m) => (
          <div key={m.id} className="msg">
            {m.parts.map((p, i) => {
              if (p.type === "text" && p.text) {
                return (
                  <div key={i} className={`bubble ${m.role === "user" ? "user" : "bot"}`}>
                    {m.role === "user" ? p.text : <ReactMarkdown>{p.text}</ReactMarkdown>}
                  </div>
                )
              }
              if (p.type === "tool-finalize_character") {
                return p.state === "output-available" ? (
                  <Card key={i} c={p.output as CharacterCard} />
                ) : (
                  <div key={i} className="bubble bot">Pakuję Twoją postać… 🎀</div>
                )
              }
              return null
            })}
          </div>
        ))}

        {status === "submitted" && <div className="bubble bot dots">🎄 …</div>}
        {error && <div className="bubble bot err">Coś poszło nie tak. Spróbuj za chwilę.</div>}
        <div ref={endRef} />
      </main>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
      >
        <textarea
          value={input}
          rows={1}
          placeholder={busy ? "Myślę…" : "Opisz postać…"}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              send(input)
            }
          }}
        />
        <button type="submit" disabled={busy || !input.trim()}>Wyślij 🎁</button>
      </form>
      <footer>
        Korzysta z materiałów Daggerheart SRD 1.0, © Critical Role, LLC na licencji{" "}
        <a href="https://darringtonpress.com/license/">DPCGL</a>. Tłumaczenie nieoficjalne; bez związku z Critical Role i Darrington Press.
      </footer>
    </div>
  )
}
