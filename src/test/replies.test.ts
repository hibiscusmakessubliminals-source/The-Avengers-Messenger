import { describe, expect, it } from "vitest";

import { GROUP_CHAT, MAX_REPLIES, cleanReplies } from "@/lib/avengers";

describe("cleanReplies", () => {
  it("makes every reply in a private chat come from that character", () => {
    const out = cleanReplies("Thor", [
      { sender: "Tony Stark", text: " HELLO FRIEND " },
      { sender: "Thor", text: "" },
    ]);
    expect(out).toEqual([{ sender: "Thor", text: "HELLO FRIEND" }]);
  });

  it("lets only team members speak in the group chat, never the player", () => {
    const out = cleanReplies(GROUP_CHAT, [
      { sender: "You", text: "hi" },
      { sender: "Loki", text: "hi" },
      { sender: "Steve Rogers", text: "Welcome aboard." },
    ]);
    expect(out).toEqual([{ sender: "Steve Rogers", text: "Welcome aboard." }]);
  });

  it(`keeps at most ${MAX_REPLIES} replies`, () => {
    const many = Array.from({ length: 6 }, () => ({ sender: "Wong", text: "No." }));
    expect(cleanReplies(GROUP_CHAT, many)).toHaveLength(MAX_REPLIES);
  });

  it("returns nothing for a chat that does not exist", () => {
    expect(cleanReplies("Nobody", [{ sender: "Thor", text: "hi" }])).toEqual([]);
  });
});
