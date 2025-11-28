import { Request, Response } from 'express';
import { NotificationType } from '@prisma/client';
export declare class NotificationController {
    static normalizeType(type: string): NotificationType;
    static formatNotification(notification: any): {
        id: any;
        userId: any;
        type: any;
        title: any;
        message: any;
        relatedId: any;
        relatedType: any;
        isRead: any;
        createdAt: any;
    };
    static create(req: Request, res: Response): Promise<any>;
    static getAll(req: Request, res: Response): Promise<any>;
    static markAsRead(req: Request, res: Response): Promise<any>;
    static markAllAsRead(req: Request, res: Response): Promise<any>;
    static delete(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=NotificationController.d.ts.map