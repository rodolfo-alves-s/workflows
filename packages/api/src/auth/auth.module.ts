import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PgService } from '../infrastructure/pg.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { APP_GUARD, Reflector } from '@nestjs/core';

@Module({
  imports: [],
  providers: [AuthService, PgService, Reflector, { provide: APP_GUARD, useClass: JwtAuthGuard }],
  controllers: [AuthController],
})
export class AuthModule {}
