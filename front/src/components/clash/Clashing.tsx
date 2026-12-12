"use client";

import { Fragment, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import CountUp from "react-countup";
import { ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { getImageUrl } from "@/lib/utils";
import { useClashSocket } from "@/hooks/useClashSocket";
import type { ClashType } from "@/types";
import ClashComments from "./ClashComments";

const noopSubscribe = () => () => {};

// Public voting page: vote once, then see live counts and comments
export default function Clashing({ clash }: { clash: ClashType }) {
  const { items, comments, vote, comment } = useClashSocket(clash);
  const votedKey = `clash-voted-${clash.id}`;
  // Remember a vote across reloads (read from localStorage on the client only)
  const votedBefore = useSyncExternalStore(
    noopSubscribe,
    () => localStorage.getItem(votedKey) === "1",
    () => false
  );
  const [votedNow, setVotedNow] = useState(false);
  const hasVoted = votedBefore || votedNow;
  const [text, setText] = useState("");

  const handleVote = (itemId: number) => {
    vote(itemId);
    setVotedNow(true);
    localStorage.setItem(votedKey, "1");
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 2) {
      toast.warning("Please type at least 2 characters 😊");
      return;
    }
    comment(text.trim());
    setText("");
  };

  return (
    <div className="mt-10">
      <div className="flex flex-wrap lg:flex-nowrap justify-between items-center">
        {items.map((item, index) => (
          <Fragment key={item.id}>
            <div className="w-full lg:w-[500px] flex justify-center items-center flex-col">
              <div className="w-full flex justify-center items-center p-2 h-[300px]">
                <Image
                  src={getImageUrl(item.image)}
                  width={500}
                  height={500}
                  alt={`Option ${index + 1}`}
                  unoptimized
                  className="w-full h-[300px] object-contain rounded-xl"
                />
              </div>
              {hasVoted ? (
                <CountUp
                  start={0}
                  end={item.count}
                  duration={2}
                  preserveValue
                  className="text-5xl font-extrabold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
                />
              ) : (
                <Button className="mt-4" onClick={() => handleVote(item.id)}>
                  <span className="mr-2 text-lg">Vote</span> <ThumbsUp />
                </Button>
              )}
            </div>

            {index < items.length - 1 && (
              <div className="flex w-full lg:w-auto justify-center items-center">
                <h1 className="text-7xl font-extrabold bg-gradient-to-r from-pink-400 to-purple-500 bg-clip-text text-transparent">
                  VS
                </h1>
              </div>
            )}
          </Fragment>
        ))}
      </div>

      <form className="mt-4 w-full" onSubmit={handleSubmit}>
        <Textarea
          placeholder="Type your suggestions 😊"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button className="w-full mt-2">Submit comment</Button>
      </form>

      <ClashComments comments={comments} />
    </div>
  );
}
