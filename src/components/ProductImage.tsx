"use client";

import { Package } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

/** Product photo from Open Food Facts with a neutral placeholder when missing or broken. */
export function ProductImage({
  src,
  alt,
  size,
  className,
  priority,
}: {
  src: string | null;
  alt: string;
  size: number;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const show = src && !failed;
  return (
    <div
      className={cn("relative grid shrink-0 place-items-center overflow-hidden bg-white", className)}
      style={{ width: size, height: size }}
    >
      {show ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={`${size}px`}
          priority={priority}
          className="object-contain p-1"
          onError={() => setFailed(true)}
        />
      ) : (
        <Package className="size-1/3 text-muted-foreground/60" aria-label="No product photo" />
      )}
    </div>
  );
}
