import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraft = {
  length: number;
  limit: number;
  overLimit: boolean;
  blank: boolean;
  canSave: boolean;
  counter: string;
};

export function noteDraft(body: string): NoteDraft {
  const length = body.length;
  const blank = body.trim().length === 0;
  const overLimit = length > MAX_NOTE_LENGTH;

  return {
    length,
    limit: MAX_NOTE_LENGTH,
    overLimit,
    blank,
    canSave: !blank && !overLimit,
    counter: `${length.toLocaleString("en")} / ${MAX_NOTE_LENGTH.toLocaleString("en")}`,
  };
}
