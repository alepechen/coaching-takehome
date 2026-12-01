export type Role = 'COACH' | 'STUDENT' | 'ENROLLMENT_ADMIN';

export type LoginRequest = {
  email: string;
  password: string;
};

export type UserView = {
  id: string;
  email: string;
  role: Role;
  displayName: string;
  timeZone: string; // IANA, e.g. 'Europe/Paris'
};

export type LoginResponse = {
  accessToken: string; // JWT, valid 8 hours
  user: UserView;
};

export type CoachView = {
  id: string;
  displayName: string;
  timeZone: string;
};

export type StudentView = {
  id: string;
  displayName: string;
  email: string;
  timeZone: string;
};
