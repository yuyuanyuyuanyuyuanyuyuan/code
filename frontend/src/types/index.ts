export interface User {
  id: number;
  username: string;
  email: string;
  role: 'merchant' | 'admin';
}

export interface LoginFormData {
  username: string;
  password: string;
}

export interface RegisterFormData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: 'merchant' | 'admin';
}