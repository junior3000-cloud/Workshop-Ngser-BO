export interface LoginResponse {
    token: string;
    type: string;
    expiresIn: number;
    user: UserProfile;
  }

  export interface UserProfile {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    roles: string[]; // Exemple : ['ADMIN', 'SUPER_ADMIN']
  }