import bcrypt from 'bcrypt';

import { UserRepository } from './user.repository';
import type { CreateUserInput } from './user.schema';

export class UserService {
  constructor(private readonly userRepository = new UserRepository()) {}

  async create(data: CreateUserInput) {
    const existingUser = await this.userRepository.findByEmail(data.email);

    if (existingUser) {
      throw new Error('E-mail já cadastrado');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await this.userRepository.create({
      name: data.name,
      email: data.email,
      passwordHash,
    });

    return user;
  }
}
