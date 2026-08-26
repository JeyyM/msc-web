export interface Person {
  id: string;
  fullName: string;
  role: string;
  committee: string;
  category: 'Executive Board' | 'Committee Head' | 'Member' | 'Alumni';
  imageUrl: string;
  bio: string;
  displayOrder: number;
  isActive: boolean;
  color?: string;
}

export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  shortDescription: string;
  fullDescription: string;
  imageUrl: string;
  category: string;
  location: string;
  status: 'Upcoming' | 'Past';
  isFeatured: boolean;
  registrationLink: string;
  displayOrder: number;
  color?: string;
}

export interface Project {
  id: string;
  title: string;
  category: string;
  status: 'upcoming' | 'completed';
  imageUrl: string;
  coverImageUrl: string;
  description: string;
  excerpt: string;
  contentJson: unknown;
  tags: string[];
  link: string;
  github: string;
  author: string;
  publishedAt: string;
  dateDisplay: string;
  timeDisplay: string;
  location: string;
  registrationLink: string;
  completedDate: string;
  isFeatured: boolean;
  isVisible: boolean;
  displayOrder: number;
  color?: string;
}

export interface ContactMessage {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
