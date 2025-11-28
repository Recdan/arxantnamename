import { Request, Response } from 'express';
/**
 * LogsController
 * Принимает фронтовые логи/ошибки и просто пишет их в серверный лог,
 * чтобы фронт не получал 404.
 */
export declare class LogsController {
    static create(req: Request, res: Response): Promise<any>;
}
//# sourceMappingURL=LogsController.d.ts.map