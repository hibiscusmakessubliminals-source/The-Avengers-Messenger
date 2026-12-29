import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft, Bell, BookOpen, CalendarDays, Camera, Check, ChevronRight, Clock3,
  Coffee, Heart, Home, Mail, MessageCircle, MoreHorizontal, Phone, PhoneCall,
  PhoneMissed, Play, Plus, Send, Settings, Shield, Sparkles, Star, UserRound,
  Users, X, Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  GROUP_CHAT, STORAGE, characters, defaultProfile, events, groupSeed, readStored,
  writeStored, type Conversations, type GameEvent, type Message, type Profile,
  type Relationships,
} from "@/lib/avengers";
import { getReplies } from "@/lib/replies.functions";

export const Route = createFileRoute("/")({ component: AvengersGame });

type Screen = "home" | "chats" | "dms" | "calls" | "email" | "story" | "events" | "notifications" | "relationships" | "gallery" | "profile" | "settings";
type Relationship = { hearts: number; trust: number; heartbreaks: number; friendship: number };
type Email = { from: string; subject: string; body: string; time: string; read?: boolean };
type CallRecord = { name: string; time: string; missed: boolean };
type StoryBeat = { speaker: string; text: string; options?: { label: string; target: number; person: string; hearts: number; trust: number }[] };

