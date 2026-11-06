"use client";

import { ExpandIcon } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type GalleryImage = {
  url: string;
  alt: string;
  width: number;
  height: number;
  blurDataUrl: string | null;
};

/**
 * Product gallery with hover-zoom on desktop (the image magnifies under the
 * pointer) and a full-screen lightbox, which is also how zoom works on touch.
 */
export function ProductGallery({ images, sold }: { images: GalleryImage[]; sold: boolean }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<string | null>(null);
  const frame = useRef<HTMLButtonElement>(null);
  const current = images[index];
  if (!current) return null;

  const onPointerMove = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" || !frame.current) return;
    const rect = frame.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${x}% ${y}%`);
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row lg:sticky lg:top-24 lg:self-start">
      <ul
        className="flex scrollbar-none gap-3 overflow-x-auto md:w-20 md:flex-col"
        aria-label="Photos de la pièce"
      >
        {images.map((image, i) => (
          <li key={image.url} className="shrink-0">
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Voir la photo ${i + 1} sur ${images.length}`}
              aria-current={i === index}
              className={cn(
                "relative block aspect-[4/5] w-16 overflow-hidden rounded-lg border-2 transition md:w-20",
                i === index ? "border-ink" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image src={image.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>

      <div className="relative flex-1">
        <button
          ref={frame}
          type="button"
          onClick={() => setOpen(true)}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setOrigin(null)}
          className="photo-frame relative block aspect-[4/5] w-full cursor-zoom-in"
          aria-label="Ouvrir la photo en plein écran"
        >
          <Image
            src={current.url}
            alt={current.alt}
            fill
            priority
            fetchPriority="high"
            sizes="(min-width: 1024px) 45vw, 100vw"
            placeholder={current.blurDataUrl ? "blur" : "empty"}
            blurDataURL={current.blurDataUrl ?? undefined}
            className={cn(
              "object-cover transition-transform duration-200 ease-out",
              sold && "saturate-50",
            )}
            style={origin ? { transform: "scale(2)", transformOrigin: origin } : undefined}
          />
          <span className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-paper/85 text-ink backdrop-blur">
            <ExpandIcon className="size-4" aria-hidden="true" />
          </span>
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[95dvh] w-[min(95vw,52rem)] max-w-none overflow-auto bg-paper p-3 sm:max-w-none">
          <DialogTitle className="sr-only">Photo {index + 1}</DialogTitle>
          <DialogDescription className="sr-only">{current.alt}</DialogDescription>
          <div className="overflow-auto rounded-xl">
            <Image
              src={current.url}
              alt={current.alt}
              width={current.width}
              height={current.height}
              sizes="95vw"
              quality={85}
              className="h-auto w-full touch-pinch-zoom"
            />
          </div>
          <div className="flex justify-center gap-2 pt-2">
            {images.map((image, i) => (
              <button
                key={image.url}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Voir la photo ${i + 1}`}
                aria-current={i === index}
                className={cn("size-2.5 rounded-full", i === index ? "bg-ink" : "bg-ink/25")}
              />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
