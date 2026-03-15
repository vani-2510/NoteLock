import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { createAccessToken } from "@/lib/auth/jwt";

const prisma = new PrismaClient();

export async function POST(req: Request) {
    try {
        const { email, authKey } = await req.json();

        if (!email || !authKey) {
            return NextResponse.json(
                { message: "Email and auth key are required" },
                { status: 400 }
            );
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { message: "User already exists" },
                { status: 409 }
            );
        }

        // Hash the auth key (which is already a hash derived from the master password on the client)
        // We do NOT want to store the client's auth key in plaintext, even though it's already a hash.
        // If the DB leaks, we don't want attackers to be able to send the auth key directly to the login endpoint.
        const hashedAuthKey = await bcrypt.hash(authKey, 10);

        // Create the user
        const newUser = await prisma.user.create({
            data: {
                email,
                hashedAuthKey,
            },
        });

        // Create a session token
        const token = await createAccessToken(newUser.id);

        // Return the response, typically we'd set this as a secure HttpOnly cookie
        // For this prototype we will return it in the body to make client testing easier initially,
        // before locking it down to HTTP-only cookies in a later security pass.
        return NextResponse.json({
            message: "User registered successfully",
            token,
            user: {
                id: newUser.id,
                email: newUser.email,
                mfaEnabled: newUser.mfaEnabled,
            },
        }, { status: 201 });

    } catch (error) {
        console.error("Registration error:", error);
        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        );
    } finally {
        await prisma.$disconnect();
    }
}
