import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PgService } from '../infrastructure/pg.service';

@Module({
  imports: [],
  providers: [AuthService, PgService],
  controllers: [AuthController],
})
export class AuthModule {}
