"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function IDEditButton() {
  const router = useRouter();

  return (
    <div className="flex justify-end mb-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push("/profile/edit")}
      >
        IDを編集
      </Button>
    </div>
  );
}