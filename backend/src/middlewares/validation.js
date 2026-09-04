export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ success: false, error: 'Donnees invalides', details: result.error.flatten().fieldErrors });
    }
    req.body = result.data;
    next();
  };
}





