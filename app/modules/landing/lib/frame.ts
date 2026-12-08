const column = "mx-auto max-w-6xl px-6";

const classes = {
  header: `${column} flex h-16 items-center justify-between`,
  hero: `${column} py-24 text-left`,
  heroLead: "mt-6 max-w-2xl text-lg text-muted-foreground",
  heroActions: "mt-10 flex items-center justify-start gap-4",
  stat: "text-left",
  statIcon:
    "mb-3 flex size-12 items-center justify-center rounded-lg bg-primary/10",
  footer: `${column} text-left text-sm text-muted-foreground`,
} as const;

export type LandingSlot = keyof typeof classes;

export function landingClass(slot: LandingSlot): string {
  return classes[slot];
}
