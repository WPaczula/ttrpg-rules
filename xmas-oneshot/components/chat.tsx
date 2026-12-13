"use client"

import { useEffect, useRef, useState } from "react"
import { useChat } from "@ai-sdk/react"
import ReactMarkdown from "react-markdown"

const STARTERS = [
  "🧊 A yeti lumberjack",
  "🪖 A nutcracker guardian",
  "🧝 A sneaky workshop elf",
  "🦌 A reindeer-rider ranger",
  "🎁 A living toy come to life",
]

const WELCOME = `# 🎄 Welcome to the North Pole!

Tell me what **festive creature, hero or toy** you want to play in our Christmas one-shot — a yeti, an elf, a nutcracker, a snowman, anything. I'll match it to a real Daggerheart **ancestry, community and class** and we'll build your character together.

*No sign-up. Nothing is saved — copy your finished card before you leave.*`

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
  backstory: string
}

const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`)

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
            <span>{k.slice(0, 3).toUpperCase()}</span>
            <strong>{fmt(v)}</strong>
          </div>
        ))}
      </div>
      <Row label="Ancestry features" items={c.ancestryFeatures} />
      <Row label="Equipment" items={c.equipment} />
      <Row label="Experiences" items={c.experiences.map((e) => `${e} +2`)} />
      <Row label="Domain cards" items={c.domainCards} />
      <p className="backstory">{c.backstory}</p>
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
  const { messages, sendMessage, status, error } = useChat()
  const [input, setInput] = useState("")
  const endRef = useRef<HTMLDivElement>(null)
  const busy = status === "submitted" || status === "streaming"

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages, status])

  const send = (text: string) => {
    const t = text.trim()
    if (!t || busy) return
    sendMessage({ text: t })
    setInput("")
  }

  return (
    <div className="app">
      <div className="snow" aria-hidden />
      <header>
        <h1>❄️ Christmas One-Shot Character Chat</h1>
      </header>

      <main>
        <div className="bubble bot">
          <ReactMarkdown>{WELCOME}</ReactMarkdown>
          {messages.length === 0 && (
            <div className="chips">
              {STARTERS.map((s) => (
                <button key={s} onClick={() => send(`I'd like to play ${s.slice(3).toLowerCase()}.`)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {messages.map((m) => (
          <div key={m.id}>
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
                  <div key={i} className="bubble bot">Wrapping your character… 🎀</div>
                )
              }
              return null
            })}
          </div>
        ))}

        {status === "submitted" && <div className="bubble bot dots">🎄 …</div>}
        {error && <div className="bubble bot err">Something went wrong. Try again in a moment.</div>}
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
          placeholder={busy ? "Santa's elves are thinking…" : "Describe your festive character…"}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              send(input)
            }
          }}
        />
        <button type="submit" disabled={busy || !input.trim()}>Send 🎁</button>
      </form>
      <footer>
        Uses material from the Daggerheart SRD 1.0, © Critical Role, LLC under the{" "}
        <a href="https://darringtonpress.com/license/">DPCGL</a>. Not affiliated with Critical Role or Darrington Press.
      </footer>
    </div>
  )
}
