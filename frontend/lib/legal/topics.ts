/** The twelve topics and the six rights cards: ids and icons only — all text is in the dictionaries. */
export const topicIds = ["sextortion", "ncii", "deepfake", "fake", "hacked", "stalking", "threats", "doxxing", "harassment", "identity", "unwanted", "coercion"] as const;
export type TopicId = (typeof topicIds)[number];
export const topicIcons: Record<TopicId, string> = {
  "sextortion": "HandCoins",
  "ncii": "ImageOff",
  "deepfake": "ScanFace",
  "fake": "UserX",
  "hacked": "KeyRound",
  "stalking": "Eye",
  "threats": "MessageSquareWarning",
  "doxxing": "MapPinned",
  "harassment": "MessagesSquare",
  "identity": "Fingerprint",
  "unwanted": "MailWarning",
  "coercion": "BadgeAlert"
};

export const categoryIds = ["privacy", "image", "safety", "child", "reporting", "survivor"] as const;
export type CategoryId = (typeof categoryIds)[number];

export const rightIds = ["privacy", "assistance", "evidence", "legalaid", "child", "complaint"] as const;
export type RightId = (typeof rightIds)[number];
export const rightIcons: Record<RightId, string> = {
  "privacy": "LockKeyhole",
  "assistance": "HandHeart",
  "evidence": "FileText",
  "legalaid": "Scale",
  "child": "Baby",
  "complaint": "ClipboardList"
};

export const documentIds = ["cso2025", "pornography2012", "penal1860", "women2000", "children2013", "legalaid2000", "evidence2022", "pdpo2025", "domestic2010", "ict2006", "telecom2001", "crpc1898", "trafficking2012", "constitution"] as const;
export const documentCategories = ["cyber", "content", "general", "women", "child", "legalaid", "procedure", "privacy", "constitution"] as const;
