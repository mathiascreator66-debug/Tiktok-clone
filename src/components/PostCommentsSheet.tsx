"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, MessageCircle, Send, X } from "lucide-react";
import Avatar from "./Avatar";
import { formatRelativeFr } from "@/lib/time";
import { assertVideoMaxDuration } from "@/lib/media-duration-client";
import { MAX_COMMENT_VIDEO_DURATION_SEC } from "@/lib/limits";

type SheetPost = {
  id: string;
  content: string;
  commentCount: number;
  author: { username: string; displayName: string | null };
};

type Comment = {
  id: string;
  content: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  createdAt: string;
  user: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
};

type Props = {
  post: SheetPost | null;
  onClose: () => void;
  onCommentAdded: (postId: string) => void;
};

export default function PostCommentsSheet({ post, onClose, onCommentAdded }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!post) return;
    let active = true;
    setLoading(true);
    setError("");
    setComments([]);
    setImageFile(null);
    setVideoFile(null);
    fetch(`/api/posts/${post.id}/comments`, { credentials: "include" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Impossible de charger les commentaires.");
        if (active) setComments(data.comments || []);
      })
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      active = false;
    };
  }, [post]);

  useEffect(() => {
    if (!post) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [post, onClose]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!videoFile) {
      setVideoPreview(null);
      return;
    }
    const url = URL.createObjectURL(videoFile);
    setVideoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  async function onPickVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    e.target.value = "";
    if (!f) return;
    try {
      await assertVideoMaxDuration(f, MAX_COMMENT_VIDEO_DURATION_SEC);
      setVideoFile(f);
      setImageFile(null);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vidéo invalide.");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!post || sending) return;
    if (!text.trim() && !imageFile && !videoFile) return;
    setSending(true);
    setError("");
    try {
      let res: Response;
      if (imageFile || videoFile) {
        const form = new FormData();
        form.append("content", text.trim());
        if (imageFile) form.append("image", imageFile);
        if (videoFile) {
          form.append("video", videoFile);
          try {
            const d = await assertVideoMaxDuration(
              videoFile,
              MAX_COMMENT_VIDEO_DURATION_SEC
            );
            form.append("durationSec", String(d));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Vidéo invalide.");
            return;
          }
        }
        res = await fetch(`/api/posts/${post.id}/comments`, {
          method: "POST",
          credentials: "include",
          body: form,
        });
      } else {
        res = await fetch(`/api/posts/${post.id}/comments`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: text.trim() }),
        });
      }
      if (res.status === 401) {
        window.location.href = `/connexion?next=/fil%23${post.id}`;
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de publier le commentaire.");
        return;
      }
      setComments((current) => [...current, data.comment]);
      setText("");
      setImageFile(null);
      setVideoFile(null);
      onCommentAdded(post.id);
      requestAnimationFrame(() =>
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" })
      );
    } finally {
      setSending(false);
    }
  }

  if (!post) return null;

  const countLabel = `${post.commentCount} commentaire${post.commentCount !== 1 ? "s" : ""}`;

  return (
    <div className="fixed inset-0 z-[70] bg-black/45" role="presentation" onMouseDown={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="comments-title"
        onMouseDown={(event) => event.stopPropagation()}
        style={{ colorScheme: "light" }}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[82dvh] min-h-[48dvh] max-w-lg flex-col rounded-t-[16px] bg-white text-neutral-900 shadow-2xl md:bottom-6 md:rounded-2xl"
      >
        <header className="relative flex shrink-0 items-center justify-center px-4 pt-3.5 pb-2.5">
          <div className="text-center min-w-0 px-8">
            <h2 id="comments-title" className="font-bold text-[15px] text-neutral-900 truncate">
              {countLabel}
            </h2>
            <p className="text-[11px] text-neutral-400 truncate">
              Publication de @{post.author.username}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-neutral-800 hover:bg-neutral-100"
            aria-label="Fermer"
          >
            <X size={22} strokeWidth={2.25} />
          </button>
        </header>

        <div ref={listRef} className="flex-1 space-y-3.5 overflow-y-auto bg-white px-4 py-3">
          {post.content && (
            <p className="rounded-xl bg-neutral-100 px-3 py-2 text-xs text-neutral-600 line-clamp-3">
              {post.content}
            </p>
          )}
          {loading && <p className="py-10 text-center text-sm text-neutral-400">Chargement…</p>}
          {!loading && comments.length === 0 && (
            <div className="py-10 text-center text-neutral-400">
              <MessageCircle size={28} className="mx-auto mb-2 opacity-60" />
              <p className="text-sm">Soyez la première personne à commenter.</p>
            </div>
          )}
          {comments.map((comment) => (
            <article key={comment.id} className="flex gap-2.5 py-1">
              <Avatar username={comment.user.username} avatarUrl={comment.user.avatarUrl} size={34} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-neutral-500">
                  {comment.user.displayName || `@${comment.user.username}`}
                </p>
                {comment.content && (
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-snug text-neutral-900">
                    {comment.content}
                  </p>
                )}
                {comment.videoUrl && (
                  <video
                    src={comment.videoUrl}
                    controls
                    playsInline
                    className="mt-2 max-h-48 w-full rounded-xl bg-black border border-neutral-200"
                  />
                )}
                {comment.imageUrl && !comment.videoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={comment.imageUrl}
                    alt=""
                    className="mt-2 max-h-48 rounded-xl object-cover border border-neutral-200"
                  />
                )}
                <time className="mt-1 block text-[12px] text-neutral-400">
                  {formatRelativeFr(comment.createdAt)}
                </time>
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={submit}
          className="shrink-0 border-t border-neutral-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          {error && <p className="mb-2 text-xs text-[#fe2c55]">{error}</p>}
          {(imagePreview || videoPreview) && (
            <div className="mb-2 flex items-center gap-2">
              {imagePreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imagePreview} alt="" className="h-14 w-14 rounded-lg object-cover border border-neutral-200" />
              )}
              {videoPreview && (
                <video src={videoPreview} className="h-14 w-20 rounded-lg object-cover border border-neutral-200 bg-black" muted />
              )}
              <button
                type="button"
                className="text-xs text-neutral-500 hover:text-neutral-800"
                onClick={() => {
                  setImageFile(null);
                  setVideoFile(null);
                }}
              >
                Retirer
              </button>
            </div>
          )}
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => imageRef.current?.click()}
              className="shrink-0 rounded-full p-2.5 bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              aria-label="Choisir dans la galerie (photo ou vidéo)"
            >
              <ImagePlus size={18} />
            </button>
            <input
              ref={imageRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0] || null;
                e.target.value = "";
                if (!f) return;
                if (f.type.startsWith("video/")) {
                  try {
                    await assertVideoMaxDuration(f, MAX_COMMENT_VIDEO_DURATION_SEC);
                    setVideoFile(f);
                    setImageFile(null);
                  } catch (err) {
                    setVideoFile(null);
                    alert(err instanceof Error ? err.message : "Vidéo trop longue (max 1 min)");
                  }
                } else {
                  setImageFile(f);
                  setVideoFile(null);
                }
              }}
            />
            <button
              type="button"
              onClick={() => videoRef.current?.click()}
              className="shrink-0 rounded-full p-2.5 bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              aria-label="Filmer avec la caméra (max 1 min)"
              title="Ouvrir la caméra — vidéo max 1 minute"
            >
              <Camera size={18} />
            </button>
            <input
              ref={videoRef}
              type="file"
              accept="video/*"
              capture="user"
              className="hidden"
              onChange={onPickVideo}
            />
            <input
              ref={inputRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={1000}
              placeholder="Ajouter un commentaire…"
              aria-label="Votre commentaire"
              className="min-w-0 flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:ring-1 focus:ring-[#2b7cff]/40"
            />
            <button
              type="submit"
              disabled={sending || (!text.trim() && !imageFile && !videoFile)}
              className="shrink-0 rounded-full bg-[#fe2c55] p-2.5 text-white disabled:opacity-40"
              aria-label="Publier le commentaire"
            >
              <Send size={18} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
