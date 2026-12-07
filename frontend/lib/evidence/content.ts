import type { Bi } from "../legal/types";

/**
 * Evidence Kit content. Practical guidance written by Pashe Thakbo. Items marked `src` restate a
 * step of the verified evidence guide (library id "guide-evidence") and show its source; the
 * rest are labelled as the team's general advice. No legal claims, no promises.
 */

const b = (bn: string, en: string): Bi => ({ bn, en });

export const evidenceCats = ["threats", "fake", "intimate", "hacked", "money", "stalking"] as const;
export type EvidenceCat = (typeof evidenceCats)[number];

export const catMeta: Record<EvidenceCat, { title: Bi; icon: string }> = {
  threats: { title: b("হুমকি ও ব্ল্যাকমেইল", "Threats and blackmail"), icon: "MessageSquareWarning" },
  fake: { title: b("ভুয়া অ্যাকাউন্ট", "Fake accounts"), icon: "UserX" },
  intimate: { title: b("অন্তরঙ্গ ছবির হুমকি", "Intimate-image threats"), icon: "ImageOff" },
  hacked: { title: b("অ্যাকাউন্ট হ্যাক", "Account hacking"), icon: "KeyRound" },
  money: { title: b("টাকা দাবি", "Financial demands"), icon: "HandCoins" },
  stalking: { title: b("হয়রানি ও নজরদারি", "Harassment and stalking"), icon: "Eye" },
};

export type EvidenceItem = { id: string; icon: string; title: Bi; line: Bi; how: Bi[]; cats: EvidenceCat[]; src?: "guide-evidence" };

const all: EvidenceCat[] = [...evidenceCats];

