import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { Profile } from '../users/entities/profile.entity';

// Mock the argon2 library
jest.mock('argon2', () => ({
  verify: jest.fn(),
}));

const mockUsersService = {
  findByEmail: jest.fn(),
  create: jest.fn(),
  findOne: jest.fn(),
};

const mockJwtService = {
  signAsync: jest.fn(),
  verifyAsync: jest.fn(),
};

const mockProfileRepository = {
  findOne: jest.fn(),
};

describe('AuthService', () => {
  let service: AuthService;
  let usersService: UsersService;
  let jwtService: JwtService;
  let profileRepository: Repository<Profile>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: getRepositoryToken(Profile),
          useValue: mockProfileRepository,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersService = module.get<UsersService>(UsersService);
    jwtService = module.get<JwtService>(JwtService);
    profileRepository = module.get<Repository<Profile>>(
      getRepositoryToken(Profile),
    );
  });

  describe('login', () => {
    it('should return access and refresh tokens and user data on successful login', async () => {
      const loginDto = { email: 'test@example.com', password: 'password' };
      const user = {
        id: '1',
        email: 'test@example.com',
        password: 'hashedpassword',
        name: 'Test User',
        profile: { slug: 'user' },
        avatar: 'avatar.png',
      };
      const access_token = 'test_access_token';
      const refresh_token = 'test_refresh_token';

      mockUsersService.findByEmail.mockResolvedValue(user);
      (argon2.verify as jest.Mock).mockResolvedValue(true);
      mockJwtService.signAsync.mockImplementation((payload, options) => {
        if (options?.expiresIn === '7d') {
          return Promise.resolve(refresh_token);
        }
        return Promise.resolve(access_token);
      });

      const result = await service.login(loginDto);

      expect(result).toEqual({
        access_token,
        refresh_token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          profile: user.profile.slug,
          avatar: user.avatar,
        },
      });
      expect(mockUsersService.findByEmail).toHaveBeenCalledWith(loginDto.email);
      expect(argon2.verify).toHaveBeenCalledWith(user.password, loginDto.password);
      expect(mockJwtService.signAsync).toHaveBeenCalledWith({ email: user.email, sub: user.id });
      expect(mockJwtService.signAsync).toHaveBeenCalledWith({ email: user.email, sub: user.id }, { expiresIn: '7d' });
    });

    it('should throw an UnauthorizedException for invalid credentials (user not found)', async () => {
      const loginDto = { email: 'test@example.com', password: 'password' };

      mockUsersService.findByEmail.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw an UnauthorizedException for invalid credentials (wrong password)', async () => {
      const loginDto = { email: 'test@example.com', password: 'wrongpassword' };
      const user = {
        id: '1',
        email: 'test@example.com',
        password: 'hashedpassword',
        name: 'Test User',
        profile: { slug: 'user' },
      };

      mockUsersService.findByEmail.mockResolvedValue(user);
      (argon2.verify as jest.Mock).mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('register', () => {
    it('should register a new user and return tokens and user data', async () => {
      const registerDto = { name: 'New User', email: 'new@example.com', password: 'password' };
      const defaultProfile = { id: '2', slug: 'user' };
      const newUser = { id: '3', ...registerDto, profile: defaultProfile };
      const access_token = 'test_access_token';
      const refresh_token = 'test_refresh_token';

      mockUsersService.findByEmail.mockResolvedValue(null);
      mockProfileRepository.findOne.mockResolvedValue(defaultProfile);
      mockUsersService.create.mockResolvedValue(newUser);
      mockJwtService.signAsync.mockImplementation((payload, options) => {
        if (options?.expiresIn === '1d') {
          return Promise.resolve(refresh_token);
        }
        return Promise.resolve(access_token);
      });

      const result = await service.register(registerDto);

      expect(result).toEqual({
        access_token,
        refresh_token,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          profile: newUser.profile.slug,
        },
      });
    });

    it('should throw an UnauthorizedException if email already exists', async () => {
      const registerDto = { name: 'New User', email: 'new@example.com', password: 'password' };
      mockUsersService.findByEmail.mockResolvedValue({ id: '1' });

      await expect(service.register(registerDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw an UnauthorizedException if default profile not found', async () => {
      const registerDto = { name: 'New User', email: 'new@example.com', password: 'password' };
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockProfileRepository.findOne.mockResolvedValue(null);

      await expect(service.register(registerDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refreshToken', () => {
    it('should return new access and refresh tokens', async () => {
      const refreshToken = 'old_refresh_token';
      const payload = { email: 'test@example.com', sub: '1' };
      const access_token = 'new_access_token';
      const new_refresh_token = 'new_refresh_token';

      mockJwtService.verifyAsync.mockResolvedValue(payload);
      mockJwtService.signAsync.mockImplementation((payload, options) => {
        if (options?.expiresIn === '7d') {
          return Promise.resolve(new_refresh_token);
        }
        return Promise.resolve(access_token);
      });

      const result = await service.refreshToken(refreshToken);

      expect(result).toEqual({ access_token, refresh_token: new_refresh_token });
    });

    it('should throw an UnauthorizedException for invalid refresh token', async () => {
      const refreshToken = 'invalid_token';
      mockJwtService.verifyAsync.mockRejectedValue(new Error());

      await expect(service.refreshToken(refreshToken)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getProfile', () => {
    it('should return user profile data', async () => {
      const userId = '1';
      const user = { id: '1', name: 'Test User', email: 'test@example.com', profile: { slug: 'user' }, avatar: 'avatar.png' };
      mockUsersService.findOne.mockResolvedValue(user);

      const result = await service.getProfile(userId);

      expect(result).toEqual({
        id: user.id,
        name: user.name,
        email: user.email,
        profile: user.profile.slug,
        avatar: user.avatar,
      });
    });

    it('should throw an UnauthorizedException if user not found', async () => {
      const userId = '1';
      mockUsersService.findOne.mockResolvedValue(null);

      await expect(service.getProfile(userId)).rejects.toThrow(UnauthorizedException);
    });
  });
});
