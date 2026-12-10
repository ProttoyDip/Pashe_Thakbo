import type { Bi, Stage, ToolId } from "./types";

const b = (bn: string, en: string): Bi => ({ bn, en });

/** Interface text for Talk to Bondhu. */
export const ui = {
  name: b("বন্ধু · আপনার পাশে আছি", "Bondhu · here with you"),
  status: b("আপনার কথা শুনতে প্রস্তুত।", "Ready to listen."),
  statusThinking: b("একটু ভাবছি…", "Thinking…"),
  statusTyping: b("শুনছি…", "Listening…"),
  privacy: b("গোপনীয়তা", "Privacy"),
  clear: b("চ্যাট মুছুন", "Clear chat"),
  clearConfirm: b("এই চ্যাটের সব বার্তা, পরিকল্পনা ও উত্তর মুছে যাবে। মুছবেন?", "All messages, the plan and your answers in this chat will be removed. Clear?"),
  yesClear: b("হ্যাঁ, মুছুন", "Yes, clear"),
  cancel: b("না, থাক", "No, keep"),
  end: b("আজকের মতো শেষ", "Finish for today"),
  plan: b("পরিকল্পনা", "Plan"),
  tools: b("টুল", "Tools"),
  help: b("জরুরি সহায়তা", "Urgent help"),

  heroWords: [b("আপনার কথা শুনছি", "I'm listening"), b("দোষ দিচ্ছি না", "No blame"), b("সিদ্ধান্ত আপনার", "Your decision"), b("আপনি একা নন", "You're not alone")],
  heroLead: b("এখানে —", "Here —"),
  how: b("কীভাবে কাজ করে?", "How does it work?"),
  howItems: [
    b("বন্ধু বিচার না করে শোনে।", "Bondhu listens without judging."),
    b("যেকোনো প্রশ্ন বাদ দিতে পারেন।", "You can skip any question."),
    b("যখন ইচ্ছা চলে যেতে পারেন — দ্রুত বের হওয়ার বোতাম সবসময় আছে।", "You can leave whenever you want — the quick exit button is always there."),
    b("সেশন শেষে বার্তাগুলো রাখা হয় না।", "Messages are not kept after the session."),
    b("বন্ধু একটি স্বয়ংক্রিয় সহায়ক — মানুষ বা পেশাদার কাউন্সেলর নয়।", "Bondhu is an automated assistant — not a person or a professional counsellor."),
  ],

  stageNames: {
    safety: b("নিরাপত্তা", "Safety"),
    who: b("কার জন্য", "Who for"),
    age: b("বয়স (ঐচ্ছিক)", "Age (optional)"),
    gender: b("পরিচয় (ঐচ্ছিক)", "Gender (optional)"),
    story: b("কী ঘটেছে", "What happened"),
    understand: b("বোঝা", "Understanding"),
    plan: b("পরিকল্পনা", "Plan"),
  } satisfies Record<Exclude<Stage, "free">, Bi>,
  optionalNote: b("সব প্রশ্নের উত্তর দেওয়া জরুরি নয়।", "You don't have to answer everything."),
  change: b("বদলান", "Change"),

  inputLabel: b("আপনার বার্তা", "Your message"),
  placeholder: b("নিজের মতো করে লিখুন…", "Write in your own words…"),
  placeholderWait: b("ওপরের অপশন থেকে বেছে নিন, বা বাদ দিন", "Pick an option above, or skip"),
  send: b("পাঠান", "Send"),
  stuck: b("কী বলব বুঝতে পারছি না", "I don't know what to say"),
  stuckHint: b("এর কোনো একটি দিয়ে শুরু করতে পারেন — পাঠানোর আগে বদলাতে পারবেন।", "You could start with one of these — you can change it before sending."),
  noPressure: b("কিছু লিখতে না চাইলে সমস্যা নেই।", "It's fine not to write anything."),
  piiNote: b("ফোন নম্বর, ইমেইল বা লিংক লিখলে তা প্রক্রিয়ার আগে সরিয়ে ফেলা হয়।", "Phone numbers, emails or links are removed before processing."),
  lawsTitle: b("আইন কী বলে", "What the law says"),
  maxPenalty: b("সর্বোচ্চ শাস্তি", "Maximum penalty"),
  penaltyEnOnly: b("(শাস্তির বিবরণ এখন শুধু ইংরেজিতে আছে)", ""),
  lawNote: b("এটি সাধারণ তথ্য, আইনি পরামর্শ নয়। কোন ধারা প্রযোজ্য তা ঘটনার উপর নির্ভর করে — মামলার আগে আইনজীবী বা আইনি সহায়তা সংস্থার সাথে কথা বলুন।", "General information, not legal advice. Which section applies depends on the facts — talk to a lawyer or legal aid before filing a case."),
  remoteNote: b("সমস্যাটি বুঝতে, ফোন নম্বর, ইমেইল ও লিংক সরানোর পর আপনার লেখা আমাদের শ্রেণিবিন্যাস সেবায় পাঠানো হয়।", "To understand the problem, your words are sent to our classification service after phone numbers, emails and links are removed."),

  copy: b("কপি করুন", "Copy"),
  copied: b("কপি হয়েছে", "Copied"),
  newMsg: b("নতুন বার্তা", "New message"),
  toBottom: b("নিচে যান", "Scroll to bottom"),
  you: b("আপনি", "You"),

  classifyTitle: b("এর কোনোটির সাথে মেলে?", "Does it match any of these?"),
  classifyLoading: b("বোঝার চেষ্টা করছি…", "Trying to understand…"),
  suggested: b("মনে হচ্ছে", "Looks likely"),
  showEnglish: b("ইংরেজি ব্যাখ্যা দেখুন", "Show English explanation"),
  hideEnglish: b("ইংরেজি ব্যাখ্যা লুকান", "Hide English explanation"),
  confirm: b("নিশ্চিত করুন", "Confirm"),
  other: b("অন্য কিছু", "Something else"),
  notSure: b("নিশ্চিত নই", "Not sure"),
  classifyNote: b("এটা শুধু বোঝার সুবিধার জন্য — কোনো আইনি সিদ্ধান্ত নয়।", "This only helps me understand — it's not a legal finding."),
  chooseAgain: b("অন্য ধরন বেছে নিন", "Choose another type"),

  planTitle: b("আপনার জন্য ছোট্ট একটি পরিকল্পনা", "A small plan for you"),
  planSub: b("নিজের গতিতে — যেকোনো ধাপ বাদ দিন বা পরে করুন।", "At your own pace — skip any step or do it later."),
  planNone: b("কথা শেষ হলে আপনার জন্য একটি ছোট পরিকল্পনা এখানে দেখা যাবে।", "Once we've talked, a small plan for you will appear here."),
  doneOf: b("ধাপ সম্পন্ন", "steps done"),
  why: b("কেন সাহায্য করতে পারে", "Why this may help"),
  done: b("সম্পন্ন", "Done"),
  undo: b("আবার করব", "Undo"),
  skip: b("এখন নয়", "Skip for now"),
  skipped: b("পরে করব", "Skipped for now"),
  discuss: b("এ নিয়ে কথা বলি", "Discuss this step"),
  openTool: b("টুল খুলুন", "Open tool"),
  up: b("ওপরে সরান", "Move up"),
  down: b("নিচে সরান", "Move down"),
  noGuarantee: b("তালিকা শেষ করলেই নিরাপত্তা নিশ্চিত হয় না — এগুলো শুধু সম্ভাব্য সহায়ক পদক্ষেপ।", "Finishing the list doesn't guarantee safety — these are only steps that may help."),
  openPlan: b("পরিকল্পনা দেখুন", "View plan"),
  recsTitle: b("আপনার জন্য আরও কিছু সহায়তা", "More help for you"),
  recsEmpty: b("এই মুহূর্তে আর কোনো যাচাই করা সহায়তা দেখানোর নেই।", "There's no more checked help to show right now."),
  open: b("খুলুন", "Open"),
  call: b("কল করুন", "Call"),
  yourAnswers: b("আপনার উত্তর", "Your answers"),
  notSaid: b("বলা হয়নি", "Not shared"),

  toolsTitle: b("সহায়ক টুল", "Helpful tools"),
  back: b("ফিরে যান", "Back"),
  toolUnavailable: b("টুলটি এখন খোলা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন — জরুরি নম্বরগুলো সবসময় কাজ করবে।", "The tool can't open right now. Please try again shortly — the emergency numbers always work."),
  whenHelps: b("কখন কাজে লাগে", "When it helps"),

  freeChips: [b("প্রমাণ কীভাবে রাখব?", "How do I keep evidence?"), b("আমার কি আইনি অধিকার আছে?", "Do I have legal rights?"), b("কোথায় রিপোর্ট করব?", "Where do I report?"), b("আমার কথা কি সেভ হয়?", "Is my chat saved?"), b("খুব খারাপ লাগছে", "I feel really bad")],

  offline: b("ইন্টারনেট নেই — চ্যাট এই ডিভাইসেই চলছে, কিছু পাঠানো হচ্ছে না।", "Offline — the chat runs on this device; nothing is being sent."),
};

