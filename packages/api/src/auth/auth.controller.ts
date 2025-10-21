import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginSchema, RegisterSchema } from './auth.dto';
import { Public } from './public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
@UseGuards(JwtAuthGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  async register(@Body() body: unknown): Promise<{ token: string }> {
    const parsed = RegisterSchema.parse(body);
    return this.auth.register(parsed);
  }

  @Public()
  @Post('login')
  async login(@Body() body: unknown): Promise<{ token: string }> {
    const parsed = LoginSchema.parse(body);
    return this.auth.login(parsed);
  }

  @Get('me')
  async me(@Req() req: any): Promise<any> {
    return req.user ?? {};
  }
}
