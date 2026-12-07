/**
 * Emergency contacts. Source: project README / docs/SAFETY.md (verified library).
 * Do not add numbers here that have not been verified by the safety lead.
 */
export type EmergencyContact = {
  id: "999" | "109" | "1098" | "pcsw";
  display: string;
  tel: string;
};

export const emergencyContacts: EmergencyContact[] = [
  { id: "999", display: "999", tel: "999" },
  { id: "109", display: "109", tel: "109" },
  { id: "1098", display: "1098", tel: "1098" },
  { id: "pcsw", display: "01320-000888", tel: "+8801320000888" },
];
