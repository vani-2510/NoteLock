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

        // Find the user
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            return NextResponse.json(
                { message: "Invalid credentials" },
                { status: 401 }
            );
        }

        // Verify the auth key vs stored hash
        const isValid = await bcrypt.compare(authKey, user.hashedAuthKey);

        if (!isValid) {
            return NextResponse.json(
                { message: "Invalid credentials" },
                { status: 401 }
            );
        }

        // Create a new session token
        const token = await createAccessToken(user.id);

        return NextResponse.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                email: user.email,
                mfaEnabled: user.mfaEnabled,
            },
        }, { status: 200 });

    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        );
    } finally {
        await prisma.$disconnect();
    }
}
