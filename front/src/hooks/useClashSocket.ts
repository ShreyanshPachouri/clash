"use client";

import { useCallback, useEffect, useState } from "react";
import { getSocket } from "@/lib/socket";
import type { ClashCommentType, ClashType } from "@/types";

// Keeps a clash's vote counts and comments in sync over socket.io
export function useClashSocket(clash: ClashType) {
  const [items, setItems] = useState(clash.ClashItem ?? []);
  const [comments, setComments] = useState(clash.ClashComments ?? []);

  const incrementVote = useCallback((itemId: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === Number(itemId) ? { ...item, count: item.count + 1 } : item
      )
    );
  }, []);

  const addComment = useCallback((comment: ClashCommentType) => {
    setComments((prev) => [comment, ...prev]);
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const voteEvent = `clashing-${clash.id}`;
    const commentEvent = `clashing_comment-${clash.id}`;

    const onVote = (payload: { clashItemId: number }) =>
      incrementVote(payload?.clashItemId);
    const onComment = (payload: ClashCommentType) => addComment(payload);

    socket.on(voteEvent, onVote);
    socket.on(commentEvent, onComment);

    return () => {
      socket.off(voteEvent, onVote);
      socket.off(commentEvent, onComment);
    };
  }, [clash.id, incrementVote, addComment]);

  const vote = (itemId: number) => {
    incrementVote(itemId);
    getSocket().emit(`clashing-${clash.id}`, {
      clashId: clash.id,
      clashItemId: itemId,
    });
  };

  const comment = (text: string) => {
    const payload = {
      id: clash.id,
      comment: text,
      created_at: new Date().toISOString(),
    };
    addComment(payload);
    getSocket().emit(`clashing_comment-${clash.id}`, payload);
  };

  return { items, comments, vote, comment };
}
