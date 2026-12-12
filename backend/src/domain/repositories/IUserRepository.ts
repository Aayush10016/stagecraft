import { CreateUserInput, User } from '../entities/User';

export interface IUserRepository {
  findByEmail(normalizedEmail: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(input: CreateUserInput): Promise<User>;
}
