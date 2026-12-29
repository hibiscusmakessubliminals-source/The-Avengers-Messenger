export const GROUP_CHAT = "The Avengers 🏙️";

export type Character = { name: string; emoji: string };

export const characters: Character[] = [
  { name: "Tony Stark", emoji: "🦾" },
  { name: "Natasha Romanoff", emoji: "🕷️" },
  { name: "Steve Rogers", emoji: "🛡️" },
  { name: "Clint Barton", emoji: "🏹" },
  { name: "Thor", emoji: "⚡" },
  { name: "Peter Parker", emoji: "🕸️" },
  { name: "Scott Lang", emoji: "🐜" },
  { name: "Wanda Maximoff", emoji: "🔮" },
  { name: "Sam Wilson", emoji: "🪽" },
  { name: "Bucky Barnes", emoji: "❄️" },
  { name: "Bruce Banner", emoji: "🧪" },
  { name: "Vision", emoji: "💎" },
  { name: "James Rhodes", emoji: "🤖" },
  { name: "Doctor Strange", emoji: "✨" },
  { name: "Wong", emoji: "🥋" },
  { name: "Carol Danvers", emoji: "⭐" },
];

export type Message = { sender: string; text: string; time?: number };
export type Conversations = Record<string, Message[]>;
export type Relationship = { hearts: number; trust: number; heartbreaks: number };
export type Relationships = Record<string, Relationship>;
export type Profile = { name: string; username: string; codename: string; bio: string };

export const defaultProfile: Profile = {
  name: "Hayley",
  username: "goldenhayley",
  codename: "Gold",
  bio: "New Avenger recruit.",
};

export const groupSeed: Message[] = [
  {
    sender: "Tony Stark",
    text: "Good morning. Please tell me nobody touched the suit prototypes.",
  },
  { sender: "Thor", text: "I HAVE DISCOVERED THE TOASTER. IT IS A MIGHTY DEVICE." },
  { sender: "Natasha Romanoff", text: "That is not what a toaster is for." },
];

export type GameEvent = {
  title: string;
  description: string;
  location: string;
  unlocked: boolean;
};

export const events: GameEvent[] = [
  {
    title: "Kitchen Chaos",
    description: "Thor is having an argument with an appliance.",
    location: "Kitchen",
    unlocked: true,
  },
  {
    title: "Training with Steve",
    description: "Steve invites you to practice.",
    location: "Training Room",
    unlocked: true,
  },
  {
    title: "Rooftop Conversation",
    description: "Sam wants to talk.",
    location: "Rooftop",
    unlocked: false,
  },
  {
    title: "Workshop Mystery",
    description: "Tony needs your help.",
    location: "Workshop",
    unlocked: false,
  },
];

// Same storage keys as the original page, so saved progress carries over.
export const STORAGE = {
  chats: "avengersChats",
  notifications: "avengersNotifications",
  relationships: "avengersRelationships",
  profile: "avengersProfile",
} as const;

export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: keep playing without saving.
  }
}

export type Reply = { sender: string; text: string };

export const MAX_REPLIES = 3;

/**
 * Keeps only replies that belong in the chat: in a private chat every reply comes from that
 * character; in the group chat only real team members may speak, never the player.
 */
export function cleanReplies(chat: string, raw: Reply[]): Reply[] {
  const names = new Set(characters.map((c) => c.name));
  const out: Reply[] = [];
  for (const r of raw) {
    const text = r.text.trim();
    if (!text) continue;
    if (chat === GROUP_CHAT) {
      if (!names.has(r.sender)) continue;
      out.push({ sender: r.sender, text });
    } else {
      if (!names.has(chat)) return [];
      out.push({ sender: chat, text });
    }
    if (out.length === MAX_REPLIES) break;
  }
  return out;
}
