export interface LocalizedText {
  fr: string
  ar: string
}

export type AnnouncementCategory = 'academic' | 'exam' | 'campus' | 'event'
export type Audience = 'all' | 'student' | 'teacher' | 'admin'

export interface Announcement {
  id: string
  title: LocalizedText
  body: LocalizedText
  category: AnnouncementCategory
  audience: Audience
  author: string
  publishedAt: string
  pinned: boolean
}

export interface Department {
  id: string
  code: string
  name: LocalizedText
  head: string
}

export interface AcademicLevel {
  id: string
  code: string
  name: LocalizedText
  rank: number
}

export interface AcademicGroup {
  id: string
  name: string
  departmentId: string
  levelId: string
  studentCount: number
}

export interface Subject {
  id: string
  code: string
  name: LocalizedText
  departmentId: string
  semester: number
  credits: number
}

export interface Room {
  id: string
  code: string
  building: string
  capacity: number
  type: 'lecture' | 'lab' | 'tutorial'
}

export type DocumentCategory = 'administrative' | 'academic' | 'form' | 'guide'

export interface DocumentItem {
  id: string
  title: LocalizedText
  description: LocalizedText
  category: DocumentCategory
  audience: Audience
  fileName: string
  pages: number
  updatedAt: string
}

export type TimetableType = 'course' | 'td' | 'tp' | 'exam'

export interface TimetableEntry {
  id: string
  day: number
  start: string
  end: string
  subjectId: string
  groupId: string
  teacher: string
  roomId: string
  type: TimetableType
}

export type ResourceType = 'course' | 'td' | 'tp' | 'exam' | 'correction'

export interface ResourceItem {
  id: string
  title: LocalizedText
  description: LocalizedText
  type: ResourceType
  subjectId: string
  levelId: string
  fileType: 'PDF' | 'DOCX' | 'PPTX' | 'ZIP'
  size: string
  updatedAt: string
  downloads: number
}

export interface DemoStudent {
  id: string
  name: LocalizedText
  groupId: string
  levelId: string
}

export interface ResultRecord {
  id: string
  studentId: string
  semester: number
  subjectId: string
  cc: number
  exam: number
  credits: number
}

export type ExamSession = 'normal' | 'rattrapage'
export type ExamType = 'ds' | 'exam'

export interface ExamPaper {
  id: string
  title: LocalizedText
  subjectId: string
  levelId: string
  year: number
  session: ExamSession
  type: ExamType
  pages: number
  fileType: 'PDF'
}

export type LostFoundType = 'lost' | 'found'
export type LostFoundStatus = 'open' | 'resolved'
export type LostFoundCategory =
  | 'electronics'
  | 'documents'
  | 'keys'
  | 'clothing'
  | 'other'

export interface LostFoundItem {
  id: string
  title: LocalizedText
  description: LocalizedText
  type: LostFoundType
  category: LostFoundCategory
  location: string
  reportedAt: string
  status: LostFoundStatus
  contact: string
}

export type InternshipType = 'internship' | 'job'
export type InternshipDomain =
  | 'software'
  | 'networks'
  | 'data'
  | 'engineering'
  | 'management'

export interface Internship {
  id: string
  title: LocalizedText
  company: string
  domain: InternshipDomain
  location: string
  duration: string
  deadline: string
  type: InternshipType
  remote: boolean
  description: LocalizedText
}

export type ClubCategory = 'tech' | 'culture' | 'sport' | 'science' | 'social'

export interface Club {
  id: string
  name: LocalizedText
  description: LocalizedText
  category: ClubCategory
  members: number
  meeting: string
  joined: boolean
}

export interface CampusEvent {
  id: string
  title: LocalizedText
  description: LocalizedText
  clubId: string
  date: string
  location: string
  seats: number
  registered: boolean
}

export type MapLocationType = 'building' | 'service' | 'room' | 'landmark'

export interface MapLocation {
  id: string
  name: LocalizedText
  type: MapLocationType
  building: string
  floor: string
  description: LocalizedText
  x: number
  y: number
}

export interface DemoDatabase {
  announcements: Announcement[]
  departments: Department[]
  levels: AcademicLevel[]
  groups: AcademicGroup[]
  subjects: Subject[]
  rooms: Room[]
  documents: DocumentItem[]
  timetable: TimetableEntry[]
  resources: ResourceItem[]
  students: DemoStudent[]
  results: ResultRecord[]
  exams: ExamPaper[]
  lostFound: LostFoundItem[]
  internships: Internship[]
  clubs: Club[]
  events: CampusEvent[]
  mapLocations: MapLocation[]
}

export type DemoCollection = keyof DemoDatabase
