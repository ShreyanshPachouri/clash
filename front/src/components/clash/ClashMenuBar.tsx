"use client";

import { useState } from "react";
import { EllipsisVertical } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Env from "@/lib/env";
import type { ClashType } from "@/types";
import DeleteClash from "./DeleteClash";
import ClashFormDialog from "./ClashFormDialog";

export default function ClashMenuBar({
  clash,
  token,
}: {
  clash: ClashType;
  token: string;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(`${Env.APP_URL}/clash/${clash.id}`);
    toast.success("Link copied successfully!");
  };

  return (
    <>
      <DeleteClash
        open={deleteOpen}
        setOpen={setDeleteOpen}
        token={token}
        id={clash.id}
      />

      {/* Mounted only while open so the form always starts from the latest clash data */}
      {editOpen && (
        <ClashFormDialog
          token={token}
          clash={clash}
          open={editOpen}
          setOpen={setEditOpen}
        />
      )}

      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Clash options">
          <EllipsisVertical />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => setEditOpen(true)}>Edit</DropdownMenuItem>
          <DropdownMenuItem onClick={handleCopy}>Copy Link</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setDeleteOpen(true)}>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
