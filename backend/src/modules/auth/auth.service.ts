import bcrypt from 'bcrypt';

import { UserRepository } from '../users/user.repository';
import type { LoginInput, RegisterInput } from './auth.schema';

export class AuthService {
  constructor(private readonly userRepository = new UserRepository()) {}

  async register(data: RegisterInput) {
    const existingUser = await this.userRepository.findByEmail(data.email);

    if (existingUser) {
      throw new Error('EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    return this.userRepository.create({
      name: data.name,
      email: data.email,
      passwordHash,
    });
  }

  async login(data: LoginInput) {
    const user = await this.userRepository.findByEmail(data.email);

    if (!user) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const passwordMatches = await bcrypt.compare(data.password, user.passwordHash);

    if (!passwordMatches) {
      throw new Error('INVALID_CREDENTIALS');
    }

    return user;
  }

  async me(userId: string) {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new Error('USER_NOT_FOUND');
    }
    return user;
  }
}
