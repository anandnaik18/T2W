export interface Job {
  id: string;
  displayId: string;
  title: string;
  department: string;
  client?: string;
  clientId?: string;
  location: string;
  remotePolicy: 'Fully Remote' | 'Hybrid' | 'On-site';
  mustHaveSkills?: string[];
  type: 'Full-time' | 'Contract' | 'Part-time';
  salary: string;
  status: 'Open' | 'Closed' | 'On Hold';
  description: string;
  applicants?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  experience?: string;
  stage: string;
  recruiter: string;
  recruiterId?: string;
  currentSalary: string;
  expectedSalary: string;
  location: string;
  evaluationNotes: string;
  skills?: string[];
  resumeUrl?: string;
  jobId: string;
  client?: string;
  clientId?: string;
  noticePeriod?: string;
  source?: string;
  rating?: number;
  matchScore?: number;
  notes?: CandidateNote[];
  createdAt: string;
  updatedAt: string;
}

export interface CandidateNote {
  id: string;
  author: string;
  authorId: string;
  authorPhoto?: string;
  text: string;
  timestamp: string;
}

export interface Client {
  id: string;
  name: string;
  pocName: string;
  pocEmail: string;
  pocPhone?: string;
  location: string;
  industry?: string;
  status: 'Active' | 'Inactive' | 'Prospect';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  candidateId?: string;
  jobId?: string;
  role?: string;
  user: string;
  action: string;
  target: string;
  from?: string;
  to?: string;
  timestamp: string;
  color?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  photoUrl: string;
  role: string;
  clientId?: string;
  contact?: string;
  createdAt?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  candidate: string;
  candidateId?: string;
  client?: string;
  contact?: string;
  time: string;
  date: string; // ISO string for the day
  type: 'Interview' | 'Screening' | 'Follow-up';
  recruiter?: string;
  notes?: string;
  createdAt: string;
}
