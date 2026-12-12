/**
 * Emergency contacts. Source: project README / docs/SAFETY.md (verified library).
 * Do not add numbers here that have not been verified by the safety lead.
 */
export type EmergencyContact = {
  id: "999" | "109" | "1098" | "16699" | "pcsw" | "cid";
  display: string;
  tel: string;
};

export const emergencyContacts: EmergencyContact[] = [
  { id: "999", display: "999", tel: "999" },
  { id: "109", display: "109", tel: "109" },
  { id: "1098", display: "1098", tel: "1098" },
  { id: "16699", display: "16699", tel: "16699" },
  { id: "pcsw", display: "01320-000888", tel: "+8801320000888" },
  // CID Cyber Police Centre and NLASO 16699: library v2 rows, checked 2026-12-12 (db/migrations/2026_12_12_library_v2.sql).
  { id: "cid", display: "01320-010146", tel: "+8801320010146" },
];
