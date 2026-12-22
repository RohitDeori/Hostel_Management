import { ZodError } from 'zod';

export const validate = (schema) => async (req, res, next) => {
    try {
        const parsed = await schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
        });

        req.validated = {
            body: parsed.body ?? req.body,
            query: parsed.query ?? req.query,
            params: parsed.params ?? req.params,
        };

        return next();
    } catch (err) {
        if (err instanceof ZodError) {
            const errors = err.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            }));

            return res.status(400).json({
                success: false,
                message: errors[0]?.message || 'Validation failed',
                errors,
            });
        }

        return next(err);
    }
};