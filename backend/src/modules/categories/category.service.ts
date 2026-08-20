import type { CreateCategoryInput, UpdateCategoryInput } from './category.schema';

import { CategoryRepository } from './category.repository';

export class CategoryService {
  constructor(private readonly categoryRepository = new CategoryRepository()) {}

  async list() {
    return this.categoryRepository.findAll();
  }

  async create(data: CreateCategoryInput) {
    const existingCategory = await this.categoryRepository.findByName(data.name);

    if (existingCategory) {
      throw new Error('CATEGORY_ALREADY_EXISTS');
    }

    return this.categoryRepository.create(data);
  }

  async update(id: string, data: UpdateCategoryInput) {
    const category = await this.categoryRepository.findById(id);

    if (!category) {
      throw new Error('CATEGORY_NOT_FOUND');
    }

    return this.categoryRepository.update(id, data);
  }

  async delete(id: string) {
    const category = await this.categoryRepository.findById(id);

    if (!category) {
      throw new Error('CATEGORY_NOT_FOUND');
    }

    return this.categoryRepository.delete(id);
  }
}
