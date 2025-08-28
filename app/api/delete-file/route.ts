import { type NextRequest, NextResponse } from "next/server"
import { del } from "@vercel/blob"
import { promises as fs } from "fs"
import path from "path"

export async function DELETE(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json({ error: "No URL provided" }, { status: 400 })
    }

    if (url.includes("blob.vercel-storage.com")) {
      await del(url)
      return NextResponse.json({
        success: true,
        deletedUrl: url,
        storageType: "vercel-blob",
      })
    }

    // 로컬 업로드 파일인 경우
    if (url.startsWith("/uploads/")) {
      const fileName = url.split("/").pop()
      const filePath = path.join(process.cwd(), "public", url)

      // 파일 존재 확인
      try {
        await fs.access(filePath)
      } catch (error) {
        console.error("파일 접근 실패:", filePath, error)
        return NextResponse.json({ error: "File not found" }, { status: 404 })
      }

      // 파일 삭제
      await fs.unlink(filePath)
      return NextResponse.json({
        success: true,
        deletedFile: fileName,
        storageType: "local",
      })
    }

    // External URLs - just return success since we can't delete them
    return NextResponse.json({
      success: true,
      message: "External URL - deletion not required",
      storageType: "external",
    })
  } catch (err) {
    console.error("Delete file error:", err)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete file",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    )
  }
}
