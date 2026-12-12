"use client";

import { Fragment } from "react";
import Image from "next/image";
import CountUp from "react-countup";
import { getImageUrl } from "@/lib/utils";
import { useClashSocket } from "@/hooks/useClashSocket";
import type { ClashType } from "@/types";
import ClashComments from "./ClashComments";

// Owner's live results view
export default function ViewClashItems({ clash }: { clash: ClashType }) {
  const { items, comments } = useClashSocket(clash);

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
              <CountUp
                start={0}
                end={item.count}
                duration={0.5}
                preserveValue
                className="text-5xl font-extrabold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
              />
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

      <ClashComments comments={comments} />
    </div>
  );
}
