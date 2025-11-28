import { Request, Response } from 'express';
export declare class AuthController {
    private static normalizeEmail;
    private static validateEmail;
    private static getJwtSecret;
    private static generateToken;
    private static buildUserResponse;
    private static setAuthCookie;
    private static clearAuthCookie;
    static register(req: Request, res: Response): Promise<any>;
    static login(req: Request, res: Response): Promise<any>;
    static logout(_req: Request, res: Response): Promise<any>;
    static me(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=AuthController.d.ts.map