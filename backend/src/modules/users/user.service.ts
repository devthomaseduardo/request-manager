import bcrypt from 'bcrypt';

import { AppError } from '../../shared/errors/app-error.js';

import { UserRepository } from './user.repository.js';
import type { CreateUserInput } from './user.schema.js';

export class UserService {
  constructor(private readonly userRepository = new UserRepository()) {}

  async list() {
    return this.userRepository.findAll();
  }

  async findById(id: string) {
    const user = await this.userRepository.findById(id);

    if (!user) {
      throw new AppError('USER_NOT_FOUND', 404, 'User was not found.');
    }

    return user;
  }

  async create(data: CreateUserInput) {
    const existingUser = await this.userRepository.findByEmail(data.email);

    if (existingUser) {
      throw new AppError('EMAIL_ALREADY_EXISTS', 409, 'A user with this email already exists.');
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