export const tools: Record<ToolId, { name: Bi; short: Bi; when: Bi }> = {
  evidence: { name: b("প্রমাণ কিট", "Evidence kit"), short: b("চেকলিস্ট আর ফোনেই ফাইলের ডিজিটাল ছাপ", "Checklist and an on-device file fingerprint"), when: b("কিছু মুছে যাওয়ার আগে", "Before anything is deleted") },
  takedown: { name: b("কনটেন্ট সরানোর গাইড", "Takedown guide"), short: b("বয়স অনুযায়ী সঠিক পথ ও প্ল্যাটফর্মের অফিসিয়াল পাতা", "The right route by age, and official platform pages"), when: b("ছবি, ভিডিও বা পোস্ট ছড়ালে", "When images, videos or posts spread") },
  complaint: { name: b("অভিযোগের খসড়া", "Complaint draft"), short: b("নিজের ডিভাইসেই একটি খসড়া লিখে রাখুন", "Write a draft on your own device"), when: b("অভিযোগ করবেন বলে ঠিক করলে", "If you decide to complain") },
  help: { name: b("সহায়তা খুঁজুন", "Help finder"), short: b("আইনি, মানসিক বা জরুরি সহায়তার নম্বর", "Numbers for legal, emotional or urgent help"), when: b("একজন মানুষের সাথে কথা বলতে চাইলে", "When you want to talk to a person") },
  library: { name: b("যাচাই করা লাইব্রেরি", "Verified library"), short: b("সূত্রসহ গাইড ও সেবা খুঁজুন", "Search sourced guides and services"), when: b("নির্দিষ্ট কিছু জানতে চাইলে", "When you want to look something up") },
  family: { name: b("পরিবারের জন্য পরামর্শ", "Family coach"), short: b("কী বলবেন, কী বলবেন না", "What to say, what not to say"), when: b("কাছের কাউকে পাশে চাইলে বা সাহায্য করলে", "When someone close is helping, or you are") },
};

