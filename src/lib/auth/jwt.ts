import * as jose from 'jose';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not defined');
}

/**
 * Creates an access token for a given user ID
 */
export async function createAccessToken(userId: string): Promise<string> {
    const secret = new TextEncoder().encode(JWT_SECRET);
    return await new jose.SignJWT({ userId })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('2h') // 2 hour session
        .sign(secret);
}

/**
 * Verifies and decodes a token
 */
export async function verifyToken(token: string): Promise<jose.JWTPayload> {
    const secret = new TextEncoder().encode(JWT_SECRET);
    const { payload } = await jose.jwtVerify(token, secret);
    return payload;
}
