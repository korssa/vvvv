"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { ContentItem } from "@/types"
import { User, Calendar, Eye, ArrowLeft, Plus, Edit, Trash2 } from "lucide-react"

interface AppStoryListProps {
  type: string // "app-story"
  onBack?: () => void
  adminVisible?: boolean
  isAuthenticated?: boolean
  autoCreate?: boolean
}

export function AppStoryList({ type, onBack, adminVisible, isAuthenticated, autoCreate }: AppStoryListProps) {
  const [contents, setContents] = useState<ContentItem[]>([])
  const [selected, setSelected] = useState<ContentItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editingContent, setEditingContent] = useState<Partial<ContentItem>>({})

  // 번역 피드백 차단 함수
  const blockTranslationFeedback = () => {
    try {
      const feedbackElements = document.querySelectorAll(
        [
          ".goog-te-balloon-frame",
          ".goog-te-ftab",
          ".goog-te-ftab-float",
          ".goog-tooltip",
          ".goog-tooltip-popup",
          ".goog-te-banner-frame",
          ".goog-te-banner-frame-skiptranslate",
          ".goog-te-gadget",
          ".goog-te-combo",
          ".goog-te-menu-frame",
          ".goog-te-menu-value",
          ".goog-te-banner",
          ".goog-te-banner-frame",
          ".goog-te-banner-frame-skiptranslate",
          ".goog-te-banner-frame-skiptranslate-goog-inline-block",
          '[class*="goog-te-balloon"]',
          '[class*="goog-te-ftab"]',
          '[class*="goog-te-tooltip"]',
          '[class*="goog-te-banner"]',
          '[class*="goog-te-gadget"]',
          '[class*="goog-te-combo"]',
          '[class*="goog-te-menu"]',
          '[id*="goog-te"]',
          '[id*="goog-tooltip"]',
          '[id*="goog-balloon"]',
        ].join(","),
      )

      feedbackElements.forEach((el) => {
        ;(el as HTMLElement).style.display = "none"
        ;(el as HTMLElement).style.visibility = "hidden"
        ;(el as HTMLElement).style.opacity = "0"
        ;(el as HTMLElement).style.pointerEvents = "none"
        ;(el as HTMLElement).style.position = "absolute"
        ;(el as HTMLElement).style.left = "-9999px"
        ;(el as HTMLElement).style.top = "-9999px"
        ;(el as HTMLElement).style.zIndex = "-9999"
      })
    } catch (error) {
      // 에러 무시
    }

    // 추가 지연 차단 (더블 체크)
    setTimeout(() => {
      try {
        const allGoogleElements = document.querySelectorAll("*")
        allGoogleElements.forEach((el) => {
          const className = el.className || ""
          const id = el.id || ""
          if (className.includes("goog-") || id.includes("goog-")) {
            ;(el as HTMLElement).style.display = "none"
            ;(el as HTMLElement).style.visibility = "hidden"
            ;(el as HTMLElement).style.opacity = "0"
            ;(el as HTMLElement).style.pointerEvents = "none"
          }
        })
      } catch (error) {
        // 에러 무시
      }
    }, 50)
  }

  // Load content list
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/content?type=${type}`)
        const data = await res.json()
        const filteredData = data.filter((c: ContentItem) => c.isPublished)
        setContents(filteredData)
      } catch (err) {
        console.error("Content loading error:", err)
      } finally {
        setLoading(false)
      }
    }
    load()

    // 컴포넌트 마운트 시 번역 피드백 차단
    blockTranslationFeedback()

    // 주기적으로 번역 피드백 차단 (1초마다)
    const interval = setInterval(blockTranslationFeedback, 1000)

    return () => clearInterval(interval)
  }, [type])

  useEffect(() => {
    if (autoCreate && adminVisible && isAuthenticated && !loading) {
      console.log("[v0] AutoCreate triggered:", { autoCreate, adminVisible, isAuthenticated, loading })
      handleCreateNew()
    }
  }, [autoCreate, adminVisible, isAuthenticated, loading])

  const handleCreateNew = () => {
    console.log("[v0] handleCreateNew called")
    const newContent = {
      type: type,
      title: "",
      content: "",
      author: "Admin",
      isPublished: false,
      tags: [],
    }
    console.log("[v0] Setting editing content:", newContent)
    setEditingContent(newContent)
    console.log("[v0] Setting isEditing to true")
    setIsEditing(true)
    setTimeout(blockTranslationFeedback, 100)
  }

  const handleEdit = (content: ContentItem) => {
    setEditingContent(content)
    setIsEditing(true)
    setTimeout(blockTranslationFeedback, 100)
  }

  const handleSave = async () => {
    try {
      const method = editingContent.id ? "PUT" : "POST"
      const url = editingContent.id ? `/api/content/${editingContent.id}` : "/api/content"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingContent),
      })

      if (response.ok) {
        const res = await fetch(`/api/content?type=${type}`)
        const data = await res.json()
        setContents(data.filter((c: ContentItem) => c.isPublished))
        setIsEditing(false)
        setEditingContent({})
      }
    } catch (error) {
      console.error("Save failed:", error)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      try {
        const response = await fetch(`/api/content/${id}`, {
          method: "DELETE",
        })

        if (response.ok) {
          // Reload content list
          const res = await fetch(`/api/content?type=${type}`)
          const data = await res.json()
          setContents(data.filter((c: ContentItem) => c.isPublished))
        }
      } catch (error) {
        console.error("Delete failed:", error)
      }
    }
  }

  // If content selected, show detail view
  if (selected) {
    return (
      <div className="w-full space-y-6 px-4" onMouseEnter={blockTranslationFeedback}>
        {/* 상단 버튼 */}
        <Button
          onClick={() => {
            setSelected(null)
            // 상단으로 빠르게 스크롤
            window.scrollTo({ top: 0, behavior: "smooth" })
          }}
          variant="ghost"
          className="text-white hover:text-amber-400 transition-colors"
          onMouseEnter={blockTranslationFeedback}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />← To the full list
        </Button>

        <div className="w-full flex justify-center">
          <div className="w-full max-w-2xl">
            {/* 헤더 정보 */}
            <div className="text-white border-b border-gray-600 pb-4 mb-6">
              <h1 className="text-3xl font-bold mb-2">{selected.title}</h1>
              <div className="flex gap-4 text-sm text-gray-400">
                <span className="flex items-center gap-1">
                  <User className="w-4 h-4" /> {selected.author}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(selected.publishDate).toLocaleDateString()}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" /> {selected.views}회 조회
                </span>
              </div>
            </div>

            {/* 본문 콘텐츠 */}
            <article className="text-left text-gray-300 leading-relaxed space-y-6">
              {/* 이미지가 있으면 본문 시작 부분에 배치 */}
              {selected.imageUrl && (
                <div className="flex justify-start mb-6">
                  <img
                    src={selected.imageUrl || "/placeholder.svg"}
                    alt={selected.title}
                    className="max-w-xs h-auto rounded shadow-lg"
                    style={{ maxHeight: "300px" }}
                  />
                </div>
              )}

              {/* 본문 텍스트 */}
              <div
                className="whitespace-pre-wrap"
                dangerouslySetInnerHTML={{
                  __html: selected.content
                    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                    .replace(/\*(.*?)\*/g, "<em>$1</em>")
                    .replace(/\n/g, "<br>"),
                }}
              />
            </article>

            {/* 태그 */}
            {selected.tags && selected.tags.length > 0 && (
              <div className="flex gap-2 flex-wrap mt-6 pt-4 border-t border-gray-600">
                {selected.tags.map((tag, index) => (
                  <span key={index} className="px-3 py-1 bg-white text-black rounded-full text-sm">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 하단 버튼 */}
        <Button
          onClick={() => {
            setSelected(null)
            // 상단으로 빠르게 스크롤
            window.scrollTo({ top: 0, behavior: "smooth" })
          }}
          variant="ghost"
          className="text-white hover:text-amber-400 transition-colors"
          onMouseEnter={blockTranslationFeedback}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />← To the full list
        </Button>
      </div>
    )
  }

  // Loading state
  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-400 mx-auto"></div>
          <p className="text-gray-400 mt-4">App Story를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  // Empty state
  if (contents.length === 0) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4">
        <div className="text-center py-12">
          <h3 className="text-xl font-semibold text-gray-300 mb-2">App Story가 없습니다</h3>
          <p className="text-gray-400">곧 새로운 App Story가 추가될 예정입니다.</p>
        </div>
      </div>
    )
  }

  // List view
  return (
    <>
      <div className="w-full max-w-4xl mx-auto space-y-6 px-4" onMouseEnter={blockTranslationFeedback}>
        {onBack && (
          <Button
            onClick={onBack}
            variant="ghost"
            className="text-white hover:text-amber-400 transition-colors"
            onMouseEnter={blockTranslationFeedback}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            뒤로 가기
          </Button>
        )}

        <div className="text-center mb-8">
          <div className="flex justify-between items-center">
            <div className="flex-1">
              <h2 className="text-3xl font-bold text-white mb-2">App Story</h2>
              <p className="text-gray-400">앱 개발 과정과 이야기를 확인해보세요</p>
            </div>
            {/* Admin controls */}
            {adminVisible && isAuthenticated && (
              <Button
                onClick={() => {
                  console.log("[v0] Create Story button clicked")
                  handleCreateNew()
                }}
                className="bg-amber-500 hover:bg-amber-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Story
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {contents.map((content) => (
            <Card
              key={content.id}
              className="bg-gray-800/50 border-gray-700 hover:border-amber-400/50 hover:bg-gray-800/70 transition-all duration-300 cursor-pointer group relative"
              onClick={() => {
                setSelected(content)
                blockTranslationFeedback()
              }}
            >
              {/* Admin controls for each content */}
              {adminVisible && isAuthenticated && (
                <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleEdit(content)
                    }}
                    className="h-8 w-8 p-0"
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(content.id)
                    }}
                    className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              )}

              <CardHeader className="pb-3">
                {content.imageUrl && (
                  <div className="aspect-video overflow-hidden rounded-lg mb-3">
                    <img
                      src={content.imageUrl || "/placeholder.svg"}
                      alt={content.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <CardTitle className="text-lg font-semibold text-white group-hover:text-amber-400 transition-colors line-clamp-2">
                  {content.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    {content.author}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(content.publishDate).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-sm text-gray-400 mt-2">
                  <Eye className="w-3 h-3" />
                  {content.views}회 조회
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog
        open={isEditing}
        onOpenChange={(open) => {
          console.log("[v0] Dialog onOpenChange:", open)
          setIsEditing(open)
          if (open) {
            setTimeout(blockTranslationFeedback, 100)
          }
        }}
      >
        <DialogContent
          className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700"
          translate="no"
          data-translate="no"
          onMouseEnter={blockTranslationFeedback}
          onFocus={blockTranslationFeedback}
        >
          <DialogHeader translate="no" data-translate="no">
            <DialogTitle className="text-2xl font-bold text-white" translate="no" data-translate="no">
              {editingContent.id ? "Edit App Story" : "Create App Story"}
            </DialogTitle>
            <DialogDescription className="text-gray-400" translate="no" data-translate="no">
              {editingContent.id
                ? "Edit your existing app story content, images, and settings."
                : "Create a new app story with content, images, and publishing options."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4" translate="no" data-translate="no" onMouseEnter={blockTranslationFeedback}>
            <div>
              <label className="block text-white mb-2 font-medium" translate="no" data-translate="no">
                Title
              </label>
              <input
                type="text"
                value={editingContent.title || ""}
                onChange={(e) => setEditingContent({ ...editingContent, title: e.target.value })}
                className="w-full p-3 bg-gray-800 text-white border border-gray-600 rounded-lg focus:border-amber-400 focus:outline-none"
                placeholder="Enter story title..."
                translate="no"
                data-translate="no"
                onFocus={blockTranslationFeedback}
              />
            </div>

            <div>
              <label className="block text-white mb-2 font-medium" translate="no" data-translate="no">
                Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    try {
                      const formData = new FormData()
                      formData.append("file", file)

                      const response = await fetch("/api/blob/upload", {
                        method: "POST",
                        body: formData,
                      })

                      if (response.ok) {
                        const data = await response.json()
                        setEditingContent({ ...editingContent, imageUrl: data.url })
                      }
                    } catch (error) {
                      console.error("Image upload failed:", error)
                    }
                  }
                }}
                className="w-full p-3 bg-gray-800 text-white border border-gray-600 rounded-lg focus:border-amber-400 focus:outline-none file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-amber-500 file:text-black hover:file:bg-amber-600"
                translate="no"
                data-translate="no"
                onFocus={blockTranslationFeedback}
              />
              {editingContent.imageUrl && (
                <div className="mt-3">
                  <img
                    src={editingContent.imageUrl || "/placeholder.svg"}
                    alt="Preview"
                    className="max-w-xs h-auto rounded-lg border border-gray-600"
                    style={{ maxHeight: "200px" }}
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).style.display = "none"
                    }}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-white mb-2 font-medium" translate="no" data-translate="no">
                Content
              </label>
              <textarea
                value={editingContent.content || ""}
                onChange={(e) => setEditingContent({ ...editingContent, content: e.target.value })}
                rows={12}
                className="w-full p-3 bg-gray-800 text-white border border-gray-600 rounded-lg focus:border-amber-400 focus:outline-none resize-none"
                placeholder="Write your story content here..."
                translate="no"
                data-translate="no"
                onFocus={blockTranslationFeedback}
              />
            </div>

            <div>
              <label className="block text-white mb-2 font-medium" translate="no" data-translate="no">
                Tags
              </label>
              <input
                type="text"
                value={editingContent.tags?.join(", ") || ""}
                onChange={(e) =>
                  setEditingContent({ ...editingContent, tags: e.target.value.split(",").map((t) => t.trim()) })
                }
                className="w-full p-3 bg-gray-800 text-white border border-gray-600 rounded-lg focus:border-amber-400 focus:outline-none"
                placeholder="Enter tags separated by commas..."
                translate="no"
                data-translate="no"
                onFocus={blockTranslationFeedback}
              />
            </div>

            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="published"
                checked={editingContent.isPublished || false}
                onChange={(e) => setEditingContent({ ...editingContent, isPublished: e.target.checked })}
                className="w-4 h-4 text-amber-400 bg-gray-800 border-gray-600 rounded focus:ring-amber-400"
                translate="no"
                data-translate="no"
              />
              <label htmlFor="published" className="text-white font-medium" translate="no" data-translate="no">
                Publish immediately
              </label>
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-700">
              <Button
                onClick={() => {
                  console.log("[v0] Cancel button clicked")
                  setIsEditing(false)
                }}
                variant="outline"
                className="border-gray-600 text-gray-300 hover:bg-gray-800"
                translate="no"
                data-translate="no"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  console.log("[v0] Save button clicked")
                  handleSave()
                }}
                className="bg-amber-500 hover:bg-amber-600 text-black font-medium"
                translate="no"
                data-translate="no"
              >
                {editingContent.id ? "Update Story" : "Create Story"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
