import { type NextRequest, NextResponse } from "next/server"
import { put } from "@vercel/blob"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const prefix = (formData.get("prefix") as string) || ""

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    const fileExtension = file.name.split(".").pop()
    const fileName = `${prefix}_${timestamp}_${randomId}.${fileExtension}`

    const blob = await put(fileName, file, {
      access: "public",
    })

    return NextResponse.json({
      success: true,
      url: blob.url,
      fileName,
      size: file.size,
    })
  } catch (error) {
    console.error("Blob upload error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to upload file to blob storage",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