export const privacy = {
  title: b("আপনার গোপনীয়তা", "Your privacy"),
  items: [
    b("বার্তাগুলো শুধু এই পাতার মেমরিতে থাকে — কথোপকথন হিসেবে কোথাও সেভ হয় না।", "Messages are held only in this page's memory — they are not saved as conversation history."),
    b("এই সংস্করণে বন্ধু আপনার ডিভাইসেই উত্তর তৈরি করে; আপনার বার্তা কোনো সার্ভারে পাঠানো হয় না।", "In this version Bondhu builds replies on your device; your messages are not sent to any server."),
    b("ফোন নম্বর, ইমেইল, লিংক ও পরিচয় নম্বরের মতো তথ্য যেকোনো প্রক্রিয়ার আগে সরিয়ে ফেলা হয়।", "Phone numbers, emails, links and ID-like numbers are removed before any processing."),
    b("ছবি আপলোডের কোনো ব্যবস্থা নেই। প্রমাণ কিটের ডিজিটাল ছাপ আপনার ফোনেই তৈরি হয়।", "There's no image upload. The evidence kit's fingerprint is made on your phone."),
    b("‘চ্যাট মুছুন’ চাপলে এই সেশনের বার্তা, পরিকল্পনা, উত্তর ও টুলের অবস্থা মুছে যায়।", "‘Clear chat’ removes this session's messages, plan, answers and tool state."),
    b("পাতা বন্ধ বা রিফ্রেশ করলে সেশন শেষ হয়ে যায়।", "Closing or refreshing the page ends the session."),
  ],
  remote: b("বোঝার জন্য একটি শ্রেণিবিন্যাস সেবা চালু আছে: শুধু তথ্য-সরানো লেখাটি সেখানে যায়। সার্ভার সাধারণ অনুরোধ-তথ্য (যেমন সময়) রাখতে পারে; চ্যাট মুছলে সার্ভারের লগ মোছে না।", "A classification service is switched on: only the scrubbed text is sent to it. Servers may keep standard request metadata (such as time); clearing the chat does not delete server logs."),
  hosting: b("সাইটটি দেখার সময় হোস্টিং সেবা সাধারণ অনুরোধ-তথ্য রাখতে পারে — তাতে আপনার বার্তা থাকে না।", "While you browse, the hosting service may keep standard request metadata — it doesn't include your messages."),
  close: b("বন্ধ করুন", "Close"),
};

