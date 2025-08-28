import { put, del } from "@vercel/blob"

/**
 * 통합 스토리지 어댑터 (Vercel Blob + Local Storage)
 */

/**
 * 스토리지 타입 결정
 */
const getStorageType = (): "blob" | "local" => {
  // 환경 변수로 강제 로컬 업로드 설정
  if (process.env.NEXT_PUBLIC_FORCE_LOCAL_UPLOAD === "1" || process.env.FORCE_LOCAL_UPLOAD === "1") {
    return "local"
  }

  // 스토리지 타입 환경 변수 확인
  const storageType = process.env.NEXT_PUBLIC_STORAGE_TYPE || process.env.STORAGE_TYPE
  if (storageType === "local") {
    return "local"
  }

  // Vercel Blob 토큰이 있으면 blob 사용
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return "blob"
  }

  // 기본값은 로컬
  return "local"
}

/**
 * 스토리지 타입에 따른 통합 업로드 함수
 */
export const uploadFile = async (file: File, prefix = ""): Promise<string> => {
  const storageType = getStorageType()

  if (storageType === "blob") {
    return uploadToBlob(file, prefix)
  } else {
    return uploadToLocal(file, prefix)
  }
}

/**
 * 스토리지 타입에 따른 통합 삭제 함수
 */
export const deleteFile = async (url: string): Promise<boolean> => {
  try {
    // Vercel Blob URL인 경우
    if (url.includes("blob.vercel-storage.com")) {
      return await deleteFromBlob(url)
    }

    // 로컬 업로드 파일인 경우
    if (url.startsWith("/uploads/")) {
      return await deleteFromLocal(url)
    }

    // 외부 URL인 경우 (삭제 불가)
    return true // 성공으로 처리
  } catch (error) {
    console.error("Delete file error:", error)
    return false
  }
}

/**
 * Vercel Blob 업로드
 */
const uploadToBlob = async (file: File, prefix = ""): Promise<string> => {
  try {
    const filename = prefix ? `${prefix}/${file.name}` : file.name
    const blob = await put(filename, file, {
      access: "public",
    })
    return blob.url
  } catch (error) {
    console.error("Blob upload error:", error)
    throw new Error(`Blob upload failed: ${error}`)
  }
}

/**
 * Vercel Blob 삭제
 */
const deleteFromBlob = async (url: string): Promise<boolean> => {
  try {
    await del(url)
    return true
  } catch (error) {
    console.error("Blob delete error:", error)
    return false
  }
}

/**
 * 로컬 저장소 업로드
 */
const uploadToLocal = async (file: File, prefix = ""): Promise<string> => {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("prefix", prefix)

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Local upload failed: ${response.statusText}`)
  }

  const result = await response.json()
  if (!result.success) {
    throw new Error(result.error || "Local upload failed")
  }

  return result.url
}

/**
 * 로컬 저장소 삭제
 */
const deleteFromLocal = async (url: string): Promise<boolean> => {
  const response = await fetch("/api/delete-file", {
    method: "DELETE",
    body: JSON.stringify({ url }),
    headers: { "Content-Type": "application/json" },
  })

  return response.ok
}