export const evidenceItems: EvidenceItem[] = [
  {
    id: "screens", icon: "Camera", src: "guide-evidence", cats: ["threats", "fake", "intimate", "money", "stalking"],
    title: b("পুরো স্ক্রিনের স্ক্রিনশট", "Full-screen screenshots"),
    line: b("মেসেজ, পোস্ট বা প্রোফাইল — তারিখ ও সময় যেন দেখা যায়।", "Messages, posts or profiles — with the date and time visible."),
    how: [b("পুরো স্ক্রিন ধরুন, শুধু অংশ কেটে নেবেন না।", "Capture the whole screen, don't crop."), b("প্রেরকের নাম বা আইডি যেন দেখা যায়।", "Make sure the sender's name or ID shows."), b("লম্বা কথোপকথন হলে কয়েকটি স্ক্রিনশটে ধাপে ধাপে নিন।", "For long chats, take several screenshots in order.")],
  },
  {
    id: "links", icon: "Link", src: "guide-evidence", cats: ["threats", "fake", "intimate", "money", "stalking"],
    title: b("লিংক কপি করে রাখুন", "Copy the links"),
    line: b("প্রোফাইল ও পোস্টের লিংক আলাদা করে লিখে রাখুন।", "Note down profile and post links separately."),
    how: [b("পোস্ট বা প্রোফাইলের তিন-বিন্দু মেনু থেকে ‘লিংক কপি’ করুন।", "Use ‘Copy link’ from the post or profile menu."), b("নিচের লগে বা নিজের নোটে পেস্ট করে রাখুন।", "Paste it into the log below or your own notes.")],
  },
  {
    id: "original", icon: "MessageSquareLock", src: "guide-evidence", cats: ["threats", "intimate", "money", "stalking"],
    title: b("মূল মেসেজ মুছবেন না", "Don't delete the original messages"),
    line: b("রাগ বা ভয়ে মুছে ফেললে পরে দেখানো কঠিন হয়।", "Deleting in fear or anger makes it hard to show later."),
    how: [b("চাইলে চ্যাট ‘আর্কাইভ’ বা ‘মিউট’ করুন — মুছবেন না।", "You can archive or mute the chat instead of deleting."), b("ব্লক করার আগে স্ক্রিনশট নিয়ে নিন।", "Take screenshots before blocking.")],
  },
  {
    id: "copy", icon: "FolderLock", src: "guide-evidence", cats: all,
    title: b("কপি আলাদা নিরাপদ জায়গায়", "Keep copies somewhere safe"),
    line: b("ফোন হারালেও যেন প্রমাণ থেকে যায়।", "So the evidence survives even if the phone is lost."),
    how: [b("বিশ্বস্ত কারও কাছে বা নিজের অন্য ডিভাইসে কপি রাখুন।", "Keep a copy with someone you trust or on another device of yours."), b("ফোল্ডারের নাম সাধারণ রাখুন — যেমন ‘নোটস’।", "Give the folder an ordinary name — like ‘Notes’.")],
  },
  {
    id: "timeline", icon: "CalendarClock", cats: all,
    title: b("কবে কী ঘটেছে", "What happened when"),
    line: b("তারিখ ধরে ছোট করে লিখে রাখুন — নিচের লগে লিখতে পারেন।", "Write short dated notes — you can use the log below."),
    how: [b("প্রতিটি ঘটনার তারিখ, প্ল্যাটফর্ম আর এক লাইনের বর্ণনা যথেষ্ট।", "A date, the platform and one line per event is enough."), b("সব মনে না থাকলে যতটুকু মনে আছে ততটুকুই।", "If you don't remember everything, note what you do.")],
  },
  {
    id: "fingerprint", icon: "Fingerprint", cats: all,
    title: b("ফাইলের ডিজিটাল ছাপ", "Digital fingerprint of files"),
    line: b("ছাপ দেখায় যে ফাইলটি পরে বদলানো হয়নি।", "A fingerprint shows the file wasn't changed later."),
    how: [b("নিচের ‘ডিজিটাল ছাপ’ ধাপে ফাইল বেছে নিন।", "Choose files in the ‘Fingerprint’ step below."), b("ফাইল আপনার ডিভাইস থেকে কোথাও যায় না।", "Files never leave your device.")],
  },
  {
    id: "fakeProfile", icon: "UserX", cats: ["fake"],
    title: b("ভুয়া প্রোফাইলের তথ্য", "Details of the fake profile"),
    line: b("নাম, প্রোফাইল ছবি ও আইডি লিংক।", "Name, profile picture and profile link."),
    how: [b("প্রোফাইল পাতার স্ক্রিনশট নিন — লিংকসহ।", "Screenshot the profile page — with the link."), b("কবে থেকে প্রোফাইলটি চোখে পড়েছে, লিখে রাখুন।", "Note when you first noticed it.")],
  },
  {
    id: "fakeContacts", icon: "Users", cats: ["fake"],
    title: b("যাঁরা মেসেজ পেয়েছেন", "People who got messages"),
    line: b("ভুয়া প্রোফাইল থেকে কেউ মেসেজ পেলে তাঁদের স্ক্রিনশট।", "Screenshots from anyone the fake profile messaged."),
    how: [b("বিশ্বস্ত বন্ধুদের অনুরোধ করুন স্ক্রিনশট পাঠাতে।", "Ask trusted friends to send you screenshots."), b("তাঁদেরও প্রোফাইলটি রিপোর্ট করতে বলতে পারেন।", "You can ask them to report the profile too.")],
  },
  {
    id: "noForward", icon: "Ban", cats: ["intimate"],
    title: b("ছবিটি নিজে আর পাঠাবেন না", "Don't forward the image yourself"),
    line: b("প্রমাণ হিসেবেও না — হুমকির মেসেজ ও অ্যাকাউন্টের তথ্যই যথেষ্ট।", "Not even as proof — the threats and account details are enough."),
    how: [b("ছবির বদলে হুমকির মেসেজ, প্রেরকের প্রোফাইল ও লিংক রাখুন।", "Keep the threatening messages, sender profile and links instead of the image."), b("ছবি সরানোর পথ বয়স অনুযায়ী আলাদা — নিচে দেখুন।", "The removal route depends on age — see below.")],
  },
  {
    id: "loginAlerts", icon: "BellRing", cats: ["hacked"],
    title: b("লগইন সতর্কতার স্ক্রিনশট", "Screenshots of login alerts"),
    line: b("অচেনা লগইন বা পাসওয়ার্ড বদলের ইমেইল ও নোটিফিকেশন।", "Unknown sign-ins or password-change emails and notifications."),
    how: [b("ইমেইলটি মুছবেন না; তারিখসহ স্ক্রিনশট নিন।", "Don't delete the email; screenshot it with the date."), b("অ্যাকাউন্টের ‘সক্রিয় ডিভাইস’ তালিকার স্ক্রিনশটও রাখুন।", "Also screenshot the ‘active devices’ list.")],
  },
  {
    id: "recoveryRef", icon: "Hash", cats: ["hacked"],
    title: b("উদ্ধার অনুরোধের নম্বর", "Recovery request references"),
    line: b("প্ল্যাটফর্ম থেকে পাওয়া রেফারেন্স নম্বর বা ইমেইল।", "Reference numbers or emails from the platform."),
    how: [b("অনুরোধ জমা দেওয়ার পরের পাতার স্ক্রিনশট নিন।", "Screenshot the page shown after submitting a request.")],
  },
  {
    id: "payment", icon: "Receipt", cats: ["money"],
    title: b("টাকা চাওয়ার মেসেজ ও রসিদ", "Payment demands and receipts"),
    line: b("কোন নম্বরে, কত টাকা চাওয়া হয়েছে — স্ক্রিনশটে রাখুন।", "Which number, how much — keep it in screenshots."),
    how: [b("ইতিমধ্যে লেনদেন হয়ে থাকলে রসিদ বা ট্রানজেকশন আইডি রাখুন।", "If money was already sent, keep the receipt or transaction ID."), b("টাকা পাঠানোর আগে বিশ্বস্ত কারও বা হেল্পলাইনের সাথে কথা বলতে পারেন।", "Before sending money, you can talk to someone you trust or a helpline.")],
  },
  {
    id: "calls", icon: "PhoneIncoming", cats: ["stalking", "threats"],
    title: b("কল লগ ও অচেনা নম্বর", "Call logs and unknown numbers"),
    line: b("বারবার কল বা মেসেজের তালিকা।", "A list of repeated calls or messages."),
    how: [b("কল লগের স্ক্রিনশট নিন — তারিখ ও সময়সহ।", "Screenshot the call log — with dates and times.")],
  },
  {
    id: "places", icon: "MapPin", cats: ["stalking"],
    title: b("কোথায়, কখন টের পেয়েছেন", "Where and when you noticed it"),
    line: b("অনুসরণ বা নজরদারি টের পাওয়ার সময় ও জায়গা।", "Times and places you noticed being followed or watched."),
    how: [b("লগে ছোট নোট হিসেবে লিখুন; নিজেকে ঝুঁকিতে ফেলবেন না।", "Write short notes in the log; never put yourself at risk to collect it.")],
  },
];

