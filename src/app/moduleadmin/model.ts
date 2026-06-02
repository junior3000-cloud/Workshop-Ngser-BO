import { ApiUserResponse } from '../core/api/api.types';

/** Réponse login Spring Boot (corps = profil utilisateur ; JWT en cookies HttpOnly). */
export type LoginResponse = ApiUserResponse;

export interface UserProfile {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  roles: string[];
}
