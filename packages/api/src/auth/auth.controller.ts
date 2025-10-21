import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { Public } from './public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
@UseGuards(JwtAuthGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  async register(@Body() body: RegisterDto): Promise<{ token: string }> {
    return this.auth.register(body);
  }

  @Public()
  @Post('login')
  async login(@Body() body: LoginDto): Promise<{ token: string }> {
    return this.auth.login(body);
  }

  @Get('me')
  async me(@Req() req: any): Promise<any> {
    return req.user ?? {};
  }
}
