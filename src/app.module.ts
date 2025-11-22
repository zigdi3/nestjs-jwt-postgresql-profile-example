import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ProfilesModule } from './profiles/profiles.module';
import { Profile } from './users/entities/profile.entity';
import { User } from './users/entities/user.entity';
import { UsersModule } from './users/users.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                type: 'postgres',
                host: configService.get('DB_HOST', 'localhost'),
                port: configService.get('DB_PORT', 5432),
                username: configService.get('DB_USERNAME', ''),
                password: configService.get('DB_PASSWORD', ''),
                database: configService.get('DB_DATABASE', ''),
                entities: [User, Profile],
                synchronize: configService.get('DB_SYNC', true),
            }),
        }),
        UsersModule,
        AuthModule,
        ProfilesModule,

    ],
})
export class AppModule { }