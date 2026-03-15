import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { verifyToken } from "@/lib/auth/jwt";

const prisma = new PrismaClient();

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

// GET all secure notes for the user
export async function GET(req: Request) {
    try {
        const userId = await authenticate(req);
        if (!userId) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const notes = await prisma.secureNote.findMany({
            where: { userId },
            orderBy: { updatedAt: 'desc' }
        });

        return NextResponse.json(notes);
    } catch (error) {
        console.error("Error fetching secure notes:", error);
        return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    } finally {
        await prisma.$disconnect();
    }
}

// POST a new secure note
export async function POST(req: Request) {
    try {
        const userId = await authenticate(req);
        if (!userId) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { title, encryptedData, iv } = await req.json();

        if (!title || !encryptedData || !iv) {
            return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
        }

        const newNote = await prisma.secureNote.create({
            data: {
                userId,
                title, // The title is encrypted on the client side just like the data
                encryptedData,
                iv,
            }
        });

        return NextResponse.json(newNote, { status: 201 });
    } catch (error) {
        console.error("Error creating secure note:", error);
        return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    } finally {
        await prisma.$disconnect();
    }
}
