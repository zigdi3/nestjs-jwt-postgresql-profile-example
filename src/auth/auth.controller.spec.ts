import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

import { UnauthorizedException } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    login: jest.fn(),
    register: jest.fn(),
    getProfile: jest.fn(),
    refreshToken: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: (context) => {
        const req = context.switchToHttp().getRequest();
        req.user = { sub: '1' }; // Mock user on request
        return true;
      } })
      .compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should return an access token and user data on successful login', async () => {
      const loginDto: LoginDto = { email: 'test@example.com', password: 'password' };
      const expectedResult = {
        access_token: 'test_token',
        user: { id: '1', name: 'Test User', email: 'test@example.com', profile: 'user', avatar: 'avatar.png' },
      };

      mockAuthService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(result).toBe(expectedResult);
      expect(mockAuthService.login).toHaveBeenCalledWith(loginDto);
    });

    it('should throw UnauthorizedException on failed login', async () => {
      const loginDto: LoginDto = { email: 'wrong@example.com', password: 'wrongpassword' };
      mockAuthService.login.mockRejectedValue(new UnauthorizedException());

      await expect(controller.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('register', () => {
    it('should return a new user on successful registration', async () => {
      const registerDto: RegisterDto = { name: 'New User', email: 'new@example.com', password: 'password' };
      const expectedResult = {
        id: '2',
        name: 'New User',
        email: 'new@example.com',
        profile: 'user',
        avatar: null,
      };

      mockAuthService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(registerDto);

      expect(result).toBe(expectedResult);
      expect(mockAuthService.register).toHaveBeenCalledWith(registerDto);
    });
  });

  describe('getProfile', () => {
    it('should return the user profile', async () => {
      const req = { user: { sub: '1' } };
      const expectedProfile = { id: '1', name: 'Test User', email: 'test@example.com' };
      mockAuthService.getProfile.mockResolvedValue(expectedProfile);

      const result = await controller.getProfile(req);

      expect(result).toBe(expectedProfile);
      expect(mockAuthService.getProfile).toHaveBeenCalledWith(req.user.sub);
    });
  });

  describe('refresh', () => {
    it('should return a new access token', async () => {
      const refreshToken = 'old_refresh_token';
      const expectedResult = { access_token: 'new_access_token' };
      mockAuthService.refreshToken.mockResolvedValue(expectedResult);

      const result = await controller.refresh(refreshToken);

      expect(result).toBe(expectedResult);
      expect(mockAuthService.refreshToken).toHaveBeenCalledWith(refreshToken);
    });
  });

  describe('logout', () => {
    it('should return a success message', () => {
      const req = {}; // req is not used in the current implementation
      expect(controller.logout(req)).toEqual({ message: 'Logged out successfully' });
    });
  });
});
