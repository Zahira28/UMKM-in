'use client';

import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/src/context/AppContext';
import { useRequireLogin } from '@/src/modules/auth';
import { useCommentsQuery, useCreateCommentMutation, type Comment, type CommentReply } from '@/src/modules/products';
import { EmptyState, ErrorState, Skeleton } from '@/src/components/shared/PageStates';
import { Avatar } from '@/src/components/shared/Avatar';
import { Modal } from '@/src/components/shared/Modal';
import { formatRelativeTime } from '@/src/lib/format';

function CommentItem({ item, small, onReply }: { item: Comment | CommentReply; small?: boolean; onReply: () => void }) {
  const name = item.user?.full_name || item.user?.username || 'Pengguna';
  return (
    <div className="flex gap-3">
      <Avatar url={item.user?.avatar_url} name={name} size={small ? 'xs' : 'sm'} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px]">
          <span className="font-semibold">{name}</span>
          <span className="ml-2 text-xs text-muted">{formatRelativeTime(item.created_at)}</span>
        </p>
        <p className="mt-0.5 text-sm leading-relaxed break-words whitespace-pre-line">{item.content}</p>
        <button type="button" onClick={onReply} className="mt-1 text-xs font-semibold text-muted transition-colors hover:text-ink">
          Balas
        </button>
      </div>
    </div>
  );
}

function CommentList({ productId, onReply }: { productId: string; onReply: (target: { id: number; name: string }) => void }) {
  const commentsQuery = useCommentsQuery(productId);

  if (commentsQuery.isPending) {
    return (
      <div role="status" aria-busy="true" className="space-y-5">
        <span className="sr-only">Memuat komentar…</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-9 !rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (commentsQuery.isError) {
    return <ErrorState title="Komentar gagal dimuat" error={commentsQuery.error} onRetry={() => commentsQuery.refetch()} layout="section" />;
  }
  if (commentsQuery.data.length === 0) {
    return <EmptyState title="Belum ada komentar" description="Tanyakan sesuatu atau beri kesan untuk produk ini." layout="section" />;
  }
  return (
    <div className="content-enter space-y-5">
      {commentsQuery.data.map((comment) => {
        const target = { id: comment.id, name: comment.user?.full_name || comment.user?.username || 'pengguna' };
        return (
          <div key={comment.id} className="space-y-4">
            <CommentItem item={comment} onReply={() => onReply(target)} />
            {comment.replies && comment.replies.length > 0 && (
              <div className="ml-12 space-y-4">
                {comment.replies.map((reply) => (
                  <CommentItem
                    key={reply.id}
                    small
                    item={reply}
                    onReply={() => onReply({ id: comment.id, name: reply.user?.full_name || reply.user?.username || 'pengguna' })}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CommentComposer({ productId, replyTo, onClearReply }: { productId: string; replyTo: { id: number; name: string } | null; onClearReply: () => void }) {
  const createComment = useCreateCommentMutation(productId);
  const requireLogin = useRequireLogin();
  const [text, setText] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !requireLogin('menulis komentar')) return;
    createComment.mutate(
      { content, parentId: replyTo?.id },
      {
        onSuccess: () => {
          setText('');
          onClearReply();
        },
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <form onSubmit={handleSend} className="space-y-2">
      {replyTo && (
        <div className="content-enter flex items-center justify-between rounded-lg bg-canvas px-3 py-2 text-xs text-muted">
          <span>
            Membalas <span className="font-semibold text-ink">{replyTo.name}</span>
          </span>
          <button type="button" onClick={onClearReply} aria-label="Batal membalas" className="grid size-6 place-items-center rounded-full hover:bg-black/[0.06]">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <label htmlFor="comment-input" className="sr-only">
          Tulis komentar
        </label>
        <input
          id="comment-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={replyTo ? `Balas ${replyTo.name}` : 'Tulis komentar'}
          maxLength={1000}
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-full border border-line bg-canvas px-4 text-sm placeholder:text-muted/70 transition-colors focus:border-brand focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Kirim komentar"
          disabled={!text.trim() || createComment.isPending}
          className="grid size-11 flex-shrink-0 place-items-center rounded-full bg-brand text-white transition-[transform,background-color,opacity] duration-150 ease-out hover:bg-brand-hover active:scale-[0.94] disabled:opacity-40"
        >
          {createComment.isPending ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Send className="size-4" />}
        </button>
      </div>
    </form>
  );
}

export default function CommentsModal() {
  const { activeCommentProductId, closeCommentModal } = useApp();
  const [replyTo, setReplyTo] = useState<{ id: number; name: string } | null>(null);

  const close = () => {
    setReplyTo(null);
    closeCommentModal();
  };

  return (
    <Modal
      open={!!activeCommentProductId}
      onClose={close}
      title="Komentar"
      footer={
        activeCommentProductId && (
          <CommentComposer key={activeCommentProductId} productId={activeCommentProductId} replyTo={replyTo} onClearReply={() => setReplyTo(null)} />
        )
      }
    >
      <div className="flex min-h-48 flex-col">
        {activeCommentProductId && (
          <CommentList
            productId={activeCommentProductId}
            onReply={(target) => {
              setReplyTo(target);
              document.getElementById('comment-input')?.focus();
            }}
          />
        )}
      </div>
    </Modal>
  );
}
