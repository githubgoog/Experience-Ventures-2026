export type DutyStatus = 'On Duty' | 'Stepping Away' | 'Shift Handoff'

export interface ClinicianProfile {
  id: string
  name: string
  credentials: string
  role: string
  department: string
  shift: string
  extension: string
  licenseNo: string
}

export interface ProfilePreferences {
  chimeEnabled: boolean
  autoLockMinutes: 5 | 15 | 30
  interpreterNetwork: 'WRHN Lingotec' | 'Hospital Phone Pool'
  dutyStatus: DutyStatus
}

// MOCK DEMO PROFILES ONLY — no real staff credentials.
export const CLINICIAN_PROFILES: ClinicianProfile[] = [
  {
    id: 'RN-4821',
    name: 'Sarah Jenkins',
    credentials: 'RN, BScN',
    role: 'Postpartum Charge Nurse',
    department: 'L&D Postpartum Unit (East Wing)',
    shift: 'Shift A (07:00 – 19:00)',
    extension: 'ext. 4412',
    licenseNo: 'CNO #194820-RN',
  },
  {
    id: 'MD-2094',
    name: 'Dr. Priya Nair',
    credentials: 'MD, FRCSC',
    role: 'OB/GYN Attending (On-Call)',
    department: 'Maternal-Fetal Medicine',
    shift: 'On-Call (24h)',
    extension: 'ext. 4108',
    licenseNo: 'CPSO #88412',
  },
]

export const DEFAULT_PREFS: ProfilePreferences = {
  chimeEnabled: true,
  autoLockMinutes: 15,
  interpreterNetwork: 'WRHN Lingotec',
  dutyStatus: 'On Duty',
}
