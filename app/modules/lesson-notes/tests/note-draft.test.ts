import { describe, expect, it } from "vitest";
import { MAX_NOTE_LENGTH } from "~/lib/notes";
import { noteDraft } from "../index";

describe("noteDraft", () => {
  it("refuses an empty note and counts every character", () => {
    const draft = noteDraft("");

    expect(draft.blank).toBe(true);
    expect(draft.length).toBe(0);
    expect(draft.overLimit).toBe(false);
    expect(draft.canSave).toBe(false);
    expect(draft.limit).toBe(MAX_NOTE_LENGTH);
    expect(draft.counter).toBe("0 / 2,000");
  });

  it("treats whitespace as nothing to save", () => {
    const draft = noteDraft("   ");

    expect(draft.blank).toBe(true);
    expect(draft.length).toBe(3);
    expect(draft.canSave).toBe(false);
  });

  it("lets a student save a note inside the limit", () => {
    const body = "  Rewatch the narrowing example  ";
    const draft = noteDraft(body);

    expect(draft.blank).toBe(false);
    expect(draft.length).toBe(body.length);
    expect(draft.length).toBeGreaterThan(body.trim().length);
    expect(draft.overLimit).toBe(false);
    expect(draft.canSave).toBe(true);
    expect(draft.counter).toBe(`${body.length} / 2,000`);
  });

  it("accepts a note that is exactly at the limit", () => {
    const body = "a".repeat(MAX_NOTE_LENGTH);
    const draft = noteDraft(body);

    expect(draft.length).toBe(MAX_NOTE_LENGTH);
    expect(draft.overLimit).toBe(false);
    expect(draft.canSave).toBe(true);
    expect(draft.counter).toBe("2,000 / 2,000");
  });

  it("blocks a note one character over the limit", () => {
    const draft = noteDraft("a".repeat(MAX_NOTE_LENGTH + 1));

    expect(draft.overLimit).toBe(true);
    expect(draft.blank).toBe(false);
    expect(draft.canSave).toBe(false);
    expect(draft.counter).toBe("2,001 / 2,000");
  });

  it("uses the limit it was given", () => {
    const draft = noteDraft("abcd", 3);

    expect(draft.limit).toBe(3);
    expect(draft.length).toBe(4);
    expect(draft.overLimit).toBe(true);
    expect(draft.canSave).toBe(false);
    expect(draft.counter).toBe("4 / 3");
  });
});
