import { anthropic } from "@ai-sdk/anthropic"
import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from "ai"
import { SYSTEM_PROMPT } from "@/lib/prompt"
import { tools } from "@/lib/tools"

export const maxDuration = 60

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: anthropic(process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5"),
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: stepCountIs(6),
  })

  return result.toUIMessageStreamResponse()
}
