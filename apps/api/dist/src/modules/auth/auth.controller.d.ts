import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto, RefreshTokenDto } from './dto/login.dto';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(dto: RegisterDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: any;
            email: any;
            role: any;
            patientId: any;
            doctorId: any;
            name: any;
            verified: any;
        };
    }>;
    login(dto: LoginDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: any;
            email: any;
            role: any;
            patientId: any;
            doctorId: any;
            name: any;
            verified: any;
        };
    }>;
    refresh(dto: RefreshTokenDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: any;
            email: any;
            role: any;
            patientId: any;
            doctorId: any;
            name: any;
            verified: any;
        };
    }>;
    logout(): Promise<{
        success: boolean;
        message: string;
    }>;
    getProfile(user: any): Promise<{
        user: any;
    }>;
}
