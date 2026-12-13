import { tool } from "ai"
import { z } from "zod"
import {
  SRD_ANCESTRIES,
  SRD_CLASSES,
  SRD_COMMUNITIES,
  SRD_SUBCLASSES,
} from "@/lib/srd-data"

const feats = (fs: { name: string; text: string }[]) =>
  fs.map((f, i) => `  ${i}. ${f.name}: ${f.text}`).join("\n")

const find = <T extends { name: string }>(list: T[], name: string) =>
  list.find((x) => x.name.toLowerCase() === name.trim().toLowerCase())

export const tools = {
  lookup_ancestry: tool({
    description:
      "Get the description and the two features of a Daggerheart ancestry. Use before presenting ancestry options.",
    inputSchema: z.object({ name: z.string().describe("e.g. Giant, Halfling, Clank") }),
    execute: async ({ name }) => {
      const a = find(SRD_ANCESTRIES, name)
      if (!a) return `Unknown ancestry. Valid: ${SRD_ANCESTRIES.map((x) => x.name).join(", ")}`
      return `${a.name}\n${a.description}\nFeatures (pick one; Mixed Ancestry takes feature 0 from one and feature 1 from the other):\n${feats(a.features)}`
    },
  }),
  lookup_community: tool({
    description: "Get the description and feature of a Daggerheart community.",
    inputSchema: z.object({ name: z.string().describe("e.g. Ridgeborne") }),
    execute: async ({ name }) => {
      const c = find(SRD_COMMUNITIES, name)
      if (!c) return `Unknown community. Valid: ${SRD_COMMUNITIES.map((x) => x.name).join(", ")}`
      return `${c.name}\n${c.description}\n${c.note}\n${feats(c.features)}`
    },
  }),
  lookup_class: tool({
    description:
      "Get a Daggerheart class: domains, starting HP/evasion, suggested traits and gear, hope feature, class features and subclass names.",
    inputSchema: z.object({ name: z.string().describe("e.g. Warrior") }),
    execute: async ({ name }) => {
      const c = find(SRD_CLASSES, name)
      if (!c) return `Unknown class. Valid: ${SRD_CLASSES.map((x) => x.name).join(", ")}`
      return [
        `${c.name} — ${c.description}`,
        `Domains: ${c.domains.join(" + ")} | Subclasses: ${c.subclasses.join(", ")}`,
        `Starting HP ${c.hp}, Evasion ${c.evasion}`,
        `Suggested traits: ${c.suggestedTraits}`,
        `Suggested gear: ${c.suggestedPrimary}; ${c.suggestedSecondary}; ${c.suggestedArmor}`,
        `Hope feature — ${c.hopeFeature.name}: ${c.hopeFeature.text}`,
        `Class features:\n${feats(c.features)}`,
      ].join("\n")
    },
  }),
  lookup_subclass: tool({
    description: "Get a Daggerheart subclass with its foundation features.",
    inputSchema: z.object({ name: z.string().describe("e.g. Call of the Brave") }),
    execute: async ({ name }) => {
      const s = find(SRD_SUBCLASSES, name)
      if (!s) return `Unknown subclass. Valid: ${SRD_SUBCLASSES.map((x) => x.name).join(", ")}`
      return `${s.name} — ${s.description}\nSpellcast trait: ${s.spellcastTrait}\nFoundation:\n${feats(s.foundation)}`
    },
  }),
  finalize_character: tool({
    description:
      "Show the finished character as a summary card. Call once, when every step is done. Nothing is saved anywhere — this only displays the card. All text fields in Polish; ancestry/community/class/subclass as 'Polish name (English SRD name)'.",
    inputSchema: z.object({
      name: z.string(),
      concept: z.string().describe("One-line Christmas concept, e.g. 'Yeti lumberjack of the North Pole'"),
      ancestry: z.string().describe("SRD ancestry (or 'A + B' for Mixed Ancestry)"),
      ancestryFeatures: z.array(z.string()).describe("Chosen ancestry feature name(s)"),
      community: z.string(),
      className: z.string(),
      subclass: z.string(),
      traits: z.object({
        agility: z.number().int(),
        strength: z.number().int(),
        finesse: z.number().int(),
        instinct: z.number().int(),
        presence: z.number().int(),
        knowledge: z.number().int(),
      }),
      equipment: z.array(z.string()).describe("Weapons, armor, items — with festive flavor"),
      experiences: z.array(z.string()).describe("Two experience phrases (+2 each)"),
      domainCards: z.array(z.string()).describe("Two level-1 domain cards"),
      backstory: z.string().describe("2-4 sentences"),
    }),
    execute: async (c) => c,
  }),
}
