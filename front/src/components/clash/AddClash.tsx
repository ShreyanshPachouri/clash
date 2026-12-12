"use client";

import { useState } from "react";
import { Button } from "../ui/button";
import ClashFormDialog from "./ClashFormDialog";

export default function AddClash({ token }: { token: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Create Clash</Button>
      <ClashFormDialog token={token} open={open} setOpen={setOpen} />
    </>
  );
}
