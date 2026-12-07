import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    try {
        await prisma.$queryRaw`SELECT 1`;

        return NextResponse.json({
            status: "Healthy",
            database: "Connected",
        });
    } catch (error) {
        console.error ("Database Health check failed: ", error);

        return NextResponse.json(
            {
                status: "Unhealthy",
                database: "disconnected",
            },
            {status: 503}
        );
    }
}