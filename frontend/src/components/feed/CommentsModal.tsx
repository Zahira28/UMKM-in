'use client';

import React, { useState } from 'react';
import { Send, X, User, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/src/context/AppContext';
import { useRequireLogin } from '@/src/modules/auth';
import { useCommentsQuery, useCreateCommentMutation, type Comment, type CommentReply } from '@/src/modules/products';
import { EmptyState, ErrorState, Skeleton } from '@/src/components/shared/PageStates';
import { formatRelativeTime } from '@/src/lib/format';

function Avatar({ url, name, size }: { url?: string; name: string; size: 'md' | 'sm' }) {
  const box = size === 'md' ? 'w-9 h-9' : 'w-7 h-7';
  return (
    <div className={`${box} rounded-full bg-gray-100 overflow-hidden border border-gray-200 flex-shrink-0`}>
      {url ? (
        <img src={url} alt={name} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-gray-400">
          <User className={size === 'md' ? 'w-4 h-4' : 'w-3 h-3'} />
        </div>
      )}
    </div>
  );
}

function CommentBody({
  item,
  size,
  onReply,
}: {
  item: Comment | CommentReply;
  size: 'md' | 'sm';
  onReply: () => void;
}) {
  const username = item.user?.username ?? 'Pengguna';
  return (
    <div className={`flex ${size === 'md' ? 'gap-3' : 'gap-2.5'}`}>
      <Avatar url={item.user?.avatar_url || undefined} name={username} size={size} />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <h4 className={`${size === 'md' ? 'text-sm' : 'text-xs'} font-bold text-gray-900`}>{username}</h4>
          <span className="text-[11px] text-gray-400">{formatRelativeTime(item.created_at)}</span>
        </div>
        <p className={`${size === 'md' ? 'text-sm' : 'text-xs'} text-gray-700 mt-0.5 leading-relaxed break-words whitespace-pre-line`}>
          {item.content}
        </p>
        <button type="button" onClick={onReply} className="text-xs font-semibold text-[#0d6e42] hover:underline mt-1">
          Balas
        </button>
      </div>
    </div>
  );
}

function CommentsPanel({ productId, onClose }: { productId: string; onClose: () => void }) {
  const commentsQuery = useCommentsQuery(productId);
  const createComment = useCreateCommentMutation(productId);
  const requireLogin = useRequireLogin();
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: number; username: string } | null>(null);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !requireLogin('menulis komentar')) return;
    createComment.mutate(
      { content, parentId: replyTo?.id },
      {
        onSuccess: () => {
          setText('');
          setReplyTo(null);
        },
        onError: (error) => toast.error(error.message),
      },
    );
  };

  let body: React.ReactNode;
  if (commentsQuery.isPending) {
    body = (
      <div role="status" aria-busy="true" className="space-y-4">
        <span className="sr-only">Memuat komentar…</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="w-9 h-9 !rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (commentsQuery.isError) {
    body = <ErrorState title="Komentar gagal dimuat" error={commentsQuery.error} onRetry={() => commentsQuery.refetch()} layout="section" />;
  } else if (commentsQuery.data.length === 0) {
    body = <EmptyState title="Belum ada komentar" description="Tulis komentar pertama untuk produk ini." layout="section" />;
  } else {
    body = commentsQuery.data.map((comment) => (
      <div key={comment.id} className="space-y-3">
        <CommentBody
          item={comment}
          size="md"
          onReply={() => setReplyTo({ id: comment.id, username: comment.user?.username ?? 'pengguna' })}
        />
        {comment.replies && comment.replies.length > 0 && (
          <div className="ml-12 space-y-3 pl-4 border-l-2 border-gray-100">
            {comment.replies.map((reply) => (
              <CommentBody
                key={reply.id}
                item={reply}
                size="sm"
                onReply={() => setReplyTo({ id: comment.id, username: reply.user?.username ?? 'pengguna' })}
              />
            ))}
          </div>
        )}
      </div>
    ));
  }

  return (
    <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl z-10 space-y-6 max-h-[85dvh] flex flex-col animate-in zoom-in-95 duration-200">
      <div className="flex items-center justify-between border-b border-gray-100 pb-4">
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Komentar</h2>
        <button
          onClick={onClose}
          aria-label="Tutup komentar"
          className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-5 pr-2 flex flex-col">{body}</div>

      <form onSubmit={handleSend} className="pt-2 space-y-2">
        {replyTo && (
          <div className="flex items-center justify-between text-xs text-gray-600 bg-[#f6f8f5] rounded-xl px-3 py-2">
            <span>
              Membalas <span className="font-bold">{replyTo.username}</span>
            </span>
            <button type="button" onClick={() => setReplyTo(null)} className="font-semibold text-[#0d6e42] hover:underline">
              Batal
            </button>
          </div>
        )}
        <div className="relative flex items-center bg-[#f6f8f5] border border-gray-200 rounded-2xl px-4 py-2.5 focus-within:border-[#0d6e42] focus-within:ring-1 focus-within:ring-[#0d6e42] transition-all">
          <label htmlFor="comment-input" className="sr-only">
            Tulis komentar
          </label>
          <input
            id="comment-input"
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={replyTo ? `Balas ${replyTo.username}` : 'Tulis komentar'}
            maxLength={1000}
            className="w-full bg-transparent text-sm text-gray-900 focus:outline-none pr-10"
          />
          <button
            type="submit"
            aria-label="Kirim komentar"
            disabled={!text.trim() || createComment.isPending}
            className="absolute right-3 p-1.5 text-[#0d6e42] hover:bg-[#e6f4ea] rounded-xl transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
          >
            {createComment.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 transform rotate-45" />}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CommentsModal() {
  const { activeCommentProductId, closeCommentModal } = useApp();
  if (!activeCommentProductId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={closeCommentModal} />
      {/* key: state balasan & isian kembali kosong saat produk berganti */}
      <CommentsPanel key={activeCommentProductId} productId={activeCommentProductId} onClose={closeCommentModal} />
    </div>
  );
}
