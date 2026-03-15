import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { verifyToken } from "@/lib/auth/jwt";

const prisma = new PrismaClient();

// Helper to authenticate request
async function authenticate(req: Request) {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }

    const token = authHeader.split(' ')[1];
    try {
        const payload = await verifyToken(token);
        return payload.userId as string;
    } catch (error) {
        return null;
    }
}

// GET all vault items for the authenticated user
export async function GET(req: Request) {
    try {
        const userId = await authenticate(req);
        if (!userId) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const items = await prisma.vaultItem.findMany({
            where: { userId },
            orderBy: { updatedAt: 'desc' }
        });

        return NextResponse.json(items);
    } catch (error) {
        console.error("Error fetching vault items:", error);
        return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    } finally {
        await prisma.$disconnect();
    }
}

// POST a new vault item
export async function POST(req: Request) {
    try {
        const userId = await authenticate(req);
        if (!userId) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { encryptedData, iv, salt, category } = await req.json();

        if (!encryptedData || !iv || !salt) {
            return NextResponse.json({ message: "Missing required encryption fields" }, { status: 400 });
        }

        const newItem = await prisma.vaultItem.create({
            data: {
                userId,
                encryptedData,
                iv,
                salt,
                category: category || "Login",
            }
        });

        return NextResponse.json(newItem, { status: 201 });
    } catch (error) {
        console.error("Error creating vault item:", error);
        return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    } finally {
        await prisma.$disconnect();
    }
}
