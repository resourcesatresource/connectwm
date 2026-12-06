export interface User {
  _id: string;
  name: string;
  email: string;
  username?: string;
  isAdmin: boolean;
  role?: "user" | "admin" | "superUser";
  profileImage?: string;
}

export interface Connection {
  _id: string;
  name: string;
  description: string;
  url: string;
  iconName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerDetails {
  _id: string;
  bio?: string;
  name: string;
  isGold: boolean;
  userId: {
    _id: string;
    profileImage?: string;
    username?: string;
  };
  connections: Connection[];
  createdAt: string;
}
