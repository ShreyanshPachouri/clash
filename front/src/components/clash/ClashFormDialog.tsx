"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { CalendarIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { cn } from "@/lib/utils";
import { CLASH_URL } from "@/lib/apiEndPoints";
import type { ClashFormErrorType, ClashFormType, ClashType } from "@/types";

// The calendar returns midnight at the start of the picked day; a clash should
// stay open through the whole day, so store the last millisecond of it instead.
const endOfDay = (date: Date) => {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
};

// Shared create / edit form. Pass `clash` to edit an existing one.
export default function ClashFormDialog({
  token,
  clash,
  open,
  setOpen,
}: {
  token: string;
  clash?: ClashType;
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const router = useRouter();
  const isEdit = !!clash;
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState<Date | undefined>(
    clash ? new Date(clash.expire_at) : undefined
  );
  const [clashData, setClashData] = useState<ClashFormType>({
    title: clash?.title ?? "",
    description: clash?.description ?? "",
  });
  const [errors, setErrors] = useState<ClashFormErrorType>({});

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      const formData = new FormData();
      formData.append("title", clashData.title ?? "");
      formData.append("description", clashData.description ?? "");
      formData.append("expire_at", date ? endOfDay(date).toISOString() : "");
      if (image) formData.append("image", image);

      const config = { headers: { Authorization: token } };
      const { data } = isEdit
        ? await axios.put(`${CLASH_URL}/${clash.id}`, formData, config)
        : await axios.post(CLASH_URL, formData, config);

      toast.success(data?.message);
      if (!isEdit) {
        setClashData({ title: "", description: "" });
        setDate(undefined);
        setImage(null);
      }
      setOpen(false);
      router.refresh();
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 422) {
        setErrors(error.response.data?.errors ?? {});
      } else {
        toast.error("Something went wrong. Please try again!");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        onInteractOutside={(e) => e.preventDefault()}
        className="max-h-[95vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Clash" : "Create Clash"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="mt-4">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Type clash title"
              value={clashData.title ?? ""}
              onChange={(e) => setClashData({ ...clashData, title: e.target.value })}
            />
            <span className="text-red-500">{errors.title}</span>
          </div>

          <div className="mt-4">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Type clash description"
              value={clashData.description ?? ""}
              onChange={(e) =>
                setClashData({ ...clashData, description: e.target.value })
              }
            />
            <span className="text-red-500">{errors.description}</span>
          </div>

          <div className="mt-4">
            <Label htmlFor="image">Image</Label>
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
            {isEdit && (
              <p className="text-sm text-muted-foreground">
                Leave empty to keep the current image.
              </p>
            )}
            <span className="text-red-500">{errors.image}</span>
          </div>

          <div className="mt-4">
            <Label className="block">Choose expiry date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    "w-full mt-2 justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? date.toDateString() : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  disabled={{ before: new Date() }}
                />
              </PopoverContent>
            </Popover>
            <span className="text-red-500">{errors.expire_at}</span>
          </div>

          <div className="mt-4">
            <Button className="w-full" disabled={loading}>
              {loading ? "Processing..." : "Submit"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
