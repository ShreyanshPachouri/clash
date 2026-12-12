"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "../ui/button";
import { CLASH_ITEMS_URL } from "@/lib/apiEndPoints";

const SLOTS = [0, 1];

export default function AddClashItems({
  token,
  clashId,
}: {
  token: string;
  clashId: string;
}) {
  const router = useRouter();
  const [images, setImages] = useState<Array<File | null>>([null, null]);
  const [urls, setUrls] = useState<Array<string>>(["", ""]);
  const [errors, setErrors] = useState<Array<string>>([]);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>, index: number) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImages((prev) => prev.map((img, i) => (i === index ? file : img)));
    setUrls((prev) => {
      if (prev[index]) URL.revokeObjectURL(prev[index]);
      return prev.map((url, i) => (i === index ? URL.createObjectURL(file) : url));
    });
  };

  const handleSubmit = async () => {
    if (images.some((img) => img === null)) {
      toast.warning("Please upload both images");
      return;
    }

    const formData = new FormData();
    formData.append("id", clashId);
    images.forEach((img) => formData.append("images[]", img!));

    setLoading(true);
    setErrors([]);
    try {
      const { data } = await axios.post(CLASH_ITEMS_URL, formData, {
        headers: { Authorization: token },
      });
      toast.success(data?.message ?? "Items added successfully!");
      router.refresh();
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 422) {
        if (Array.isArray(error.response.data?.errors)) {
          setErrors(error.response.data.errors);
        } else {
          toast.error(error.response.data?.message);
        }
      } else if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Something went wrong. Please try again!");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-10">
      <div className="flex flex-wrap lg:flex-nowrap justify-between items-center">
        {SLOTS.map((index) => (
          <div key={index} className="contents">
            <div className="w-full lg:w-[500px] flex justify-center items-center flex-col">
              <input
                type="file"
                className="hidden"
                accept="image/*"
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                onChange={(e) => handleImageChange(e, index)}
              />
              <button
                type="button"
                className="w-full flex justify-center items-center rounded-md border border-dashed p-2 h-[300px] cursor-pointer"
                onClick={() => inputRefs.current[index]?.click()}
              >
                {urls[index] ? (
                  <Image
                    src={urls[index]}
                    width={500}
                    height={500}
                    alt={`Preview ${index + 1}`}
                    unoptimized
                    className="w-full h-[300px] object-contain"
                  />
                ) : (
                  <span className="flex gap-2 text-xl">
                    <Upload /> Upload file
                  </span>
                )}
              </button>
              <span className="text-red-500">{errors[index]}</span>
            </div>

            {index === 0 && (
              <div className="flex w-full lg:w-auto justify-center items-center">
                <h1 className="text-6xl font-extrabold bg-gradient-to-r from-pink-400 to-purple-500 bg-clip-text text-transparent">
                  VS
                </h1>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="text-center mt-4">
        <Button className="w-52" onClick={handleSubmit} disabled={loading}>
          {loading ? "Processing..." : "Submit"}
        </Button>
      </div>
    </div>
  );
}
