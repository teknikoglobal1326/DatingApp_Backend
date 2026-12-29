import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionManager } from './transaction-manager';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('database.host'),
        port: config.get<number>('database.port'),
        username: config.get<string>('database.username'),
        password: config.get<string>('database.password'),
        database: config.get<string>('database.name'),
        charset: 'utf8mb4',
        timezone: 'Z',
        ssl: config.get<boolean>('database.ssl')
          ? { rejectUnauthorized: false }
          : undefined,
        synchronize: false,
        autoLoadEntities: true,
        logging: config.get<string>('app.nodeEnv') === 'development',
      }),
    }),
  ],
  providers: [TransactionManager],
  exports: [TypeOrmModule, TransactionManager],
})
export class DatabaseModule {}