export const crisisUi = {
  title: b("আপনার নিরাপত্তা সবচেয়ে জরুরি।", "Your safety matters most."),
  body: b("এখনই নিরাপদ কোনো জায়গায় যাওয়ার চেষ্টা করুন এবং বিশ্বাসযোগ্য কারো কাছে থাকুন।", "Try to get somewhere safe now, and stay with someone you trust."),
  selfharm: b("আপনি যা অনুভব করছেন তা গুরুত্বপূর্ণ। এখনই কারও সাথে কথা বলুন — আপনাকে একা এটা বইতে হবে না।", "What you're feeling matters. Please talk to someone now — you don't have to carry this alone."),
  noAuto: b("বন্ধু কাউকে ফোন বা মেসেজ করেনি। নম্বরে চাপ দিলে আপনার ফোনের ডায়ালার খুলবে — ফোন করবেন কি না, আপনিই ঠিক করবেন।", "Bondhu has not called or messaged anyone. Tapping a number opens your phone's dialler — you decide whether to call."),
  safe: b("আমি এখন নিরাপদ — চ্যাটে ফিরে যাই", "I'm safe now — back to the chat"),
  call: b("কল করুন", "Call"),
  kpr: b("মানসিক সহায়তা (কান পেতে রই)", "Emotional support (Kaan Pete Roi)"),
};

export const endUi = {
  title: b("আজকের জন্য এটুকুই যথেষ্ট।", "That's enough for today."),
  sub: b("আপনি আজ অনেক সাহস দেখিয়েছেন। যখন ইচ্ছা ফিরে আসতে পারেন।", "You showed a lot of courage today. Come back whenever you like."),
  completed: b("সম্পন্ন ধাপ", "Completed steps"),
  skipped: b("পরে করার জন্য রাখা", "Saved for later"),
  remaining: b("বাকি ধাপ", "Remaining steps"),
  contacts: b("যাচাই করা সহায়তার নম্বর", "Checked help contacts"),
  save: b("পরিকল্পনা ডিভাইসে সেভ করুন", "Save my plan on this device"),
  saveWarn: b("ফাইলটি আপনার ডিভাইসে ডাউনলোড হবে। কেউ আপনার ফোন বা কম্পিউটার দেখলে ফাইলটি দেখতে পারে।", "The file will download to your device. Anyone who checks your phone or computer could see it."),
  discreet: b("গোপন সংস্করণ — ঘটনার ধরন বা কোনো ব্যক্তিগত বর্ণনা ছাড়া", "Discreet version — without the type of incident or any personal description"),
  saveConfirm: b("বুঝেছি, ডাউনলোড করুন", "I understand, download"),
  saved: b("ফাইলটি ডাউনলোড হয়েছে।", "The file has been downloaded."),
  back: b("চ্যাটে ফিরে যান", "Back to the chat"),
  none: b("কোনো ধাপ নেই", "No steps"),
};
