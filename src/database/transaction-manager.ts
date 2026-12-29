import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, ObjectLiteral, EntityTarget, FindOptionsWhere } from 'typeorm';

@Injectable()
export class TransactionManager {
  constructor(private readonly dataSource: DataSource) {}

  async run<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  async lockForUpdate<T extends ObjectLiteral>(
    manager: EntityManager,
    entity: EntityTarget<T>,
    where: FindOptionsWhere<T>,
  ): Promise<T | null> {
    return manager.getRepository(entity).findOne({
      where,
      lock: { mode: 'pessimistic_write' },
    });
  }
}
