"use client";

import { useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex justify-center items-center flex-col h-screen">
      <Image src="/server_error.svg" width={500} height={500} alt="Server error" />
      <Button onClick={() => reset()}>Try again</Button>
    </div>
  );
}