export const why = b(
  "পরে প্ল্যাটফর্মে রিপোর্ট, আইনি পরামর্শ বা অভিযোগ — যেটাই বেছে নিন, গুছিয়ে রাখা তথ্য কাজে লাগতে পারে। তবে প্রমাণ রাখা মানেই অভিযোগ করতে হবে, এমন নয় — সিদ্ধান্ত পুরোপুরি আপনার। আর কোনো ধাপই বাধ্যতামূলক নয়।",
  "Whatever you choose later — a platform report, legal advice or a complaint — organised information may help. Keeping evidence doesn't mean you have to complain — the decision is entirely yours. And no step is required.",
);

export const platforms: Bi[] = [b("ফেসবুক", "Facebook"), b("মেসেঞ্জার", "Messenger"), b("হোয়াটসঅ্যাপ", "WhatsApp"), b("ইনস্টাগ্রাম", "Instagram"), b("টিকটক", "TikTok"), b("ইমো", "Imo"), b("ফোন / এসএমএস", "Phone / SMS"), b("ইমেইল", "Email"), b("অন্যান্য", "Other")];

export const labels: Bi[] = [b("হুমকি", "Threat"), b("ব্ল্যাকমেইল", "Blackmail"), b("ভুয়া প্রোফাইল", "Fake profile"), b("হ্যাক", "Hack"), b("টাকা দাবি", "Money demand"), b("হয়রানি", "Harassment"), b("অন্যান্য", "Other")];