const navItems: { id: Screen; label: string; icon: typeof MessageCircle }[] = [
  { id: "chats", label: "Chats", icon: MessageCircle },
  { id: "calls", label: "Calls", icon: Phone },
  { id: "story", label: "Story", icon: BookOpen },
  { id: "events", label: "Events", icon: CalendarDays },
  { id: "profile", label: "Profile", icon: UserRound },
];
const initialEmails: Email[] = [
  { from: "Tony Stark", subject: "Welcome to the Tower", body: "Welcome aboard, Gold. Your access credentials are active. Please do not touch anything labeled experimental. That warning is mostly for Lang.", time: "Today · 8:15 AM" },
  { from: "Steve Rogers", subject: "Training schedule", body: "Whenever you're ready, I'd be happy to show you around the training room. No pressure. We can start with the basics.", time: "Yesterday · 6:42 PM" },
  { from: "Wong", subject: "A note about the portal", body: "Please refrain from opening portals in the kitchen. The last incident involved three ducks and a very confused delivery driver.", time: "Yesterday · 2:10 PM" },
];
const story: StoryBeat[] = [
  { speaker: "NARRATOR", text: "Stark Tower is quieter than usual. Evening light spills across the common room as you step inside. A familiar voice calls from the sofa." },
  { speaker: "Steve Rogers", text: "Hey, Gold. I was hoping I'd catch you. How are you settling in?" , options: [
    { label: "I'm starting to feel at home, actually.", target: 2, person: "Steve Rogers", hearts: 2, trust: 2 },
    { label: "Still figuring everyone out. It's a lot.", target: 3, person: "Steve Rogers", hearts: 1, trust: 2 },
    { label: "Is this a surprise evaluation?", target: 4, person: "Steve Rogers", hearts: 1, trust: 0 },
  ]},
  { speaker: "Steve Rogers", text: "Good. You deserve to feel that way. This place can be chaotic, but you're one of us now. If you need anything, you can come to me." },
  { speaker: "Steve Rogers", text: "That's fair. It takes time. Nobody expects you to have everything figured out on day one. We're here if you need us." },
  { speaker: "Steve Rogers", text: "Only if you count making sure you aren't secretly a HYDRA agent. Kidding. Mostly. You're doing fine, kid." },
];
const emoji = (name: string) => characters.find((c) => c.name === name)?.emoji ?? (name === GROUP_CHAT ? "🏙️" : "💬");
const timeNow = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function AvengersGame() {
  const [screen, setScreen] = useState<Screen>("home");
  const [chat, setChat] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [conversations, setConversations] = useState<Conversations>({});
  const [notifications, setNotifications] = useState<string[]>([]);
  const [relationships, setRelationships] = useState<Relationships>({});
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [emails, setEmails] = useState<Email[]>(initialEmails);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [activeCall, setActiveCall] = useState<string | null>(null);
  const [missedCall, setMissedCall] = useState(false);
  const [openEvent, setOpenEvent] = useState<GameEvent | null>(null);
  const [storyIndex, setStoryIndex] = useState(0);
  const [storyStarted, setStoryStarted] = useState(false);
  const [gallery, setGallery] = useState<string[]>([]);
  const [waitingOn, setWaitingOn] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [eventUnlocked, setEventUnlocked] = useState<string[]>(["Kitchen Chaos", "Training with Steve"]);
  const [eventHistory, setEventHistory] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const fetchReplies = useServerFn(getReplies);

  useEffect(() => {
    setConversations(readStored<Conversations>(STORAGE.chats, {}));
    setNotifications(readStored<string[]>(STORAGE.notifications, []));
    setRelationships(readStored<Relationships>(STORAGE.relationships, {}));
    setProfile({ ...defaultProfile, ...readStored<Partial<Profile>>(STORAGE.profile, {}) });
    setEmails(readStored<Email[]>("avengersEmails", initialEmails));
    setCalls(readStored<CallRecord[]>("avengersCalls", []));
    setGallery(readStored<string[]>("avengersGallery", []));
    setEventUnlocked(readStored<string[]>("avengersUnlockedEvents", ["Kitchen Chaos", "Training with Steve"]));
    setEventHistory(readStored<string[]>("avengersEventHistory", []));
    setLoaded(true);
  }, []);

  useEffect(() => { if (loaded) writeStored(STORAGE.chats, conversations); }, [loaded, conversations]);
  useEffect(() => { if (loaded) writeStored(STORAGE.notifications, notifications); }, [loaded, notifications]);
  useEffect(() => { if (loaded) writeStored(STORAGE.relationships, relationships); }, [loaded, relationships]);
  useEffect(() => { if (loaded) writeStored("avengersEmails", emails); }, [loaded, emails]);
  useEffect(() => { if (loaded) writeStored("avengersCalls", calls); }, [loaded, calls]);
  useEffect(() => { if (loaded) writeStored("avengersGallery", gallery); }, [loaded, gallery]);
  useEffect(() => { if (loaded) writeStored("avengersUnlockedEvents", eventUnlocked); }, [loaded, eventUnlocked]);
  useEffect(() => { if (loaded) writeStored("avengersEventHistory", eventHistory); }, [loaded, eventHistory]);

  // Light in-app simulation: occasional messages arrive while the game is open.
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setInterval(() => {
      const roll = Math.random();
      if (roll < 0.34) {
        const person = characters[Math.floor(Math.random() * characters.length)] ?? characters[0]!;
        const lines: Record<string, string[]> = {
          "Thor": ["GOLDEN ONE. IMPORTANT QUESTION. CAN A HORSE BE A ROOMMATE?", "I HAVE DEFEATED THE MICROWAVE. IT BEEPED FIRST.", "THE SKY IS VERY LARGE TODAY. I THOUGHT YOU SHOULD KNOW."],
          "Tony Stark": ["Reminder: lab access is a privilege. A privilege I may revoke from Lang.", "Anyone seen my red screwdriver? The expensive one. They're all expensive."],
          "Natasha Romanoff": ["You settling in okay?", "Keep your head up. You're doing fine."],
          "Scott Lang": ["Hypothetically, how bad is it if I borrowed a quinjet?", "Hey! Movie night? I have opinions."],
          "Peter Parker": ["I found the best bodega near the tower. This is important information."],
        };
        const options = lines[person.name] ?? ["Hey, just checking in. How's your day going?"];
        const line = options[Math.floor(Math.random() * options.length)] ?? "Hey, just checking in.";
        setConversations((prev) => ({ ...prev, [person.name]: [...(prev[person.name] ?? []), { sender: person.name, text: line, time: Date.now() }] }));
        setNotifications((prev) => [`New message from ${person.name}`, ...prev].slice(0, 30));
      } else if (roll < 0.48) {
        setNotifications((prev) => ["New Stark Tower bulletin: check the Events tab.", ...prev].slice(0, 30));
      }
    }, 90000);
    return () => window.clearInterval(timer);
  }, [loaded]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [chat, conversations, waitingOn]);

  const relationship = (name: string): Relationship => ({ hearts: 0, trust: 0, heartbreaks: 0, friendship: 0, ...(relationships[name] ?? {}) });
  const changeRelationship = (name: string, hearts: number, trust: number, heartbreaks = 0) => {
    setRelationships((prev) => {
      const old = { hearts: 0, trust: 0, heartbreaks: 0, friendship: 0, ...(prev[name] ?? {}) };
      return { ...prev, [name]: { hearts: Math.max(0, old.hearts + hearts), trust: Math.max(0, old.trust + trust), heartbreaks: Math.max(0, old.heartbreaks + heartbreaks), friendship: Math.max(0, old.friendship + Math.max(0, hearts) + Math.max(0, trust)) } };
    });
  };
  const append = (room: string, message: Message) => setConversations((prev) => ({ ...prev, [room]: [...(prev[room] ?? []), message] }));
  const openChat = (name: string) => {
    setChat(name); setScreen("chats"); setDraft("");
    setConversations((prev) => prev[name] ? prev : ({ ...prev, [name]: name === GROUP_CHAT ? groupSeed : [] }));
  };
  const sendMessage = async (text: string) => {
    if (!chat || waitingOn) return;
    const room = chat;
    const mine: Message = { sender: "You", text, time: Date.now() };
    const history = [...(conversations[room] ?? []), mine].slice(-20).map((m) => ({ sender: m.sender, text: m.text.slice(0, 2000) }));
    append(room, mine); setDraft("");
    if (room !== GROUP_CHAT) changeRelationship(room, 1, 1);
    else if (/thank|help|appreciate|sorry|glad|friend/i.test(text)) changeRelationship("Steve Rogers", 1, 1);
    else if (/thor|thunder|toaster|horse/i.test(text)) changeRelationship("Thor", 1, 0);
    setWaitingOn(room);
    try {
      const result = await fetchReplies({ data: { chat: room, history, player: { name: profile.name, codename: profile.codename, bio: profile.bio } } });
      if (result.error) toast.error(result.error === "credits" ? "The team can't reply right now: this app is out of AI credits." : "The team is busy right now. Try again soon.");
      for (const reply of result.replies) { await wait(650); append(room, { ...reply, time: Date.now() }); }
    } catch { toast.error("No reply came through. Try sending again."); }
    finally { setWaitingOn(null); }
  };
  const submitMessage = (e: FormEvent) => { e.preventDefault(); if (draft.trim()) void sendMessage(draft.trim()); };
  const startCall = (name: string) => { setActiveCall(name); setMissedCall(false); setCalls((prev) => [{ name, time: timeNow(), missed: false }, ...prev]); };
  const finishCall = (missed: boolean) => { if (activeCall) { setCalls((prev) => [{ name: activeCall, time: timeNow(), missed }, ...prev.slice(1)]); setNotifications((prev) => [`${missed ? "Missed" : "Completed"} call with ${activeCall}`, ...prev]); } setActiveCall(null); setMissedCall(missed); };
  const startEvent = (event: GameEvent) => { setOpenEvent(event); setEventHistory((prev) => prev.includes(event.title) ? prev : [...prev, event.title]); };
  const storyChoice = (choice: NonNullable<StoryBeat["options"]>[number]) => { changeRelationship(choice.person, choice.hearts, choice.trust); setStoryIndex(choice.target); toast.success(`${choice.hearts > 0 ? `+${choice.hearts} hearts` : ""} ${choice.trust > 0 ? `· +${choice.trust} trust` : ""}`); };
  const unreadCount = notifications.length;
  const recentChats = useMemo(() => [GROUP_CHAT, ...characters.map((c) => c.name)].sort((a, b) => (conversations[b]?.at(-1)?.time ?? 0) - (conversations[a]?.at(-1)?.time ?? 0)), [conversations]);

  const titleFor = (s: Screen) => ({ home: "Stark Tower", chats: chat ?? "Chatrooms", dms: "Private Messages", calls: "Phone", email: "Mail", story: "Story Mode", events: "Events", notifications: "Notifications", relationships: "Friendship", gallery: "Gallery", profile: "My Profile", settings: "Settings" })[s];
  const go = (s: Screen) => { setChat(null); setScreen(s); setMoreOpen(false); };

  return (
    <div className="mm-app">
      <div className="mm-device">
        <header className="mm-topbar">
          <button className="mm-icon-btn" aria-label="Home" onClick={() => go("home")}><Home size={18}/></button>
          <div className="mm-brand"><div className="mm-brand-title">The Avengers 🏙️</div><div className="mm-brand-sub">STARK TOWER · {titleFor(screen).toUpperCase()}</div></div>
          <button className="mm-icon-btn mm-notify" aria-label="Notifications" onClick={() => go("notifications")}><Bell size={18}/>{unreadCount > 0 && <i/>}</button>
        </header>

        {screen === "home" && <HomeScreen profile={profile} onGo={go} onChat={openChat} notifications={notifications} />}
        {screen === "chats" && (chat ? <ChatScreen title={chat} messages={conversations[chat] ?? []} draft={draft} setDraft={setDraft} onSubmit={submitMessage} waiting={waitingOn === chat} onBack={() => setChat(null)} endRef={endRef} onCall={() => startCall(chat)} /> : <ChatList conversations={conversations} recentChats={recentChats} onChat={openChat} onDms={() => go("dms")} />)}
        {screen === "dms" && <ChatList conversations={conversations} recentChats={characters.map((c) => c.name)} onChat={openChat} privateOnly />}
        {screen === "calls" && <CallsScreen calls={calls} onCall={startCall} />}
        {screen === "email" && <EmailScreen emails={emails} selected={selectedEmail} onSelect={(email) => { setSelectedEmail(email); setEmails((prev) => prev.map((e) => e.subject === email.subject ? { ...e, read: true } : e)); }} onBack={() => setSelectedEmail(null)} />}
        {screen === "story" && <StoryScreen started={storyStarted} setStarted={setStoryStarted} index={storyIndex} setIndex={setStoryIndex} onChoice={storyChoice} />}
        {screen === "events" && <EventsScreen unlocked={eventUnlocked} history={eventHistory} onEnter={startEvent} onUnlock={(name) => { setEventUnlocked((prev) => [...prev, name]); setNotifications((prev) => [`New event unlocked: ${name}`, ...prev]); }} />}
        {screen === "notifications" && <NotificationsScreen notifications={notifications} onClear={() => setNotifications([])} onGo={go} />}
        {screen === "relationships" && <RelationshipsScreen relationships={relationships} getRelationship={relationship} onChat={openChat} />}
        {screen === "gallery" && <GalleryScreen gallery={gallery} onSave={(name) => { setGallery((prev) => [...prev, name]); toast.success("Memory added to your gallery."); }} />}
        {screen === "profile" && <ProfileScreen profile={profile} onSave={(p) => { setProfile(p); writeStored(STORAGE.profile, p); toast.success("Profile saved."); }} onRelationships={() => go("relationships")} />}
        {screen === "settings" && <SettingsScreen onReset={() => { if (window.confirm("Reset all Avengers game progress on this device? This cannot be undone.")) { Object.values(STORAGE).forEach((key) => localStorage.removeItem(key)); ["avengersEmails", "avengersCalls", "avengersGallery", "avengersUnlockedEvents", "avengersEventHistory"].forEach((key) => localStorage.removeItem(key)); window.location.reload(); } }} />}

        <nav className="mm-bottom-nav">
          {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={screen === id || (id === "chats" && screen === "dms") ? "active" : ""} onClick={() => go(id)}><Icon size={19}/><span>{label}</span></button>)}
          <button className={moreOpen ? "active" : ""} onClick={() => setMoreOpen((v) => !v)}><MoreHorizontal size={19}/><span>More</span></button>
        </nav>
        {moreOpen && <div className="mm-more-menu">{([{id:"email",label:"Email",icon:Mail},{id:"relationships",label:"Friendship",icon:Heart},{id:"gallery",label:"Gallery",icon:Camera},{id:"notifications",label:"Alerts",icon:Bell},{id:"settings",label:"Settings",icon:Settings}] as const).map(({id,label,icon:Icon}) => <button key={id} onClick={() => go(id)}><Icon size={17}/>{label}<ChevronRight size={15}/></button>)}</div>}
      </div>

      {openEvent && <Modal title={openEvent.title} onClose={() => setOpenEvent(null)}><div className="mm-scene-art">{openEvent.location === "Kitchen" ? "☕" : openEvent.location === "Training Room" ? "🥊" : "🌃"}</div><p>{openEvent.description}</p><p className="mm-muted">LOCATION · {openEvent.location}</p><p className="mm-story-copy">{openEvent.title === "Kitchen Chaos" ? "You find Thor standing triumphantly beside the toaster. A piece of toast is stuck halfway out.\n\nThor: GOLDEN ONE. THE MACHINE HAS CHALLENGED ME. I SHALL NOT BACK DOWN." : openEvent.title === "Training with Steve" ? "Steve offers you a pair of training gloves and a reassuring smile.\n\nSteve: We can take it at your pace. Show me what you've got." : "The tower is alive with activity. Your choices here will shape the team's growing friendship."}</p><Button className="mm-primary-btn w-full" onClick={() => { changeRelationship(openEvent.title === "Kitchen Chaos" ? "Thor" : "Steve Rogers", 1, 1); setOpenEvent(null); toast.success("Friendship increased."); }}>Continue</Button></Modal>}
      {activeCall && <Modal title={`Incoming call · ${activeCall}`} onClose={() => finishCall(true)}><div className="mm-call-screen"><div className="mm-avatar mm-avatar-xl">{emoji(activeCall)}</div><h2>{activeCall}</h2><p className="mm-muted">Stark Tower · Incoming call</p><div className="mm-call-actions"><button className="decline" onClick={() => finishCall(true)}><PhoneMissed/>Decline</button><button className="answer" onClick={() => { const connected = activeCall; setActiveCall(null); setCalls((prev) => [{ name: connected, time: timeNow(), missed: false }, ...prev.slice(1)]); toast.success(`Connected to ${connected}.`); }}><PhoneCall/>Answer</button></div><p className="mm-call-note">Call interface preview · voice calling requires a voice service integration.</p></div></Modal>}
    </div>
  );
}

