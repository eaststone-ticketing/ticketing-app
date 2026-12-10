import rateLimit from "express-rate-limit";

const fifteenMinutes = 15 * 60 * 1000;

export const loginRateLimit = rateLimit({
  windowMs: fifteenMinutes,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "För många inloggningsförsök. Försök igen om 15 minuter." },
});

export const sendSigningRateLimit = rateLimit({
  windowMs: fifteenMinutes,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const id = req.user?.userId ?? req.user?.username;
    return id != null ? `user:${id}` : (req.ip || "unknown");
  },
  validate: { keyGeneratorIpFallback: false },
  message: { error: "För många utskick. Försök igen om 15 minuter." },
});
