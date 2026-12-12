'use client';

import { Link2 } from 'lucide-react';
import { useObjectUrls } from '@/hooks/useObjectUrls';

export function OrderReviewReferences({
  files,
  links,
}: {
  files: File[];
  links: string[];
}) {
  const urls = useObjectUrls(files);

  return (
    <div className="space-y-2">
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((file, index) => (
            <span
              key={`${file.name}-${file.lastModified}-${index}`}
              className="artwork-frame size-12 overflow-hidden rounded-md bg-sunken"
            >
              {urls[index] && (
                <img
                  src={urls[index]}
                  alt={file.name}
                  className="h-full w-full object-cover"
                />
              )}
            </span>
          ))}
        </div>
      )}
      {links.map((link) => (
        <p key={link} className="flex min-w-0 items-center gap-2">
          <Link2 className="size-4 shrink-0 text-text-2" aria-hidden />
          <span className="truncate">{link}</span>
        </p>
      ))}
    </div>
  );
}