function Page({ children, className = "" }: { children: ReactNode; className?: string }) { return <main className={`mm-page ${className}`}>{children}</main>; }
function Eyebrow({ children }: { children: ReactNode }) { return <div className="mm-eyebrow">{children}</div>; }
function PageHeading({ title, subtitle }: { title: string; subtitle?: string }) { return <div className="mm-page-heading"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>; }
function Avatar({ name, large = false }: { name: string; large?: boolean }) { return <div className={`mm-avatar ${large ? "mm-avatar-lg" : ""}`}>{emoji(name)}</div>; }
function Tile({ icon: Icon, title, subtitle, onClick, badge }: { icon: typeof MessageCircle; title: string; subtitle: string; onClick: () => void; badge?: string }) { return <button className="mm-tile" onClick={onClick}><span className="mm-tile-icon"><Icon size={19}/></span><span className="mm-tile-copy"><b>{title}</b><small>{subtitle}</small></span>{badge && <i className="mm-count">{badge}</i>}<ChevronRight size={16} className="mm-chevron"/></button>; }
function HomeScreen({ profile, onGo, onChat, notifications }: { profile: Profile; onGo: (s: Screen) => void; onChat: (n: string) => void; notifications: string[] }) {
  return <Page><div className="mm-home-hero"><div className="mm-home-kicker"><Sparkles size={13}/> STARK TOWER NETWORK</div><h1>Good morning,<br/><em>{profile.name || "Avenger"}.</em></h1><p>Your team is online. There's always something happening at the Tower.</p><div className="mm-hero-meta"><span><i className="online-dot"/> 8 members online</span><span>DEC 29 · 2026</span></div></div><Eyebrow>QUICK ACCESS</Eyebrow><div className="mm-quick-grid"><button onClick={() => onChat(GROUP_CHAT)}><Users/><b>Group Chat</b><small>16 members</small></button><button onClick={() => onGo("dms")}><Mail/><b>Private DMs</b><small>Personal messages</small></button><button onClick={() => onGo("calls")}><Phone/><b>Phone</b><small>Call the team</small></button><button onClick={() => onGo("email")}><Mail/><b>Email</b><small>3 new messages</small></button></div><div className="mm-section-row"><Eyebrow>RECENT ACTIVITY</Eyebrow><button onClick={() => onGo("notifications")}>VIEW ALL</button></div>{notifications.length ? <button className="mm-notice-card" onClick={() => onGo("notifications")}><Bell size={18}/><span>{notifications[0]}<small>Latest notification</small></span><ChevronRight size={16}/></button> : <div className="mm-notice-card"><Sparkles size={18}/><span>You're all caught up.<small>New messages will appear here.</small></span></div>}<Eyebrow>THE TEAM</Eyebrow><div className="mm-team-strip">{characters.slice(0, 9).map((c) => <button key={c.name} onClick={() => onChat(c.name)}><Avatar name={c.name}/><small>{c.name.split(" ")[0]}</small></button>)}</div><button className="mm-wide-link" onClick={() => onGo("relationships")}>VIEW FRIENDSHIP PROGRESS <ChevronRight size={15}/></button></Page>;
}
function ChatList({ conversations, recentChats, onChat, onDms, privateOnly = false }: { conversations: Conversations; recentChats: string[]; onChat: (n: string) => void; onDms?: () => void; privateOnly?: boolean }) {
  const names = privateOnly ? recentChats : recentChats;
  return <Page><PageHeading title={privateOnly ? "Private messages" : "Chatrooms"} subtitle={privateOnly ? "One-on-one conversations with the team." : "The latest conversations from Stark Tower."}/>{!privateOnly && <div className="mm-chat-banner" onClick={() => onChat(GROUP_CHAT)}><div className="mm-avatar mm-avatar-lg">🏙️</div><div><b>The Avengers 🏙️</b><small>Group chat · 16 members</small><p>{conversations[GROUP_CHAT]?.at(-1)?.text ?? "Tony: Please don't touch my prototypes."}</p></div><ChevronRight/></div>}<div className="mm-section-row"><Eyebrow>{privateOnly ? "YOUR CONVERSATIONS" : "RECENT CHATS"}</Eyebrow>{onDms && <button onClick={onDms}>PRIVATE DMS</button>}</div>{names.filter((name) => privateOnly || name !== GROUP_CHAT).map((name) => { const last = conversations[name]?.at(-1); return <button key={name} className="mm-chat-row" onClick={() => onChat(name)}><Avatar name={name}/><span className="mm-chat-row-copy"><b>{name}</b><small>{last ? `${last.sender}: ${last.text}` : "Tap to start a conversation"}</small></span><span className="mm-chat-time">{last ? timeNow() : ""}<ChevronRight size={15}/></span></button>; })}</Page>;
}
function ChatScreen({ title, messages, draft, setDraft, onSubmit, waiting, onBack, endRef, onCall }: { title: string; messages: Message[]; draft: string; setDraft: (v: string) => void; onSubmit: (e: FormEvent) => void; waiting: boolean; onBack: () => void; endRef: React.RefObject<HTMLDivElement | null>; onCall: () => void }) {
  return <main className="mm-conversation"><div className="mm-chat-head"><button onClick={onBack}><ArrowLeft size={19}/></button><Avatar name={title}/><div><b>{title}</b><small>{title === GROUP_CHAT ? "16 members · online" : "Active now"}</small></div><button onClick={onCall}><Phone size={18}/></button></div><div className="mm-chat-date">TODAY · STARK TOWER</div><div className="mm-message-list">{messages.map((m, i) => <div key={`${m.time ?? i}-${i}`} className={`mm-message ${m.sender === "You" ? "mine" : "theirs"}`}>{m.sender !== "You" && <Avatar name={m.sender}/>}<div className="mm-message-inner">{m.sender !== "You" && <b>{m.sender}</b>}<div className="mm-bubble">{m.text}</div><small>{m.time ? new Date(m.time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : ""}</small></div></div>)}{waiting && <div className="mm-typing">{title === GROUP_CHAT ? "The team is typing" : `${title} is typing`}<span>•••</span></div>}<div ref={endRef}/></div><form className="mm-compose" onSubmit={onSubmit}><Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message..." aria-label="Write a message"/><Button type="submit" disabled={waiting || !draft.trim()}><Send size={17}/></Button></form></main>;
}
function CallsScreen({ calls, onCall }: { calls: CallRecord[]; onCall: (name: string) => void }) { return <Page><PageHeading title="Phone" subtitle="Reach out to someone at the Tower."/><div className="mm-call-feature"><div className="mm-call-feature-icon"><PhoneCall size={25}/></div><h2>Make a call</h2><p>Choose a teammate to start a call.</p></div><Eyebrow>TEAM DIRECTORY</Eyebrow>{characters.map((c) => <div className="mm-directory-row" key={c.name}><Avatar name={c.name}/><b>{c.name}</b><button onClick={() => onCall(c.name)}><Phone size={17}/></button></div>)}<Eyebrow>RECENT CALLS</Eyebrow>{calls.length ? calls.map((c, i) => <div className="mm-call-history" key={`${c.name}-${i}`}><span className={c.missed ? "missed" : ""}>{c.missed ? <PhoneMissed size={17}/> : <PhoneCall size={17}/>}</span><b>{c.name}</b><small>{c.time}</small></div>) : <p className="mm-muted">No recent calls.</p>}</Page>; }
function EmailScreen({ emails, selected, onSelect, onBack }: { emails: Email[]; selected: Email | null; onSelect: (e: Email) => void; onBack: () => void }) { return <Page>{selected ? <><button className="mm-back-link" onClick={onBack}><ArrowLeft size={16}/> Inbox</button><div className="mm-email-detail"><Eyebrow>MESSAGE FROM {selected.from.toUpperCase()}</Eyebrow><h1>{selected.subject}</h1><small>{selected.time}</small><p>{selected.body}</p><Button className="mm-primary-btn" onClick={() => toast.success("Reply composer is ready for the next update.")}>Reply</Button></div></> : <><PageHeading title="Mail" subtitle="Messages, invitations, and Tower bulletins."/>{emails.map((email) => <button className="mm-email-row" key={email.subject} onClick={() => onSelect(email)}><span className="mm-email-icon"><Mail size={19}/></span><span><b>{email.from}</b><strong>{email.subject}</strong><small>{email.body}</small><i>{email.time}</i></span>{!email.read && <i className="mm-unread-dot"/>}</button>)}</>}</Page>; }
function StoryScreen({ started, setStarted, index, setIndex, onChoice }: { started: boolean; setStarted: (v: boolean) => void; index: number; setIndex: (v: number) => void; onChoice: (c: NonNullable<StoryBeat["options"]>[number]) => void }) { const beat = story[index] ?? story[0]!; return <Page className="mm-story-page">{!started ? <><div className="mm-story-cover"><div className="mm-story-cover-icon">✦</div><Eyebrow>CHAPTER 01 · THE NEW RECRUIT</Eyebrow><h1>Welcome to<br/><em>Stark Tower</em></h1><p>A new chapter begins. Find your place among Earth's Mightiest Heroes.</p><div className="mm-story-cover-meta">PLATONIC FRIENDSHIP ROUTES · INTERACTIVE STORY</div></div><Button className="mm-primary-btn w-full" onClick={() => setStarted(true)}><Play size={16}/> Begin story</Button></> : <><div className="mm-story-scene"><div className="mm-scene-stars">✦　·　✧　　·　✦</div><div className="mm-scene-building">STARK TOWER</div><div className="mm-scene-character">{beat.speaker === "NARRATOR" ? "🌆" : emoji(beat.speaker)}</div></div><div className="mm-dialogue"><Eyebrow>{beat.speaker}</Eyebrow><p>{beat.text}</p>{beat.options ? <div className="mm-choice-list">{beat.options.map((choice) => <button key={choice.label} onClick={() => onChoice(choice)}>{choice.label}<ChevronRight size={16}/></button>)}</div> : <Button className="mm-primary-btn w-full" onClick={() => setIndex(index >= story.length - 1 ? 1 : index + 1)}>{index >= story.length - 1 ? "Replay conversation" : "Continue"}<ChevronRight size={16}/></Button>}</div><div className="mm-story-progress">CHAPTER 01 <span>{index + 1} / {story.length}</span></div></>}</Page>; }
function EventsScreen({ unlocked, history, onEnter, onUnlock }: { unlocked: string[]; history: string[]; onEnter: (e: GameEvent) => void; onUnlock: (n: string) => void }) { const all = [...events, { title: "Rooftop Conversation", description: "Sam has something on his mind and asks if you can meet him upstairs.", location: "Rooftop", unlocked: false }, { title: "Workshop Mystery", description: "Tony needs another set of eyes on a strange reading from the lab.", location: "Workshop", unlocked: false }, { title: "Movie Night", description: "Scott has assembled snacks and a questionable movie lineup.", location: "Common Room", unlocked: false }]; return <Page><PageHeading title="Events" subtitle="Moments happening around Stark Tower."/><div className="mm-event-feature"><CalendarDays/><div><b>YOUR TOWER SCHEDULE</b><small>New encounters unlock as friendships grow.</small></div></div><Eyebrow>IN-PERSON ENCOUNTERS</Eyebrow>{all.map((event) => { const isOpen = unlocked.includes(event.title); return <div className={`mm-event-card ${!isOpen ? "locked" : ""}`} key={event.title}><div className="mm-event-card-top"><span>{event.location.toUpperCase()}</span>{history.includes(event.title) && <i>COMPLETED</i>}</div><h3>{event.title}</h3><p>{event.description}</p>{isOpen ? <Button className="mm-primary-btn" onClick={() => onEnter({ ...event, unlocked: true })}>{history.includes(event.title) ? "Revisit event" : "Enter event"}<ChevronRight size={15}/></Button> : <Button variant="outline" onClick={() => onUnlock(event.title)}><Shield size={14}/> Preview unlock</Button>}</div>; })}</Page>; }
function NotificationsScreen({ notifications, onClear, onGo }: { notifications: string[]; onClear: () => void; onGo: (s: Screen) => void }) { return <Page><div className="mm-section-row"><PageHeading title="Notifications" subtitle="Your latest Tower updates."/><button className="mm-text-btn" onClick={onClear}>CLEAR</button></div>{notifications.length ? notifications.map((n, i) => <button className="mm-notification-row" key={`${n}-${i}`} onClick={() => onGo(n.toLowerCase().includes("event") ? "events" : "dms")}><span><Bell size={18}/></span><b>{n}</b><small>NEW</small></button>) : <div className="mm-empty"><Bell size={28}/><h3>All caught up</h3><p>New messages and event alerts will appear here.</p></div>}</Page>; }
function RelationshipsScreen({ relationships, getRelationship, onChat }: { relationships: Relationships; getRelationship: (n: string) => Relationship; onChat: (n: string) => void }) { return <Page><PageHeading title="Friendship" subtitle="Every teammate has their own story with you."/>{characters.map((c) => { const r = getRelationship(c.name); const level = Math.floor(r.friendship / 5) + 1; return <div className="mm-friend-card" key={c.name}><div className="mm-friend-head"><Avatar name={c.name}/><div><b>{c.name}</b><small>Friendship level {level}</small></div><button onClick={() => onChat(c.name)}><MessageCircle size={17}/></button></div><div className="mm-stat-grid"><span><Heart size={14}/> {r.hearts} hearts</span><span><Shield size={14}/> {r.trust} trust</span><span><Zap size={14}/> {r.heartbreaks} heartbreak</span></div><div className="mm-progress"><i style={{ width: `${Math.min(100, (r.friendship % 5) * 20)}%` }}/></div></div>; })}</Page>; }
function GalleryScreen({ gallery, onSave }: { gallery: string[]; onSave: (n: string) => void }) { const [caption, setCaption] = useState(""); return <Page><PageHeading title="Gallery" subtitle="A collection of memories from your time at the Tower."/><div className="mm-gallery-grid">{gallery.map((item, i) => <div key={`${item}-${i}`} className="mm-gallery-card"><div>✦</div><b>{item}</b></div>)}{!gallery.length && <div className="mm-empty"><Camera size={28}/><h3>No memories yet</h3><p>Save moments from your adventures here.</p></div>}</div><form className="mm-save-memory" onSubmit={(e) => { e.preventDefault(); if (caption.trim()) { onSave(caption.trim()); setCaption(""); } }}><Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Name a memory..."/><Button type="submit" disabled={!caption.trim()}><Plus size={16}/> Save</Button></form></Page>; }
function ProfileScreen({ profile, onSave, onRelationships }: { profile: Profile; onSave: (p: Profile) => void; onRelationships: () => void }) { const [form, setForm] = useState(profile); const set = (key: keyof Profile) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })); return <Page><div className="mm-profile-hero"><div className="mm-profile-avatar">✨</div><h1>{form.name || "Your name"}</h1><p>@{form.username || "username"} · {form.codename || "New recruit"}</p><span>AVENGER INITIATIVE · ACTIVE</span></div><form className="mm-profile-form" onSubmit={(e) => { e.preventDefault(); onSave(form); }}><label>DISPLAY NAME<Input value={form.name} onChange={set("name")}/></label><label>USERNAME<Input value={form.username} onChange={set("username")}/></label><label>CODENAME<Input value={form.codename} onChange={set("codename")}/></label><label>BIO<Textarea value={form.bio} onChange={set("bio")}/></label><Button className="mm-primary-btn w-full" type="submit"><Check size={16}/> Save profile</Button></form><button className="mm-wide-link" onClick={onRelationships}>FRIENDSHIP PROGRESS <ChevronRight size={15}/></button></Page>; }
function SettingsScreen({ onReset }: { onReset: () => void }) { return <Page><PageHeading title="Settings" subtitle="Manage your game experience."/><div className="mm-settings-group"><div><b>Notifications</b><small>In-app message and event alerts</small><span className="mm-setting-status">ENABLED WHILE APP IS OPEN</span></div><div><b>Save data</b><small>Progress is stored in this browser on this device.</small><span className="mm-setting-status">LOCAL SAVE ACTIVE</span></div><div><b>AI conversations</b><small>Character replies use the connected AI service and may have usage limits.</small></div></div><button className="mm-danger-btn" onClick={onReset}>Reset all game progress</button><p className="mm-muted mm-settings-foot">The Avengers 🏙️ · Friendship Edition</p></Page>; }
function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) { return <div className="mm-modal-backdrop" onClick={onClose}><section className="mm-modal" onClick={(e) => e.stopPropagation()}><div className="mm-modal-head"><b>{title}</b><button onClick={onClose}><X size={19}/></button></div>{children}</section></div>; }
