import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { GROUP_CHAT, characters } from "./avengers";
import { generateReplies } from "./replies.server";

const chats = [GROUP_CHAT, ...characters.map((c) => c.name)];

const schema = z.object({
  chat: z.string().refine((c) => chats.includes(c)),
  history: z
    .array(z.object({ sender: z.string().max(60), text: z.string().max(2000) }))
    .min(1)
    .max(20),
  player: z.object({
    name: z.string().max(60),
    codename: z.string().max(60),
    bio: z.string().max(500),
  }),
});

export const getReplies = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => generateReplies(data));
